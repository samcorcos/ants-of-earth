import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command} from '../src/sim.js'
import {site,campaign} from '../src/campaign.js'
import {chooseTrip,tripNotice} from '../src/first-trip.js'
import {mealLesson,teachMeals} from '../src/meal-lesson.js'
import {forgetSweet,observe,passGoal,passOrder} from '../src/moth-pass.js'
import {dump} from '../src/save.js'
import {run,restore} from './cultivar-run.js'

const details=w=>{
  const n=site(w),s=n.sim,a=s.ants[0]
  return {w,n,s,a,moth:s.foods[1],sweet:s.foods[0]}
}
const goal=({s,n,a},scents=true)=>passGoal(s,n,a,scents)
const act=({s,n,a},key)=>passOrder(s,n,a,true,key,(type,args)=>command(s,{type,...args}))
const remember=({s,a,sweet})=>observe(s,a,sweet)
function reload({w}){
  const realm=structuredClone(w),s=site(realm).sim
  delete site(realm).sim
  return details(restore(dump({s,realm,scents:true,muted:true})))
}
function start(dig=true,visible=true){
  forgetSweet()
  const d=details(campaign(createGame(42)))
  const {w,s,a,moth}=d
  run(w,3)
  command(s,{type:'move',x:moth.x,y:moth.y,scentId:1,repeat:true})
  run(w,9)
  assert.equal(a.load,'protein')
  command(s,{type:'feed',queue:true,resume:true})
  run(w,2)
  if(dig)command(s,{type:'dig',queue:true})
  run(w,4)
  if(visible)remember(d)
  run(w,12)
  assert.equal(a.task,'feed')
  assert.equal(goal(d),undefined)
  run(w,dig?13:5)
  assert.equal(a.haul.source,1)
  assert.equal(a.haul.loads,1)
  assert.equal(s.stats.fed,1)
  return d
}

test('the first Moth meal buys a real choice, including on the way out of the first dig',()=>{
  let d=start()
  const option=goal(d)
  assert.match(option[0],/Moth for 02/)
  assert.match(option[1],/2 loads left.*sweet scent.*may wait for protein/)
  assert.doesNotMatch(option[1],/Peach/)
  assert.equal(d.sweet.seen,false)
  assert.match(act(d,option[2]),/01 seeks sugar/)
  assert.equal(d.a.haul.source,0)
  assert.equal(d.moth.amount,2)
  assert.equal(d.s.protein,0)
  assert.deepEqual(d.s.firstTrip,{source:1,name:'Moth',repeat:true})
  const another=d.a.haul
  act(d,option[2])
  assert.equal(d.a.haul,another)
  d=reload(d)
  run(d.w,19)
  assert.ok(d.sweet.seen)
  const teach=mealLesson(d.s,d.n,d.a)
  assert.match(teachMeals(d.s,d.n,teach[2]),/will feed/)
  d=reload(d)
  run(d.w,58)
  assert.deepEqual([d.s.sugar,d.s.protein,d.s.stats.fed,d.moth.amount],[10,0,1,2])
  run(d.w,95)
  const b=d.s.ants.find(a=>a.number===2&&!a.rival)
  assert.equal(b.career.firstTrip.source,1)
  assert.equal(b.career.firstTrip.load,'protein')
  assert.equal(b.career.fed,1)
  assert.equal(d.s.stats.fed,2)
  assert.ok(d.s.brood.some(egg=>egg.nurses?.some(n=>n.number===2&&n.trip)))
})

test('teaching in Brood alone keeps 01 on Repeat, trades fruit for protein and may empty the lesson',()=>{
  const d=start()
  chooseTrip(d.s,1,true)
  assert.ok(goal(d))
  run(d.w,77)
  assert.deepEqual([d.s.sugar,d.s.protein,d.s.stats.fed,d.moth.amount],[2,2,1,0])
  assert.match(tripNotice(d.s),/empty/)
  run(d.w,51)
  assert.equal(d.s.stats.fed,2)
  run(d.w,44)
  const b=d.s.ants.find(a=>a.number===2&&!a.rival)
  assert.notEqual(b.career.firstTrip.source,1)
  assert.equal(b.career.fed,0)
})

test('a dig is optional and a previously taught stop survives the turn',()=>{
  const d=start(false)
  chooseTrip(d.s,1,true)
  teachMeals(d.s,d.n,'teachMeals:1:on')
  assert.equal(d.s.firstTrip.meals,true)
  const r=d.s.firstTrip
  act(d,goal(d)[2])
  assert.equal(d.a.haul.source,0)
  assert.equal(d.s.firstTrip,r)
  assert.equal(r.meals,true)
})

test('a scent must be visible and recent. Loading a game never recreates the sighting',()=>{
  const d=start(true,false)
  assert.equal(goal(d),undefined)
  run(d.w,7)
  remember(d)
  assert.ok(goal(d))
  assert.equal(goal(d,false),undefined)
  assert.equal(goal(reload(d)),undefined)
  forgetSweet()
  assert.equal(goal(d),undefined)
})

test('a changed order or meal, a new patch or stale click cannot divert the worker',()=>{
  for(const change of [
    d=>chooseTrip(d.s,1,false),
    d=>{d.a.haul={...d.a.haul}},
    d=>{d.s.brood.find(b=>b.nurses?.length).nurses[0].trip.end+=1},
    d=>{d.sweet.fell=d.s.time},
    d=>{d.sweet.seen=true},
    d=>{d.moth.amount=1},
    d=>{d.moth.alarm=d.s.time+2},
    d=>{d.a.nextJob='feed'},
    d=>{d.a.health=.7},
    d=>run(d.w,6),
    d=>run(d.w,14)
  ]){
    const d=start(),key=goal(d)[2]
    change(d)
    assert.equal(goal(d),undefined)
    const before=structuredClone(d.s)
    assert.match(act(d,key),/changed/)
    assert.deepEqual(d.s,before)
  }
})
