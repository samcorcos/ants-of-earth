import assert from 'node:assert/strict'
import test from 'node:test'
import {advance,campaign,adjacent,order,site,visit} from '../src/campaign.js'
import {endingOrder,endingStep,endingsHTML} from '../src/endings.js'
import {supplyRoute,supplyTime,supplyArrived} from '../src/supply.js'
import {expeditionHTML} from '../src/expedition.js'
import {shortage} from '../src/shortage.js'
import {createGame,step} from '../src/sim.js'

function seven(species='trail'){
  const w=campaign(createGame(42),species)
  for(const n of w.nodes){
    const s=n.sim=campaign(createGame(42+n.index),species).nodes[0].sim
    s.sugar=24
    s.habitat=n.id
    n.owner='us'
  }
  w.qualified=true
  w.unlocked=true
  w.crossings={house:4,garden:0}
  return w
}
function send(w,from,to){
  visit(w,from)
  const before=w.trips.length
  order(w,'supply',to)
  assert.equal(w.trips.length,before+1)
  return w.trips.at(-1)
}
function play(w,seconds){
  for(let i=0;i<seconds*30;i++){
    step(site(w).sim,1/30)
    advance(w,1/30)
  }
}
const reload=w=>JSON.parse(JSON.stringify(w))
const eta=(w,a,b)=>supplyTime(supplyRoute(w,a,b))

test('the worn bank closes in both directions. Withdrawal restores it without losing freight',()=>{
  const w=seven()
  const prior=send(w,'house','desert')
  const page=endingsHTML(w)
  assert.ok(page.includes('Pantry Lane ↔ Willow Creek (4 crossings)'))
  assert.match(page,/24 sugar/)
  assert.match(page,/30s until a worker starves/)
  endingOrder(w,'relay-desert-coast')
  assert.equal(eta(w,'house','creek'),50)
  assert.equal(eta(w,'creek','house'),50)
  assert.ok(adjacent('house','creek'))
  play(w,52)
  assert.equal(w.deliveries,1)
  assert.equal(w.finale.relay.endpoints[0].sugar,6)
  assert.ok(!w.finale.relay.crossed)
  assert.deepEqual(prior.route,['house','creek','desert'])
  endingOrder(w,'withdraw')
  assert.equal(eta(w,'house','creek'),25)
  assert.ok(!w.bypass)
})

test('separate crews open a two-way freight trail, preserved across saves, never a founding link',()=>{
  let w=seven()
  endingOrder(w,'relay-desert-coast')
  assert.equal(send(w,'garden','desert').duration,50)
  assert.equal(supplyRoute(w,'house','coast'),null)
  assert.equal(send(w,'creek','coast').duration,25)
  play(w,31)
  w=reload(w)
  assert.equal(w.finale.relay.endpoints[1].sugar,6)
  assert.ok(!w.won)
  play(w,22)
  assert.equal(w.won,true)
  assert.ok(w.finale.elapsed<=51)
  assert.match(endingsHTML(w),/Mojave Wash ↔ Monterey Dunes/)
  w=reload(w)
  assert.equal(eta(w,'creek','house'),25)
  assert.equal(eta(w,'coast','desert'),25)
  assert.equal(eta(w,'desert','coast'),25)
  assert.equal(eta(w,'forest','desert'),50)
  assert.equal(adjacent('desert','coast'),false)
  send(w,'coast','desert')
  assert.equal(eta(w,'coast','desert'),50)
  assert.equal(eta(w,'desert','coast'),25)
  site(w,'coast').owner='kin'
  assert.equal(supplyRoute(w,'desert','coast'),null)
})

test('hostile scent reduces cargo, protein cannot substitute and the crews each spend six once',()=>{
  const w=seven()
  endingOrder(w,'relay')
  const shipment={from:'garden',to:'desert',route:['garden','creek','desert']}
  supplyArrived(w,{...shipment,barrier:{}})
  supplyArrived(w,{...shipment,cargo:'protein'})
  supplyArrived(w,{from:'creek',to:'forest',route:['creek','forest']})
  assert.deepEqual(w.finale.relay.endpoints.map(e=>e.sugar),[4,6])
  endingStep(w)
  assert.ok(!w.won)
  supplyArrived(w,shipment)
  site(w,'forest').sim.sugar=6
  endingStep(w)
  assert.ok(!w.won)
  site(w,'forest').sim.sugar=7
  endingStep(w)
  endingStep(w)
  assert.ok(w.won)
  assert.equal(site(w,'forest').sim.sugar,1)
  assert.equal(site(w,'desert').sim.sugar,18)
  assert.equal(site(w,'garden').sim.sugar,24)
})

test('failed settlements cannot be replaced to inherit a crew. Old relay saves keep their original terms',()=>{
  const w=seven()
  endingOrder(w,'relay')
  const old=reload(w)
  delete old.finale.relay
  old.deliveries=3
  for(const time of [40,80,120]){
    old.tick=time*30
    endingStep(old)
  }
  assert.ok(old.won)
  assert.equal(site(old,'house').sim.sugar,30)
  assert.ok(!old.bypass)
  site(w,'desert').sim.seed++
  endingStep(w)
  assert.equal(w.finale.status,'failed')
  assert.ok(!w.bypass)
  assert.equal(eta(w,'house','creek'),25)
})

test('a backup donor ignores transient queues but respects the trail and closure',()=>{
  const w=seven(),a=site(w,'home'),d=site(w,'desert')
  a.sim.sugar=d.sim.sugar=5
  a.sim.pledge={kind:'sugar',state:'dry',to:'desert'}
  for(const f of a.sim.foods)f.amount=0
  const timing=id=>shortage(w,a,true).options.find(v=>v.n.id===id).eta
  assert.equal(timing('house'),50)
  endingOrder(w,'relay-desert-coast')
  assert.equal(timing('house'),75)
  send(w,'garden','desert')
  send(w,'creek','coast')
  play(w,53)
  assert.equal(timing('coast'),25)
})

test('staging both loads supplies the crews but only a new convoy proves the detour',()=>{
  let w=seven()
  send(w,'garden','forest')
  send(w,'house','desert')
  play(w,49)
  endingOrder(w,'relay')
  w=reload(w)
  play(w,3)
  assert.equal(w.deliveries,2)
  assert.deepEqual(w.finale.relay.endpoints.map(e=>e.sugar),[6,6])
  assert.ok(!w.won&&!w.finale.relay.crossed)
  assert.match(endingsHTML(w),/Both crews supplied. Send a new sugar convoy from Rose Garden to Mojave Wash or Sierra Grove/)
  const idle=reload(w)
  play(idle,118)
  assert.equal(idle.finale.status,'failed')
  assert.equal(idle.deliveries,2)
  assert.equal(send(w,'garden','forest').duration,50)
  assert.match(endingsHTML(w),/50s to arrival/)
  play(w,20)
  w=reload(w)
  play(w,31)
  assert.ok(w.won)
  assert.equal(w.deliveries,3)
  assert.equal(w.finale.relay.endpoints[1].sugar,12)
})

test('departures on the same paused tick keep their order. Existing trials honor unmarked convoys',()=>{
  const w=seven()
  send(w,'garden','forest')
  endingOrder(w,'relay')
  send(w,'creek','desert')
  const old=reload(w)
  for(const t of old.trips)delete t.beforeClosure
  play(old,52)
  assert.ok(old.won)
  play(w,52)
  assert.equal(w.deliveries,2)
  assert.ok(!w.won)
  assert.match(endingsHTML(w),/new convoy needed/)
})

test('final-tick freight wins across a reload. One tick late still delivers without winning',()=>{
  const w=seven()
  // Late in the campaign, adding 1/30 repeatedly leaves a displayed
  // 50-second shipment a fraction of a nanosecond short of its deadline.
  w.time=3494
  w.tick=w.time*30
  play(w,11/30)
  endingOrder(w,'relay')
  send(w,'creek','forest')
  play(w,70)
  visit(w,'garden')
  for(const offset of [0,1]){
    let branch=reload(w)
    play(branch,offset/30)
    const label=offset?'after deadline':'on the deadline'
    assert.ok(expeditionHTML(branch,'desert').includes('50s via Willow Creek · '+label))
    assert.equal(send(branch,'garden','desert').duration,50)
    assert.ok(endingsHTML(branch).includes('50s to arrival · '+label))
    play(branch,49)
    branch=reload(branch)
    play(branch,(29-offset)/30)
    assert.equal(branch.finale.status,'running')
    play(branch,1/30)
    assert.equal(branch.tick-branch.finale.start,3600)
    assert.equal(branch.finale.status,offset?'failed':'won')
    assert.equal(branch.deliveries,offset?1:2)
    play(branch,1/30)
    assert.equal(branch.deliveries,2)
    assert.equal(branch.won,!offset)
  }
})

test('spore showers open the next donation window 40 seconds from the actual start',()=>{
  let w=seven('fungus')
  for(const n of w.nodes)n.sim.lineage.economy.garden=12
  play(w,1/30)
  endingOrder(w,'graft')
  for(const id of ['home','house','garden']){
    assert.match(endingOrder(w,'cut-'+id),/Cutting saved/)
    play(w,1199/30)
    assert.match(endingOrder(w,'cut-forest'),/already safe/)
    w=reload(w)
    play(w,1/30)
  }
  assert.equal(w.finale.status,'won')
  assert.equal(w.tick-w.finale.start,3600)
})
