import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,order,advance} from '../src/campaign.js'
import {createGame,step} from '../src/sim.js'
import {broodClock,broodAlert} from '../src/brood-relief.js'
import {distressQueue} from '../src/distress.js'

function setup(){
  const w=campaign(createGame(42))
  w.unlocked=true
  const home=site(w),rose=site(w,'garden')
  rose.owner='us'
  rose.sim=campaign(createGame(73)).nodes[0].sim
  rose.sim.habitat='garden'
  home.sim.protein=6
  home.sim.ants[0].auto=false
  rose.sim.ants[0].auto=false
  broodClock(w,rose)
  return {w,home,rose}
}
test('persistent unmet protein demand can call for real stock from a neighboring pantry',()=>{
  const {w,home,rose}=setup()
  w.time=89
  assert.equal(broodAlert(w,rose,true),undefined)
  w.time=90
  w.tick=2700
  assert.match(distressQueue(w,true).find(a=>a.kind==='brood').actions,/feedBrood:garden:home/)
  order(w,'feedBrood','garden','home')
  assert.equal(home.sim.protein,3)
  assert.equal(rose.sim.protein,0)
  assert.equal(w.trips.length,1)
  assert.equal(w.trips[0].duration,25)
  assert.equal(w.trips[0].cargo,'protein')
  assert.equal(broodAlert(w,rose,true),undefined)
  const saved=JSON.parse(JSON.stringify(w))
  order(saved,'feedBrood','garden','home')
  assert.equal(saved.trips.length,1)
  for(let i=0;i<26*30;i++){
    step(site(saved).sim)
    advance(saved,1/30)
  }
  assert.equal(site(saved,'garden').sim.protein,3)
  assert.equal(site(saved,'garden').sim.shortSince,undefined)
})
test('no duplicate rescue when a returning carrier can finish, and no stale stock spending',()=>{
  const {w,home,rose}=setup()
  w.time=120
  assert.ok(broodAlert(w,rose,true))
  rose.sim.ants[0].load='protein'
  assert.equal(broodAlert(w,rose,true),undefined)
  order(w,'feedBrood','garden','home')
  assert.equal(home.sim.protein,6)
  rose.sim.ants[0].load=null
  home.sim.protein=4
  assert.doesNotMatch(broodAlert(w,rose,true).actions,/feedBrood/)
  order(w,'feedBrood','garden','home')
  assert.equal(home.sim.protein,4)
  home.sim.protein=6
  home.sim.lineage.recognition=10
  rose.sim.lineage.recognition=80
  assert.match(broodAlert(w,rose,true).actions,/2 arrive/)
  rose.sim.larvae=0
  broodClock(w,rose)
  assert.equal(rose.sim.shortSince,undefined)
})

test('remote scouting changes the next search only at the hungry nest',()=>{
  const {w,home,rose}=setup()
  w.time=90
  const original=structuredClone(rose.sim.ants)
  assert.match(broodAlert(w,rose,true).actions,/sweepBrood:garden/)
  assert.match(order(w,'sweepBrood','garden'),/fan out/)
  assert.equal(w.active,'home')
  assert.deepEqual(rose.sim.ants,original)
  assert.equal(rose.sim.searchPolicy,'fan')
  assert.equal(home.sim.searchPolicy,undefined)
  assert.equal(home.sim.protein,6)
  assert.doesNotMatch(broodAlert(w,rose,true).actions,/sweepBrood/)
  delete rose.sim.searchPolicy
  rose.sim.protein=1
  assert.match(order(w,'sweepBrood','garden'),/Check the nursery/)
  assert.equal(rose.sim.searchPolicy,undefined)
})
