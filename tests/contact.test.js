import test from 'node:test'
import assert from 'node:assert/strict'
import {choice,earned,run} from './contact.js'
import {command} from '../src/sim.js'
import {site} from '../src/campaign.js'
import {dist} from '../src/terrain.js'
import {contactHTML} from '../src/contact.js'
import {openingOrder} from '../src/opening.js'

const crossing=earned('crossing',77)
const start=w=>{
  const s=site(w).sim
  openingOrder(s,choice(s),command)
  assert.ok(s.track.mission)
  return s
}

test('scent is private until a sister observes a load, with no remote destination preview',()=>{
  const prior=earned('crossing',77,site(crossing).sim.time-.5)
  const s=site(prior).sim
  assert.ok(s.track.trails.length)
  assert.equal(contactHTML(s),'')
  run(prior,.5)
  assert.match(contactHTML(s),/Trace & take/)
  assert.doesNotMatch(contactHTML(s),/Peach/)
  assert.equal(s.foods[6].seen,false)
  assert.equal(s.track.offer.source,undefined)
  const seen=s.ants.find(a=>a.id===s.track.offer.witness)
  assert.ok(dist(seen,s.track.offer.mark)<=380)
})

test('a real worker learns the hidden peach, returns one load and teaches it after save and reload',()=>{
  const w=structuredClone(crossing),s=start(w)
  const {id,mark}=s.track.mission
  const a=s.ants.find(b=>b.id===id)
  assert.deepEqual(a.target,mark)
  assert.equal(a.task,'trace')
  const initial=a.career.delivered||0
  for(let i=0;i<60;i++){
    const before={x:a.x,y:a.y}
    run(w,1/30)
    assert.ok(dist(a,before)<=94/30+.001)
  }
  const copy=JSON.parse(JSON.stringify(w))
  for(const world of [w,copy]){
    const sim=site(world).sim
    for(let i=0;i<70&&!sim.track.report;i++)run(world,1)
    assert.equal(sim.track.report?.food,6)
    assert.match(sim.track.report.reason,/Delivered Peach/)
    assert.ok(sim.foods[6].seen&&sim.foods[6].taught)
    const worker=sim.ants.find(b=>b.id===id)
    assert.equal(worker.career.delivered,initial+1)
    assert.equal(worker.auto,true)
  }
  assert.deepEqual(site(copy).sim.track.report,s.track.report)
})

test('a delayed attempt can lose to Red and passing preserves routine work',()=>{
  const pass=structuredClone(crossing),attempt=structuredClone(crossing),late=structuredClone(crossing)
  const s=site(pass).sim,prior=structuredClone(s.ants)
  openingOrder(s,'track-dismiss',command)
  assert.deepEqual(s.ants,prior)
  assert.equal(contactHTML(s),'')
  const quick=start(attempt)
  run(late,16)
  const slow=start(late)
  const worker=slow.ants.find(a=>a.id===slow.track.mission.id)
  run(late,24)
  assert.match(slow.track.report?.reason||'',/Driven off/)
  assert.ok(worker.career.escapes)
  assert.equal(worker.auto,true)
  run(pass,40)
  run(attempt,40)
  // A successful return teaches the route. Its eventual value depends
  // on competition and the other carriers' work (compare contact.js).
  assert.ok(quick.foods[6].taught)
  assert.ok(!s.foods[6].taught)
  assert.ok(!slow.foods[6].taught)
})

test('leaving a scout on her route can outperform a successful detour',()=>{
  const base=earned('crossing',69),trace=structuredClone(base)
  const pass=site(base).sim,tracked=start(trace)
  openingOrder(pass,'track-dismiss',command)
  let result
  for(let i=0;i<90;i++){
    run(trace,1)
    result??=tracked.track.report?.reason
  }
  assert.match(result||'',/Delivered/)
  run(base,90)
  assert.ok(pass.stats.delivered>tracked.stats.delivered)
  assert.ok(pass.sugar>tracked.sugar)
})

test('recall restores work, steering takes precedence, stale orders cannot dispatch',()=>{
  const recalled=structuredClone(crossing),s=start(recalled)
  const id=s.track.mission.id
  openingOrder(s,'track-stop',command)
  assert.equal(s.ants.find(a=>a.id===id).auto,true)
  assert.equal(s.track.mission,undefined)

  const diverted=structuredClone(crossing),d=start(diverted)
  command(d,{type:'switch',id:d.track.mission.id})
  command(d,{type:'move',x:1140,y:1200})
  run(diverted,.4)
  assert.equal(d.track.mission,undefined)
  const a=d.ants.find(a=>a.id===d.player)
  assert.equal(a.auto,false)
  assert.deepEqual(a.target,{x:1140,y:1200})

  const missed=structuredClone(crossing),m=site(missed).sim
  const old=choice(m)
  run(missed,66)
  openingOrder(m,old,command)
  assert.equal(m.track.mission,undefined)
  assert.equal(contactHTML(m),'')
})
