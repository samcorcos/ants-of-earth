import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {command,step} from '../src/sim.js'
import {advance,site} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {load,dump} from '../src/save.js'
import {chooseTrip,handoffGoal} from '../src/first-trip.js'
import {queuedPatch,patchLabel} from '../src/haul.js'

const old=gunzipSync(readFileSync(new URL('fixtures/saves/redirect-v6.json.gz',import.meta.url))).toString()
function open(raw=old) {
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return {s,w,a:s.ants[0]}
}
function save({s,w}){
  delete site(w).sim
  return dump({s,realm:w})
}
function until({s,w},done,limit=120){
  const last=w.tick+limit*30
  while(!done()&&w.tick<last){
    step(s)
    advance(w,1/30)
    recordHistory(s)
  }
  assert.ok(done(),'missed by '+s.time)
}
function next({s},id=1,repeat=true){
  const {x,y}=s.foods[id]
  command(s,{type:'move',x,y,scentId:id,repeat,queue:true})
}
test('leave a working peach trail and turn to a second scent while carrying a load',()=>{
  const game=open(),{s,a}=game
  assert.equal(s.foods[1].seen,false)
  assert.equal(s.stats.fed,0)
  assert.equal(handoffGoal(s,a,false)[2],'teachFirst:0')
  assert.match(chooseTrip(s,0,true),/take the peach run/)
  assert.match(handoffGoal(s,a,false)[1],/savory scent/)
  const original=structuredClone(a.path)
  next(game)
  assert.deepEqual(a.path,original)
  assert.equal(a.load,'sugar')
  assert.equal(a.haul,undefined)
  assert.equal(a.auto,false)
  assert.equal(patchLabel(s,queuedPatch(a)),'savory scent')
  assert.equal(s.foods[1].seen,false)
  const reload=open(save(game))
  const b=reload.a
  until(reload,()=>b.career.delivered===2)
  assert.equal(b.load,null)
  assert.equal(b.haul?.source,1)
  assert.equal(b.haul.loads,0)
  assert.ok(!b.afterDrop)
  until(reload,()=>b.career.delivered===5)
  assert.equal(reload.s.protein,3)
  assert.equal(reload.s.foods[1].amount,0)
  assert.ok(!reload.s.over)
  until(reload,()=>reload.s.issued===2)
  const sister=reload.s.ants.find(c=>!c.rival&&c.number===2)
  assert.equal(sister.haul?.source,0)
  assert.equal(sister.haul.loads,0)
})
test('replace the next patch during unloading, preserve the current deposit, and honor Once',()=>{
  const game=open(),{s,a}=game
  until(game,()=>a.task==='deposit'&&a.progress>0)
  const progress=a.progress
  next(game,2)
  next(game,1,false)
  assert.equal(a.progress,progress)
  assert.equal(a.task,'deposit')
  assert.equal(queuedPatch(a).repeat,false)
  until(game,()=>a.career.delivered===3)
  assert.equal(s.foods[1].amount,2)
  assert.equal(s.protein,1)
  assert.ok(!a.haul&&!a.afterDrop)
  until(game,()=>s.time>=90)
  assert.equal(a.career.delivered,3)
})
test('a queued dig or meal, a known alarm, a canceled order and invalid storage stay distinct',()=>{
  const game=open(),{s,a}=game
  command(s,{type:'dig',queue:true})
  next(game)
  assert.equal(a.haul.digOnce,true)
  assert.ok(!a.afterDrop)
  until(game,()=>s.rooms>0)
  assert.equal(a.career.delivered,2)
  const controls=open()
  next(controls)
  command(controls.s,{type:'cancel'})
  assert.ok(!controls.a.afterDrop)
  const alarm=open()
  alarm.s.foods[1].seen=true
  alarm.s.foods[1].alarm=200
  next(alarm)
  assert.ok(!alarm.a.afterDrop)
  assert.equal(alarm.a.haul.source,0)
  const meal=open()
  next(meal)
  until(meal,()=>meal.a.load==='protein')
  command(meal.s,{type:'feed',queue:true,resume:true})
  next(meal,0)
  assert.equal(meal.a.haul.feedOnce,true)
  until(meal,()=>meal.a.career.fed===1)
  for(const fields of [{scentId:1019},{scentId:-1,x:undefined,y:undefined},{scentId:1019,x:undefined,y:undefined},{x:0},{repeat:1}]){
    const bad=open()
    next(bad)
    Object.assign(bad.a.afterDrop,fields)
    assert.throws(()=>load(save(bad)),/Incomplete colony save/)
  }
})
test('a filled nursery no longer hides a teachable peach run',()=>{
  const game=open(),{s,a}=game
  until(game,()=>s.time>=115)
  assert.equal(s.brood.length+1,s.capacity)
  assert.match(handoffGoal(s,a,false)[0],/Give her the peach run/)
  assert.ok(s.foods[0].amount>1)
  until(game,()=>s.foods[0].amount===1)
  assert.equal(handoffGoal(s,a,false),undefined)
})
