// Compare policies from one qualified, unplayed campaign. Use ordinary orders only.
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import assert from 'node:assert/strict'
import {advance,order,ours,site,visit,workers} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {endingOrder} from '../src/endings.js'
import {step} from '../src/sim.js'
import {supplyRoute,supplyTime} from '../src/supply.js'

const {positionals:[input,...choices],values}=parseArgs({allowPositionals:true,options:{
  drought:{type:'boolean'}, after:{type:'string',default:'0'}, save:{type:'string'}
}})
const data=JSON.parse(readFileSync(input))
const original=data.realm
site(original).sim=data.s
assert.ok(original.qualified&&!original.won&&!original.finale)
const start=original.tick
const tests=choices.length?choices:{
  trail:['loop','blocked','stagger','indirect','split','grove','forest','roads'],
  guard:['guard','escort'],seed:['mill','sow'],fungus:['garden','graft']
}[original.species]
const after=Number(values.after)
assert.ok(Number.isInteger(after)&&after>=0)
function snapshot(w){
  const state=structuredClone(w)
  const s=site(state).sim
  delete site(state).sim
  return JSON.stringify({...data,realm:state,s})
}
function save(w,path){
  writeFileSync(path,snapshot(w))
}
function nextSecond(w){
  for(let j=0;j<30;j++){
    const s=site(w).sim
    step(s,1/30)
    recordHistory(s)
    advance(w,1/30)
  }
}
// Test the *same alert* twice. At 90 seconds without sugar, a direct
// 25-second convoy can still beat the 120-second worker loss.
function drought(w,policy){
  const deadline=w.tick+3000*30
  while(w.tick<deadline&&site(w,'desert').owner==='us'&&site(w,'desert').sim.hungry<90)nextSecond(w)
  const target=site(w,'desert')
  if(!target.sim||target.sim.hungry<90||target.owner!=='us'){
    console.log(policy,'No Mojave alert before',w.tick/30)
    return
  }
  const summary=()=>ours(w).map(n=>n.id+'/'+workers(n.sim)+'/'+n.sim.sugar+'/'+n.sim.stats.lost).join(' ')
  console.log(policy,'Mojave alert at',w.tick/30,summary())
  if(values.save)save(w,values.save+'-'+policy+'-dry.json')
  for(const source of ['coast','forest']){
    const z=structuredClone(w)
    assert.ok(visit(z,source))
    const action=order(z,'supply','desert')
    const trip=z.trips.find(t=>t.from===source&&t.to==='desert'&&t.kind==='supply')
    if(!trip){console.log(source,action);continue}
    const n=site(z,'desert')
    for(let i=0;i<55;i++)nextSecond(z)
    console.log(policy,'from',source,'ETA',trip.duration,'workers',workers(n.sim),
      'added losses',n.sim.stats.lost-target.sim.stats.lost,'sugar',n.sim.sugar)
  }
}
function trial(policy){
  const reports=[]
  let w=structuredClone(original)
  const action={
    grove:'relay-desert-forest',forest:'relay-forest-coast',loop:'relay',
    split:'relay-desert-coast',blocked:'relay-desert-coast',
    stagger:'relay-desert-coast',indirect:'relay-desert-coast'
  }[policy]||policy
  const message=endingOrder(w,action)
  if(!w.finale){console.log(policy,message);return}
  const r=w.finale.relay
  const elapsed=()=>(w.tick-start)/30
  function send(a,b){
    assert.ok(visit(w,a))
    const route=supplyRoute(w,a,b)
    const result=order(w,'supply',b)
    reports.push(elapsed()+' '+(route?route.join('>')+' '+supplyTime(route)+'s':result))
  }
  if(policy==='loop'){
    send('house','garden')
    send('garden','home')
    send('home','house')
  }
  if(r&&['split','grove','forest','blocked','indirect','stagger'].includes(policy)){
    send(policy==='indirect'?r.closed[0]:r.via,r.endpoints[0].id)
    if(['split','grove','forest','blocked'].includes(policy))send(policy==='blocked'?r.closed[0]:'creek',r.endpoints[1].id)
  }
  const stats=()=>w.nodes.map(n=>[n.id,n.owner==='us'?workers(n.sim):0,n.sim?.sugar||0,n.sim?.stats.lost||0].join('/')).join(' ')
  let empty=0
  for(let i=0;i<120+after;i++){
    if((i===51&&policy==='stagger')||(i===76&&policy==='indirect'))send(r.via,r.endpoints[1].id)
    nextSecond(w)
    if(w.won&&elapsed()===w.finale.elapsed){
      const state=snapshot(w)
      if(values.save)writeFileSync(values.save+'-'+policy+'-win.json',state)
      const restored=JSON.parse(state)
      w=restored.realm
      site(w).sim=restored.s
    }
    empty+=ours(w).filter(n=>n.sim.sugar===0).length
    if(i===119)console.log(policy,reports.join(', '),w.finale.status,w.finale.elapsed,w.finale.reason||w.finale.record,stats())
  }
  if(after)console.log(policy,'after',after,'empty-nest-seconds',empty,stats())
  if(values.save)save(w,values.save+'-'+policy+'-end.json')
  if(values.drought&&w.won)drought(w,policy)
}
tests.forEach(trial)
