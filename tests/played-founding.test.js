import test from 'node:test'
import assert from 'node:assert/strict'
import {mature} from './mature.js'
import {advance,campaign,site,launch,leadFlight} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {leaveJourney} from '../src/founding.js'

const base=campaign(mature().s)
const rose=w=>site(w,'garden')
function run(w,done,limit=310){
  for(let i=0;i<limit*30&&!done();i++){
    step(site(w).sim,1/30)
    advance(w,1/30)
  }
  assert.ok(done())
}
function fly(){
  const w=structuredClone(base)
  leadFlight(w,'garden',0)
  assert.ok(w.journey)
  return w
}

test('delegation keeps the timed outcome, even if the player watches takeoff',()=>{
  const w=fly(),solo=structuredClone(base)
  launch(solo,'garden',0)
  run(w,()=>w.trips[0].progress>.2)
  leaveJourney(w)
  for(const world of [w,solo])run(world,()=>rose(world).owner==='us')
  assert.deepEqual(w,solo)
  assert.equal(w.active,'home')
  assert.equal(rose(w).sim.protein,1)
  assert.ok(rose(w).sim.ants[0].auto)
})

test('occupied land cuts the scene without refunding the losing flight',()=>{
  const w=fly()
  assert.equal(site(w).sim.sugar,site(base).sim.sugar-10)
  assert.equal(site(w).sim.protein,site(base).sim.protein-2)
  run(w,()=>w.trips[0].progress>.998)
  rose(w).owner='red'
  run(w,()=>!w.journey,1)
  assert.equal(w.active,'home')
  assert.equal(rose(w).owner,'red')
  assert.ok(!rose(w).sim)
  assert.ok(w.log.some(e=>e.text.startsWith('Flight failed')))
})

test('a scout choice survives chamber save, background hatching returns to Auto',()=>{
  const w=fly()
  w.journey.scout=3
  run(w,()=>rose(w).sim?.incubation)
  assert.equal(rose(w).sim.ants.filter(a=>!a.rival).length,0)
  const saved=JSON.parse(JSON.stringify(w))
  leaveJourney(w)
  for(const world of [w,saved]){
    run(world,()=>!rose(world).sim.incubation,13)
    const s=rose(world).sim
    assert.equal(s.ants[0].auto,world===w)
    assert.equal(s.firstClutch.scout,3)
    assert.equal(s.foods[3].seen,true)
    assert.equal(s.protein,0)
  }
})

function firstFive(feed){
  const w=fly()
  run(w,()=>w.active==='garden')
  const s=site(w).sim
  assert.equal(s.ants[0].auto,false)
  command(s,{type:'food',id:0})
  run(w,()=>s.stats.delivered)
  if(feed){
    command(s,{type:'move',x:740,y:920})
    run(w,()=>s.foods[1].seen)
    command(s,{type:'food',id:1})
    run(w,()=>s.protein)
    command(s,{type:'feed'})
    run(w,()=>s.stats.fed)
  }
  command(s,{type:'dig'})
  run(w,()=>s.rooms)
  run(w,()=>s.time>=300)
  return [s.firstClutch.batch,s.brood.length,s.founding.eggs]
}

test('same garden, peach and chamber. Fetching moth and feeding before laying grows the five-minute brood',()=>{
  assert.deepEqual(firstFive(true),[3,4,4])
  assert.deepEqual(firstFive(false),[1,3,2])
})
