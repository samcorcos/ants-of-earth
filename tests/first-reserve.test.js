import test from 'node:test'
import assert from 'node:assert/strict'
import {site} from '../src/campaign.js'
import {lastLoadGoal} from '../src/first-reserve.js'
import {handoffMessage} from '../src/handoff.js'
import {finishRace,mealRace,outcome,penultimate,teachPeach} from './first-reserve-run.js'

test('feed before digging or after, with the same earned Peach handoff',()=>{
  const w=teachPeach(),meal=outcome(w,'now'),room=outcome(w,'dig')
  assert.ok(meal.fed<room.fed&&meal.dug>room.dug)
  assert.equal(meal.births[0],room.births[0])
  assert.equal(meal.source,0)
  assert.equal(room.source,0)
  assert.equal(meal.workers,3)
  assert.equal(room.workers,2)
})

test('switching to another scent on the penultimate load leaves one for 02',()=>{
  const w=penultimate(teachPeach()),s=site(w).sim,a=s.ants[0],f=s.foods[0]
  assert.equal(a.load,'sugar')
  assert.equal(f.amount,1)
  assert.equal(s.foods[1].seen,false)
  const before=JSON.stringify(s)
  const [title,tip]=lastLoadGoal(s,a,true,false)
  assert.match(title,/one load left/)
  assert.match(tip,/Tab.*Q.*savory scent.*Shift-click/)
  assert.doesNotMatch(tip,/moth/i)
  assert.ok(tip.length<=140)
  assert.equal(JSON.stringify(s),before)
  for(const change of [{load:null},{task:'flee'},{nextJob:'dig'},{afterDrop:{type:'feed'}},{haul:null}])
    assert.equal(lastLoadGoal(s,{...a,...change},false,true),undefined)
  for(const change of [{amount:0},{amount:2},{alarm:s.time+20}])
    assert.equal(lastLoadGoal({...s,foods:[{...f,...change}]},a,false,true),undefined)
  const save=outcome(w,'late'),stay=outcome(w,'stay')
  assert.equal(save.start,stay.start)
  assert.match(save.born,/one load left/)
  assert.deepEqual(save.holders,[2])
  assert.deepEqual(stay.holders,[1])
  assert.equal(save.source,0)
  assert.equal(stay.source,1)
  assert.match(save.receipt,/stored 2 sugar from the peach/)
  assert.doesNotMatch(save.receipt,/repeat/)
  assert.match(stay.receipt,/Peach #1 ran out.*1 protein from the moth/)
  assert.ok(save.first<stay.first)
})

test('her first work can still be a nursery meal after losing the last patch in flight',()=>{
  const w=mealRace(),now=finishRace(w,0),later=finishRace(w,1)
  assert.ok(now.empty<later.empty)
  assert.equal(now.fed,1)
  assert.equal(now.delivered,0)
  assert.match(now.message,/Peach #1 ran out.*fed a larva/)
  assert.equal(later.delivered,1)
  assert.equal(later.fed,0)
  assert.match(later.message,/stored 2 sugar from the peach/)
  assert.doesNotMatch(later.message,/repeat|ran out/)
})

test('the handoff card follows real work after an interruption or a change of source',()=>{
  // Isolated presentation controls, including a dropped load from the creek.
  const patch={id:0,seen:true,name:'Peach',kind:'sugar',amount:3}
  const s={time:207,ants:[],foods:[patch],firstTrip:{name:'Peach',source:0,repeat:true}}
  const a={id:3,number:2,auto:true,source:0,task:'forage',career:{born:180},haul:{source:0}}
  const text=changes=>handoffMessage(s,{...a,...changes},{})
  assert.match(text({task:'flee'}),/retreating/)
  assert.match(text({task:'home',job:'enter',reason:'Flood swept the load away'}),/Flood.*returning empty/)
  assert.match(text({task:'tunnel',job:'feed'}),/feeding/)
  const firstTrip={source:1,load:'protein',units:1,patch:'moth'}
  const switched={career:{born:180,delivered:1,firstTrip},haul:undefined}
  s.lastHaul={worker:1,source:0,loads:0,time:182,reason:'Patch empty'}
  assert.match(text(switched),/Changed trails.*moth/)
  s.lastHaul.worker=2
  s.lastHaul.reason='Alarm on the trail'
  assert.match(text(switched),/Alarm on the peach trail.*moth/)
  s.lastHaul.source=1
  assert.match(text(switched),/Changed trails.*moth/)
})
