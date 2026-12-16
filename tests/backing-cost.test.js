import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,cost,order,site,visit} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {kinHTML,kinArrival,careOnReturn} from '../src/kin-trade.js'
import {kinFlightStep} from '../src/kin-flight.js'

function plan(id='garden'){
  const w=campaign(createGame(42)),h=site(w),n=site(w,id)
  const sim=site(campaign(createGame(43))).sim
  w.unlocked=true
  Object.assign(n,{owner:'us',sim})
  Object.assign(sim,{habitat:id,sugar:8,rooms:1})
  for(let i=1;i<6;i++)worker(h.sim)
  Object.assign(h.sim,{sugar:24,protein:6})
  h.sim.stats.fed=5
  assert.ok(visit(w,id))
  assert.match(order(w,'delegate',id),/care stays on/)
  assert.match(order(w,'split',h.id),/own lineage/)
  if(id!=='garden')site(w,'garden').owner='red'
  kinFlightStep(w,h,cost,assert.fail,()=>{})
  assert.equal(h.intent.to,'house')
  const html=()=>kinHTML(w,n,h,(_key,text)=>text,cost)
  return {w,h,n,html}
}

test('backing the richer nest interrupts its plan, but control of both still costs twelve',()=>{
  const {w,h,n,html}=plan()
  const before=structuredClone(w)
  assert.match(html(),/Back Oak Hollow to stop this flight.*pay 12 sugar to reunite Rose Garden/)
  assert.match(careOnReturn(n),/Delegate care again at Rose Garden for free/)
  assert.deepEqual(w,before)
  assert.match(order(w,'reunite',h.id),/Set aside twelve/)
  assert.deepEqual(w,before)
  assert.match(order(w,'steward',h.id),/Following Oak Hollow/)
  assert.equal(h.intent,undefined)
  assert.equal(n.owner,'kin')
  assert.equal(n.delegated,undefined)
  assert.equal(careOnReturn(n),'')
  assert.deepEqual([h.sim.sugar,n.sim.sugar],[24,8])
  assert.match(order(w,'reunite',n.id),/25s until arrival/)
  assert.match(order(w,'reunite',n.id),/on the trail/)
  assert.equal(h.sim.sugar,12)
  assert.equal(w.trips.length,1)
  const [t]=w.trips.splice(0)
  kinArrival(w,t,n,()=>{})
  assert.equal(n.owner,'us')
  assert.equal(n.delegated,undefined)
  const after=[h.sim.sugar,n.sim.sugar,w.tick]
  assert.match(order(w,'delegate',n.id),/care stays on/)
  assert.equal(n.delegated,'standing')
  assert.deepEqual([h.sim.sugar,n.sim.sugar,w.tick],after)
})

test('a locked handover never offers the other pantry, even with an open reverse trail',()=>{
  for(const cause of ['migration','flight','incursion','reclaim']){
    const {w,h,n,html}=plan()
    if(cause==='migration')w.trips.push({kind:'move',from:h.id,to:n.id})
    else if(cause==='flight')w.journey={to:'creek'}
    else n.sim[cause]={}
    assert.doesNotMatch(html(),/can pay 12/)
    assert.match(html(),/cannot switch branches/)
    const before=structuredClone(w)
    assert.match(order(w,'steward',h.id),/Wait for departing/)
    assert.deepEqual(w,before)
    n.sim.sugar=12
    assert.match(html(),/Reunite now to stop this flight/)
    assert.match(order(w,'reunite',h.id),/25s until arrival/)
  }
})

test('a nearby kin guide can lose the reverse route when the branch changes hands',()=>{
  const {w,h,n,html}=plan('creek'),relay=site(w,'garden')
  const sim=site(campaign(createGame(44))).sim
  Object.assign(relay,{owner:'kin',sim})
  sim.habitat=relay.id
  // Only Willow Creek has a sister at the relay. After exchanging control
  // its independent workers cannot ask her to guide a reunion from Oak.
  Object.assign(sim.ants[0].career,{homeSeed:n.sim.seed,originNumber:5})
  assert.match(html(),/Reunite · 12 sugar · 50s/)
  assert.doesNotMatch(html(),/can pay 12/)
  const noGuide=structuredClone(w)
  assert.match(order(noGuide,'steward',h.id),/Following/)
  assert.match(order(noGuide,'reunite',n.id),/No open trail/)
  Object.assign(worker(sim).career,{homeSeed:h.sim.seed,originNumber:7})
  assert.match(html(),/Oak Hollow can pay 12 sugar to reunite Willow Creek/)
  assert.match(order(w,'steward',h.id),/Following/)
  assert.match(order(w,'reunite',n.id),/50s until arrival/)
})

test('no promise if the plan ended or the other nest cannot pay',()=>{
  const {h,html}=plan()
  h.sim.sugar=11
  assert.doesNotMatch(html(),/can pay 12/)
  h.sim.sugar=24
  delete h.intent
  assert.doesNotMatch(html(),/can pay 12/)
})
