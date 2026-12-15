// node tests/seed-mastery.js [keepers|runners]
// First sow in the heat or try to feed the network from one small shelf.
// Recover with the same colonies. Replay the alternate on a pretrial save.
import {coolSeconds} from '../src/seed-rescue.js'
import assert from 'node:assert/strict'
import {run} from './seed-path-run.js'
import {elapsed,crew,economy,tick,prepare} from './mastery.js'
import {ours,visit} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {lineageOrder} from '../src/lineage.js'
import {endingOrder} from '../src/endings.js'

function earn(id){
  const w=run(id)
  for(const n of ours(w)){
    visit(w,n.id)
    const s=n.sim
    command(s,{type:'auto'})
    if(crew(s).length<3)for(const a of crew(s))command(s,{type:'role',id:a.id,role:'general'})
    lineageOrder(s,'reserve')
  }
  prepare(w)
  assert.ok(w.achieved.adapt&&w.achieved.practice&&w.adaptationRecord)
  console.log(elapsed(w),'Ready',id,ours(w).map(n=>[n.id,crew(n.sim).length,n.sim.sugar,economy(n).reserve,n.sim.heat.toFixed(2)]))
  return w
}

const size=n=>crew(n.sim).length
const filled=n=>economy(n).reserve>=4
const cool=n=>coolSeconds(n.sim)
function patch(s){
  const distance=f=>Math.hypot(f.x-s.home.x,f.y-s.home.y)
  return s.foods.filter(f=>f.kind==='sugar'&&f.amount&&f.seen&&!(f.alarm>s.time)).sort((a,b)=>distance(a)-distance(b))[0]
}
function repeat(w,n){
  visit(w,n.id)
  const s=n.sim,f=patch(s)
  if(!f)return 0
  let count=crew(s).filter(a=>a.haul).length
  for(const a of crew(s)){
    if(count>=2)break
    if(a.haul||a.load||a.health<.8||['tunnel','dig','feed','flee'].includes(a.task))continue
    command(s,{type:'role',id:a.id,role:'carrier'})
    command(s,{type:'follow',id:a.id})
    command(s,{type:'repeat',id:f.id})
    if(a.haul)count++
  }
  return count
}
function sow(w,miss){
  let pair
  for(let i=0;i<360;i++){
    const eligible=ours(w).filter(filled)
    pair=miss?eligible.sort((a,b)=>cool(a)-cool(b)).slice(0,2):
      eligible.filter(n=>cool(n)>95&&size(n)>=4&&patch(n.sim)?.amount>=4).sort((a,b)=>size(b)-size(a)).slice(0,2)
    if(pair.length===2&&(!miss||!cool(pair[0])))break
    tick(w)
  }
  assert.equal(pair.length,2)
  const [a,b]=pair
  const before=pair.map(n=>economy(n).reserve)
  const extras=()=>pair.reduce((sum,n)=>sum+(economy(n).extraSeeds||0),0)
  const first=extras()
  console.log('Cool seconds',pair.map(n=>[n.id,cool(n)]))
  endingOrder(w,'store-'+a.id)
  assert.equal(w.firstStore,a.id)
  endingOrder(w,'sow-'+a.id+'-'+b.id)
  assert.equal(w.finale.status,'running')
  assert.deepEqual(pair.map(n=>economy(n).reserve),before.map(x=>x-4))
  let orders=0
  for(let t=0;t<120&&w.finale.status==='running';t++){
    if(!miss&&t%10===0)for(const n of pair)orders+=repeat(w,n)
    tick(w)
  }
  if(!miss){
    assert.ok(orders)
    if(w.path.id==='runners')assert.ok(extras()>first,'A trained Carrier brought back an extra seed')
  }
}
function mill(w,miss){
  const stores=()=>ours(w).filter(n=>economy(n).reserve>=3&&n.sim.sugar>2&&!economy(n).tray).sort((a,b)=>size(b)-size(a))
  const selected=miss?stores().slice(-1):stores().slice(0,3)
  assert.equal(selected.length,miss?1:3)
  if(!miss&&w.path.id==='keepers'){
    for(const n of selected){
      visit(w,n.id)
      const a=crew(n.sim).find(a=>a.role==='nurse')||crew(n.sim)[0]
      command(n.sim,{type:'role',id:a.id,role:'nurse'})
    }
    for(let t=0;t<70&&!selected.every(n=>crew(n.sim).some(a=>a.inside&&a.role==='nurse'));t++)tick(w)
  }
  endingOrder(w,'mill')
  let quick=0
  for(const n of selected){
    const result=endingOrder(w,'tray-'+n.id+'-3')
    assert.match(result,/moved/)
    if(economy(n).tray.quick)quick++
  }
  if(!miss&&w.path.id==='keepers')assert.ok(quick)
  for(let t=0;t<120&&w.finale.status==='running';t++)tick(w)
  const rows=selected.map(n=>{
    const e=economy(n)
    return [n.id,e.ration.served,e.tray?'still serving':e.lastTray]
  })
  console.log('Fast shelves',quick,rows)
}
function trial(w,ending,miss){
  ending(w,miss)
  console.log(elapsed(w),w.path.id,ending.name,w.finale.status,w.finale.reason||w.finale.record)
  assert.equal(w.finale.status,miss?'failed':'won')
  assert.equal(w.won,!miss)
  assert.ok(w.path.completed)
}
for(const id of process.argv[2]?[process.argv[2]]:['keepers','runners']){
  assert.ok(['keepers','runners'].includes(id))
  const w=earn(id)
  const alternate=JSON.parse(JSON.stringify(w))
  const [primary,other]=id==='keepers'?[mill,sow]:[sow,mill]
  trial(w,primary,true)
  trial(w,primary,false)
  trial(alternate,other,false)
}
