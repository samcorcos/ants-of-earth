import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site} from '../src/campaign.js'
import {firstDuration} from '../src/first-duration.js'
import {chooseTrip,firstTripHTML,handoffGoal} from '../src/first-trip.js'
import {firstReturn} from '../src/old-trail.js'
import {command,createGame} from '../src/sim.js'
import {dist} from '../src/terrain.js'
import {unlocks} from '../src/unlocks.js'
import {restore} from './peach-pass-run.js'
import {sites} from './shaft-window-run.js'
import {play} from './shoreline-run.js'

const south={x:1480,y:1355},north={x:1480,y:1120}
const offer=w=>firstTripHTML(site(w).sim,site(w)).includes('errand:0:repeat')
const handoff=s=>assert.match(chooseTrip(s,0,true),/take the peach run/)

function supply(walk){
  const s=createGame(sites.north[0],'park'),w=campaign(s),a=s.ants[0],f=s.foods[0]
  if(walk){
    // Walk D, then E in macro. The ordinary field's first Gather
    // instead creates a marked main-gate path, even with no extra pins.
    assert.ok(play(w,40,()=>{
      if(dist(a,f)<32)return true
      command(s,{type:'drive',dx:1,dy:0})
      return false
    }))
  }else command(s,{type:'trail',id:0,points:[]})
  command(s,{type:'food',id:0})
  assert.ok(play(w,30,()=>a.load))
  assert.equal(offer(w),false)
  command(s,{type:'bend',...south})
  assert.ok(play(w,40,()=>a.career.delivered))
  assert.equal(!!f.line?.length,walk)
  assert.ok(f.taught)
  return restore(w)
}

function dig(w){
  const s=site(w).sim,a=s.ants[0]
  command(s,{type:'dig'})
  assert.ok(play(w,30,()=>a.task==='dig'))
  assert.equal(handoffGoal(s,a,true),undefined)
  assert.ok(play(w,20,()=>a.career.dug))
  assert.equal(unlocks(s,w).orders,true)
}

function firstWalk(w){
  const s=site(w).sim,f=s.foods[0],path=f.planned.path
  const estimate=firstDuration(s,f,Math.ceil((1-s.brood.find(b=>b.stage==='pupa').progress)*240))
  assert.ok(play(w,200,()=>s.issued===2))
  const b=s.ants.find(a=>!a.rival&&a.number===2),start=s.time
  assert.equal(b.haul?.source,0)
  assert.deepEqual(b.path,path.slice(1))
  assert.ok(play(w,35,()=>b.load))
  assert.deepEqual(b.path,path.slice().reverse())
  assert.ok(play(w,35,()=>b.career.delivered))
  assert.equal(b.career.firstTrip.source,0)
  assert.ok(Math.abs(s.time-start-estimate)<.6)
  return +(s.time-start).toFixed(2)
}

test('a marked direct Gather proves a real handoff, including after 01 digs',()=>{
  const w=supply(false),s=site(w).sim
  assert.equal(s.foods[0].planned.points.length,0)
  assert.ok(offer(w))
  handoff(s)
  dig(w)
  firstWalk(restore(w))
})

test('02 follows the marked return or a newer order after the teacher finishes digging',()=>{
  const w=supply(true),n=site(w),s=n.sim
  const draft=firstReturn(n,0)
  assert.deepEqual(draft.points,[south])
  command(s,{type:'trail',id:0,points:draft.points})
  dig(w)
  assert.ok(offer(w))
  handoff(s)
  const inherited=firstWalk(restore(w))
  command(s,{type:'trail',id:0,points:[north]})
  const revised=firstWalk(restore(w))
  assert.notEqual(inherited,revised)
})

test('a plan alone cannot promise an unvisited, replaced or stale source',()=>{
  const s=createGame(sites.north[0],'park'),w=campaign(s),m=s.foods[1]
  command(s,{type:'move',x:m.x,y:m.y,scentId:m.id})
  assert.ok(play(w,60,()=>s.stats.delivered))
  command(s,{type:'trail',id:0,points:[north]})
  assert.equal(offer(w),false)
  chooseTrip(s,0,true)
  assert.equal(s.firstTrip,undefined)

  // A replacement normally clears all three fields. Also guard an old
  // marked path when a current delivery is still known from the save.
  const original=supply(false),old=site(original).sim.foods[0]
  for(const change of [
    {fell:1,taught:false,line:null,planned:null},
    {fell:1,planned:{...old.planned,placed:0}},
    {planned:{...old.planned,path:[]}}
  ]){
    const copy=restore(original),c=site(copy).sim
    Object.assign(c.foods[0],change)
    assert.equal(offer(copy),false)
    chooseTrip(c,0,true)
    assert.equal(c.firstTrip,undefined)
  }
})
