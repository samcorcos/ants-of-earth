import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createGame,step,command,worker} from '../src/sim.js'
import {preyFall} from '../src/windfall.js'
import {carriedReport,recruitOrder,recruitSense} from '../src/recruit.js'
import {huntOrder,huntHTML} from '../src/prey.js'
import {point,dist} from '../src/terrain.js'
import {dump,load} from '../src/save.js'

const wait=(s,condition)=>{
  for(let i=0;i<1800&&!condition();i++)step(s)
  assert.ok(condition(),'Expected the worker to finish this leg')
}
const id=15
const cache=new Map()

// Mechanism control. Place a late colony at its usual entrance with
// Peach #11 as the only ripe host. The prey pulse chooses Moth #16.
// A worker must inspect it and actually walk her report home.
function orchard(mode='gate'){
  if(cache.has(mode))return structuredClone(cache.get(mode))
  const s=createGame(5),a=s.ants[0],f=s.foods[id],t=6600
  Object.assign(s,{time:t,tick:t*30,larvae:0,pupae:0,brood:[],sugar:32,protein:2})
  Object.assign(s.rival,{sugar:32,protein:12})
  for(const b of s.ants)b.career.born=t
  for(const f of s.foods)f.amount=0
  s.foods[10].amount=8
  preyFall(s)
  assert.equal(f.amount,2)
  assert.equal(f.clutch.host,10)
  recruitOrder(s,mode)
  command(s,{type:'move',...point(f)})
  wait(s,()=>s.recruit.memory[a.id]?.[id])
  command(s,{type:'retreat'})
  wait(s,()=>s.recruit.reports[id])
  assert.ok(dist(a,f)>800)
  assert.equal(s.recruit.reports[id].amount,mode==='gate'?1:2)
  assert.equal(s.recruit.reports[id].restUntil,undefined)
  cache.set(mode,structuredClone(s))
  return s
}

function carrier(s){
  const b=worker(s)
  command(s,{type:'role',role:'carrier',id:b.id})
  return b
}

for(const mode of ['gate','old','discovery']){
  test(mode+' dispatch cannot read a distant insect count or a lost clutch',()=>{
    const start=orchard(mode)
    let prior
    for(const change of ['none','last','no clutch']){
      const s=structuredClone(start),f=s.foods[id],b=carrier(s)
      if(change!=='none')f.amount=1
      if(change==='no clutch')delete f.clutch
      const heard=recruitSense(s,b).get(id)
      step(s)
      assert.equal(b.task,'forage')
      assert.equal(b.source,id)
      const decision={heard,path:b.path.map(point),reason:b.reason}
      assert.deepEqual(decision,prior??decision)
      prior=decision
      wait(s,()=>b.task==='home')
      assert.equal(b.load,change==='last'?null:'protein')
      assert.equal(f.amount,change==='no clutch'?0:1)
    }
  })
}

function returning(){
  const s=orchard(),f=s.foods[id],b=carrier(s)
  f.amount=1
  wait(s,()=>b.task==='home'&&dist(b,f)>220)
  assert.match(b.reason,/Leaving the last Moth/)
  assert.match(carriedReport(s,b),/Moth #16.*report a possible hatch/)
  assert.equal(carriedReport(s,s.ants[0]),undefined)
  assert.equal(s.recruit.memory[b.id][id].restUntil,f.clutch.at)
  assert.equal(s.recruit.reports[id].restUntil,undefined)
  assert.doesNotMatch(huntHTML(s),/One insect reported/)
  return s
}

test('a reserve warning travels in an empty worker and survives a reload or policy change',()=>{
  const start=returning()
  for(const s of [start,load(dump({s:start})).s]){
    wait(s,()=>s.recruit.reports[id].restUntil)
    const f=s.foods[id]
    assert.equal(s.stats.delivered,0)
    assert.equal(s.recruit.reports[id].restUntil,f.clutch.at)
    const message=huntHTML(s)
    assert.match(message,/One insect reported at #16/)
    // A second loss, a hatch elsewhere and the state of the host are
    // unknown at this entrance. They cannot revoke the delivered news.
    f.amount=0
    delete f.clutch
    s.foods[10].amount=0
    assert.equal(huntHTML(s),message)
    for(const mode of ['old','gate','discovery','gate']){
      recruitOrder(s,mode)
      const probe=structuredClone(s),b=carrier(probe)
      step(probe)
      assert.notEqual(b.source,id)
      assert.match(huntHTML(s),/One insect reported/)
    }
    s.time=s.recruit.reports[id].time+120
    // The count fades before the projected hatch. The dated reminder
    // does not suppress a tester or promise that any insect survived.
    assert.match(huntHTML(s),/Possible hatch in/)
    const b=carrier(s)
    step(s)
    assert.equal(b.source,id)
    s.time=s.recruit.reports[id].restUntil
    assert.match(huntHTML(s),/A hatch may be due/)
    s.time+=45
    assert.doesNotMatch(huntHTML(s),/One insect reported/)
  }
})

test('only a discovered, closer entrance can qualify the hatch reminder',()=>{
  const s=returning(),f=s.foods[id]
  wait(s,()=>s.recruit.reports[id].restUntil)
  const before=huntHTML(s)
  assert.doesNotMatch(before,/entrance is closer/)
  Object.assign(s.rival,{x:f.x+200,y:f.y,sugar:0,protein:0})
  assert.equal(huntHTML(s),before)
  s.rival.seen=true
  assert.match(huntHTML(s),/entrance is closer/)
  s.shaft={x:f.x+120,y:f.y}
  assert.equal(huntHTML(s),before)
})

test('simultaneous claims on two moths leave one breeder and never grant a second load',()=>{
  const s=orchard('old'),b=carrier(s),c=carrier(s)
  step(s)
  assert.equal(b.source,id)
  assert.equal(c.source,id)
  wait(s,()=>b.task==='home'&&c.task==='home')
  assert.equal([b,c].filter(a=>a.load).length,1)
  assert.equal(s.foods[id].amount,1)
})

test('workers spare a moth only on a free, well provisioned trip',()=>{
  const start=returning()
  wait(start,()=>start.recruit.reports[id].restUntil)
  const witness=start.ants.find(a=>a.number===2&&!a.rival)
  command(start,{type:'role',role:'nurse',id:witness.id})
  for(const choice of ['direct','repeat','focus','urgent','pack','harvest']){
    const s=structuredClone(start),f=s.foods[id],a=s.ants[0]
    if(choice==='repeat')command(s,{type:'repeat',id})
    if(choice==='direct')command(s,{type:'food',id})
    if(choice==='focus')command(s,{type:'assign',id})
    if(choice==='urgent')s.protein=1
    if(choice==='pack')s.pledge={state:'packing',source:id,needed:3,packed:0,kind:'protein'}
    if(choice==='harvest')huntOrder(s,'harvest')
    const b=['direct','repeat'].includes(choice)?a:carrier(s)
    wait(s,()=>b.load)
    assert.equal(b.source,id,choice)
    assert.equal(b.load,'protein',choice)
    assert.equal(f.amount,0,choice)
  }
  const s=orchard()
  recruitOrder(s,'classic')
  s.foods[id].amount=1
  const b=carrier(s)
  step(s)
  assert.notEqual(b.source,id)
})

test('a deadline must describe one observed insect within a single breeding interval',()=>{
  const s=returning(),a=s.ants.find(v=>v.number===2&&!v.rival)
  const note=s.recruit.memory[a.id][id]
  for(const restUntil of ['6810',-10,note.time,999999]){
    note.restUntil=restUntil
    assert.throws(()=>load(dump({s})),/Incomplete colony/)
  }
  delete note.restUntil
  s.recruit.reports[10]={amount:1,time:s.time,restUntil:6810}
  assert.throws(()=>load(dump({s})),/Incomplete colony/)
})

test('v6 moth witnesses retain both a rough report and the private exact observation',()=>{
  const raw=gunzipSync(readFileSync(new URL('fixtures/saves/moth-report-v6.json.gz',import.meta.url)))
  const d=JSON.parse(raw)
  assert.equal(d.version,6)
  const before=d.s.recruit
  assert.equal(before.reports[1].worker,1)
  assert.equal(before.reports[1].amount,1)
  assert.ok(before.memory[0][1].amount>1)
  const migrated=load(raw)
  assert.deepEqual(migrated.s.recruit,before)
  before.reports[1].restUntil=80
  before.memory[0][1].restUntil=80
  assert.deepEqual(load(JSON.stringify(d)).s.recruit,migrated.s.recruit)
  for(let i=0;i<1800;i++)step(migrated.s)
  assert.deepEqual(load(dump(migrated)).s.recruit,migrated.s.recruit)
})
