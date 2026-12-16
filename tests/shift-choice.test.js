import assert from 'node:assert/strict'
import test from 'node:test'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {load} from '../src/save.js'
import {recruitOrder} from '../src/recruit.js'
import {openingHTML,openingOrder} from '../src/opening.js'
import {choose,earnShift} from './shift-choice.js'
import {run,snapshot} from './scout-agreement.js'

let earned
function pair(){
  const w=structuredClone(earned??=earnShift())
  const s=site(w).sim
  const scout=s.ants.find(a=>a.id===s.player),carrier=s.ants.find(a=>a.id===s.opening.id)
  return {w,s,scout,carrier,f:s.foods[s.opening.fruit]}
}
const travel=a=>[a.load,a.task,a.source,a.x,a.y,a.progress,a.path,a.target,a.walked]

test('an earned short shift can continue without camera, cargo, timer or role loss',()=>{
  const {w,s,scout,carrier,f}=pair()
  assert.match(openingHTML(s),/02 repeats/)
  const path=structuredClone(travel(carrier)),prior=structuredClone(scout)
  choose(s,'extend')
  assert.equal(carrier.role,'general')
  assert.equal(carrier.haul.source,f.id)
  assert.equal(s.opening.active,false)
  assert.deepEqual(travel(carrier),path)
  assert.deepEqual(scout,prior)
  assert.equal(s.player,scout.id)
  assert.equal(s.focus,-1)
  const restored=load(snapshot(w)).s
  assert.deepEqual(restored.ants.find(a=>a.id===carrier.id).haul,carrier.haul)
  run(w,90)
  assert.ok(carrier.haul.loads>=2)
  assert.equal(s.stats.fed,0)
  command(s,{type:'releaseHaul',id:carrier.id})
  assert.equal(carrier.haul,undefined)
  assert.equal(carrier.role,'general')
})

test('relieving the carrier with the selected Scout lets her nurse on return',()=>{
  const {w,s,scout,carrier,f}=pair()
  assert.match(openingHTML(s),/Use Scout 01/)
  const path=structuredClone(travel(carrier))
  choose(s,'handoff')
  assert.deepEqual(travel(carrier),path)
  assert.equal(carrier.role,'general')
  assert.equal(carrier.haul,undefined)
  assert.equal(scout.haul.source,f.id)
  assert.equal(scout.role,'scout')
  assert.equal(s.player,scout.id)
  assert.equal(s.focus,-1)
  const restored=load(snapshot(w)).s
  assert.deepEqual(restored.ants.find(a=>a.id===scout.id).haul,scout.haul)
  run(w,40)
  assert.equal(carrier.career.fed,1)
  assert.ok(scout.haul)
  command(s,{type:'releaseHaul',id:scout.id})
  assert.equal(scout.haul,undefined)
  assert.equal(scout.role,'scout')
})

test('a stale choice cannot seize another worker, interrupted duty or unsafe trail',()=>{
  for(const change of [
    ({f})=>f.amount=0,({s,f})=>f.alarm=s.time+10,({s})=>s.focus=1,
    ({s})=>s.opening.active=false,({s})=>s.opening.loads=0,({carrier})=>carrier.health=.6,
    ({carrier})=>carrier.afterDrop={type:'feed'},({s,carrier})=>s.ants.splice(s.ants.indexOf(carrier),1),
    ({s,carrier})=>command(s,{type:'role',id:carrier.id,role:'nurse'})
  ]){
    const p=pair()
    change(p)
    const before=structuredClone(p.s)
    for(const policy of ['extend','handoff'])assert.match(choose(p.s,policy),/changed/)
    assert.deepEqual(p.s,before)
    assert.doesNotMatch(openingHTML(p.s),/opening:(extend|swap)-/)
  }
  for(const change of [
    ({s,carrier})=>command(s,{type:'follow',id:carrier.id}),
    ({s,scout})=>command(s,{type:'role',id:scout.id,role:'general'}),
    ({scout})=>scout.auto=false,({scout})=>scout.task='flee',
    ({scout})=>scout.health=.6,({scout})=>scout.haul={source:1,loads:0}
  ]){
    const p=pair()
    change(p)
    const {s,carrier,f,scout}=p
    const before=structuredClone(s)
    assert.match(openingOrder(s,'swap-'+carrier.id+'-'+f.id+'-'+scout.id,command),/changed/)
    assert.deepEqual(s,before)
    assert.doesNotMatch(openingHTML(s),/opening:swap-/)
    assert.match(openingHTML(s),/opening:extend-/)
  }
})

test('let the two-minute order lapse without accepting a longer assignment',()=>{
  const {w,s,carrier,scout}=pair()
  run(w,76)
  assert.equal(s.opening.reason,'Shift complete')
  assert.equal(carrier.haul,undefined)
  assert.equal(scout.haul,undefined)
  assert.equal(carrier.role,'general')
  assert.equal(scout.role,'scout')
})

test('only a fresh delivered warning may identify a rival on this route',()=>{
  const {s,scout,f}=pair()
  recruitOrder(s,'gate')
  const note={amount:3,time:s.time,redAt:s.time,worker:scout.number}
  s.recruit.memory[scout.id]={[f.id]:note}
  assert.doesNotMatch(openingHTML(s),/saw Red/)
  s.recruit.reports[f.id]={...note}
  assert.match(openingHTML(s),/#1 saw Red here/)
  s.recruit.reports[f.id].redAt-=61
  assert.doesNotMatch(openingHTML(s),/saw Red/)
})
