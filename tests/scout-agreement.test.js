import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,command} from '../src/sim.js'
import {recruitOrder,recruitHTML,recruitSense,sampleTrails} from '../src/recruit.js'
import {site} from '../src/campaign.js'
import {load} from '../src/save.js'
import {explain} from '../src/reasons.js'
import {openingChoice,openingHTML,openingOrder} from '../src/opening.js'
import {returning,run,snapshot,scoutShift,pauseCarrier} from './scout-agreement.js'

function scouts(){
  const s=createGame(42),a=s.ants[0],b=worker(s),c=worker(s)
  const peach=s.foods[0],plum=s.foods[3]
  recruitOrder(s,'gate')
  peach.seen=plum.seen=true
  function move(worker,point){
    Object.assign(worker,{x:point.x,y:point.y})
    s.time++
    sampleTrails(s)
  }
  function visit(worker,f){
    move(worker,f)
    move(worker,s.home)
  }
  const heard=f=>recruitSense(s,c).get(f.id)
  return {s,a,b,c,peach,plum,move,visit,heard}
}

test('the gate needs two different rich sightings and no second rich trail',()=>{
  const {s,a,b,peach,plum,visit,heard}=scouts()
  visit(a,peach)
  visit(a,peach)
  assert.equal(heard(peach).amount,1)
  visit(b,peach)
  assert.equal(heard(peach).amount,3)
  assert.match(recruitHTML(s),/#1 and #2 agree on fruit #1/)
  const first=s.recruit.reports[0].peer.time
  visit(b,peach)
  assert.equal(s.recruit.reports[0].peer.time,first)
  // Depletion beyond the gate is not new evidence.
  peach.amount=0
  assert.equal(heard(peach).amount,3)
  s.time=first+60
  assert.equal(heard(peach).amount,1)
  visit(a,peach)
  assert.equal(heard(peach).amount,0)
  peach.amount=10
  visit(b,peach)
  assert.equal(heard(peach).amount,1)
  visit(a,peach)
  assert.equal(heard(peach).amount,3)
  visit(a,plum)
  assert.equal(heard(peach).amount,1)
  plum.amount=2
  assert.equal(heard(peach).amount,1)
  visit(a,plum)
  assert.equal(heard(peach).amount,3)
})

test('a warning has to come home and a lone disputed fruit still gets a tester',()=>{
  const {s,a,b,peach,plum,move,visit,heard}=scouts()
  const rival=s.ants.find(a=>a.rival)
  visit(a,peach)
  visit(b,peach)
  move(rival,peach)
  assert.equal(heard(peach).amount,3)
  move(a,peach)
  assert.equal(heard(peach).amount,3)
  const seen=s.time
  move(rival,s.rival)
  move(a,s.home)
  assert.equal(s.recruit.reports[0].redAt,seen)
  assert.equal(heard(peach).amount,1)
  assert.match(recruitHTML(s),/saw Red at fruit #1.*One tester/)
  visit(b,plum)
  assert.equal(heard(peach).amount,0)
  assert.match(heard(plum).why,/#1 saw Red/)
  assert.match(recruitHTML(s),/Recruits try another trail/)
  command(s,{type:'assign',id:0})
  assert.equal(recruitSense(s,b),undefined)
  command(s,{type:'assign',id:-1})
  s.time=seen+60
  assert.equal(heard(peach).amount,1)
  assert.doesNotMatch(recruitHTML(s),/saw Red/)
})

test('simultaneous visitors agree unless either one saw Red',()=>{
  for(const warned of [null,1,2]){
    const {s,a,b,peach,heard}=scouts()
    const rival=s.ants.find(a=>a.rival)
    for(const member of [a,b])Object.assign(member,{x:peach.x+(member.number===1?110:-110),y:peach.y})
    if(warned)Object.assign(rival,{x:peach.x+(warned===1?110:-110),y:peach.y})
    s.time=1
    sampleTrails(s)
    for(const member of [a,b])Object.assign(member,s.home)
    s.time=2
    sampleTrails(s)
    const report=s.recruit.reports[0]
    assert.equal(heard(peach).amount,warned?1:3)
    if(warned){
      assert.equal(report.redAt,1)
      assert.equal(report.worker,warned)
      assert.equal(report.peer,undefined)
    }else assert.equal(report.peer.worker,1)
    // Lingering near the entrance cannot refresh an observation.
    s.time=61
    sampleTrails(s)
    assert.equal(heard(peach).amount,1)
    assert.doesNotMatch(recruitHTML(s),/saw Red|agree on fruit/)
  }
})

test('an older visitor cannot silence a newer warning on her late return',()=>{
  const {s,a,b,peach,move,visit}=scouts()
  move(a,peach)
  move(a,{x:0,y:0})
  move(s.ants.find(a=>a.rival),peach)
  visit(b,peach)
  const report=s.recruit.reports[0]
  assert.equal(report.worker,2)
  assert.ok(report.redAt)
  move(a,s.home)
  assert.equal(s.recruit.reports[0],report)
})

test('switching trail strategies cannot erase a warning or invent corroboration',()=>{
  const {s,a,b,peach,plum,move,visit,heard}=scouts()
  visit(a,peach)
  visit(b,peach)
  recruitOrder(s,'old')
  recruitOrder(s,'gate')
  assert.equal(heard(peach).amount,3)
  move(s.ants.find(a=>a.rival),peach)
  visit(a,peach)
  visit(b,plum)
  assert.equal(heard(peach).amount,0)
  recruitOrder(s,'discovery')
  recruitOrder(s,'gate')
  assert.equal(heard(peach).amount,0)
  assert.match(recruitHTML(s),/#1 saw Red/)
  recruitOrder(s,'old')
  visit(b,plum)
  recruitOrder(s,'gate')
  assert.deepEqual(s.recruit.reports[plum.id],{amount:3,time:s.time-1})
  assert.equal(heard(plum).amount,1)
})

let opening
const lean=()=>structuredClone(opening??=returning())

test('a reassigned scout delivers her observation only on reaching the gate',()=>{
  const w=lean(),s=site(w).sim
  scoutShift(w,10)
  const second=s.ants.find(a=>!a.rival&&a.number===2)
  assert.match(second.reason,/Returning to recruit · Plum 18/)
  assert.equal(s.recruit.memory[second.id][17].send,true)
  command(s,{type:'role',id:second.id,role:'nurse'})
  assert.equal(s.recruit.reports[17],undefined)
  run(w,5)
  assert.equal(s.recruit.reports[17].worker,2)
  assert.equal(s.recruit.memory[second.id][17].send,undefined)
  run(w,10)
  assert.equal(second.role,'nurse')
  assert.equal(second.task,'feed')
})

test('interrupting a repeated route keeps the warning and cargo, then starts nursery duty',()=>{
  const w=lean(),s=site(w).sim
  scoutShift(w)
  const third=s.ants.find(a=>!a.rival&&a.number===3)
  const prior=third.career.delivered
  command(s,{type:'switch',id:third.id})
  command(s,{type:'repeat',id:17})
  assert.equal(third.haul.source,17)
  run(w,1)
  command(s,{type:'role',id:third.id,role:'nurse'})
  assert.equal(third.haul,undefined)
  assert.equal(third.load,'sugar')
  assert.equal(s.recruit.reports[17].redAt,undefined)
  run(w,5)
  assert.equal(s.recruit.reports[17].redAt,s.recruit.memory[third.id][17].redAt)
  assert.equal(third.load,'sugar')
  run(w,20)
  assert.equal(third.career.delivered,prior+1)
  assert.equal(third.role,'nurse')
  assert.ok(third.inside&&!third.haul&&!third.load)
})

test('a short haul shift can accept a disputed run without clearing the warning',()=>{
  const w=lean(),s=site(w).sim
  scoutShift(w)
  run(w,6)
  const fourth=s.ants.find(a=>!a.rival&&a.number===4)
  const fifth=s.ants.find(a=>!a.rival&&a.number===5)
  command(s,{type:'switch',id:fourth.id})
  const {a,fruit}=openingChoice(s)
  assert.equal(a.number,1)
  assert.equal(fruit.id,17)
  assert.match(openingHTML(s),/Plum #18.*#3 saw Red here.*Choose Haul to risk the trip/)
  assert.equal(recruitSense(s,a).get(17).amount,0)
  openingOrder(s,'carrier-'+a.id+'-'+fruit.id,command)
  assert.equal(recruitSense(s,a).get(17).amount,1)
  assert.equal(recruitSense(s,fifth).get(17).amount,0)
  run(w,2)
  assert.equal(s.ants.find(a=>!a.rival&&a.number===2).role,'scout')
  assert.equal(fourth.auto,false)
  assert.equal(a.source,17)
  assert.match(a.outbound?.reason||a.reason,/Your haul shift · Plum #18/)
  assert.match(recruitHTML(s),/#3 saw Red/)
  openingOrder(s,'end',command)
  assert.equal(a.role,'general')
  assert.equal(a.source,17)
})

test('a second return draws a third worker to the plum and she brings back a warning in Lean',()=>{
  const w=lean(),late=structuredClone(w)
  const first=site(late).sim
  const carrier=first.ants.find(a=>a.id===first.player)
  assert.equal(carrier.load,'sugar')
  assert.match(explain(first,carrier),/Plum #9.*within 21s to confirm #2/)
  command(first,{type:'cancel'})
  assert.match(explain(first,carrier),/confirm #2/)
  run(w,2)
  assert.match(recruitHTML(site(w).sim),/#2 and #1 agree on fruit #9/)
  const {realm:copy,s:restored}=load(snapshot(w))
  site(copy).sim=restored
  for(const fork of [w,copy]){
    run(fork,6)
    const s=site(fork).sim
    const third=s.ants.find(a=>!a.rival&&a.number===3)
    assert.equal(third.source,8)
    assert.match(third.outbound.reason,/#2 and #1 agree · Plum #9/)
    assert.match(explain(s,third),/Up to three recruits/)
    assert.ok(s.ants.some(a=>!a.rival&&a.number===4&&a.source===8&&a.task==='forage'))
  }
  run(late,8)
  assert.equal(first.recruit.reports[8].peer,undefined)
  assert.notEqual(first.ants.find(a=>!a.rival&&a.number===3).source,8)

  // Keep the uninterrupted branch running. A Scout finds a second plum.
  // Worker 03 samples Red there at 571s, but the gate learns at 579s.
  const s=site(w).sim
  const local=n=>s.ants.find(a=>!a.rival&&a.number===n)
  scoutShift(w)
  const seen=s.recruit.memory[local(3).id][17].redAt
  assert.ok(seen>570&&seen<572)
  assert.equal(s.recruit.reports[17].redAt,undefined)
  assert.doesNotMatch(recruitHTML(s),/saw Red at fruit/)
  assert.match(explain(s,local(3)),/She saw Red at Plum #18.*within 57s/)
  assert.doesNotMatch(explain(s,local(1)),/saw Red/)
  const {realm:delayed,s:held}=load(snapshot(w))
  site(delayed).sim=held
  pauseCarrier(held)
  run(delayed,6)
  run(w,6)
  assert.equal(s.sugar,held.sugar)
  assert.equal(s.stats.delivered,held.stats.delivered)
  const sister=held.ants.find(a=>!a.rival&&a.number===1)
  assert.match(explain(held,held.ants.find(a=>a.id===held.player)),/within 51s to warn/)
  assert.doesNotMatch(explain(s,local(3)),/to warn her sisters/)
  assert.equal(recruitSense(held,sister).get(17).amount,1)
  assert.equal(recruitSense(s,local(1)).get(17).amount,0)
  assert.equal(s.recruit.reports[17].redAt,seen)
  assert.match(recruitHTML(s),/#3 saw Red at fruit #18.*try another trail/)
  run(w,8)
  assert.equal(local(1).source,8)
  assert.match(local(1).outbound.reason,/#3 saw Red at fruit #18 · Plum #9/)
  assert.match(explain(s,local(1)),/another reported patch/)
  run(delayed,6)
  command(held,{type:'auto'})
  run(delayed,2)
  assert.equal(held.recruit.reports[17].redAt,undefined)
  assert.equal(sister.source,17)
  assert.match(sister.outbound.reason,/Recruited by #2/)
  run(delayed,12)
  assert.equal(held.recruit.reports[17].redAt,seen)
  assert.equal(sister.source,17)
})
