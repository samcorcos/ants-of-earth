import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {dump,load} from '../src/save.js'
import {chooseTrip,handoffGoal} from '../src/first-trip.js'
import {fruitJob} from '../src/fruit-job.js'
import {dist} from '../src/terrain.js'
import {tickWorld} from './first-scout-run.js'

function reach(s,w,when,limit=85){
  while(!when()&&s.time<limit)tickWorld(s,w)
  assert.ok(when(),s.time+' '+s.message)
}

function firstLoad(){
  const s=createGame(42),w=campaign(s,'trail'),a=s.ants[0],f=s.foods[0]
  reach(s,w,()=>s.tick===150)
  command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
  reach(s,w,()=>s.tick===480)
  assert.equal(a.load,'sugar')
  assert.equal(a.inside,false)
  assert.ok(dist(a,s.foods[1])<530)
  return {s,w,a}
}
function restore(s,w){
  delete site(w).sim
  const saved=load(dump({s,realm:w}))
  site(saved.realm).sim=saved.s
  return {s:saved.s,w:saved.realm,a:saved.s.ants[0]}
}

test('a first chamber keeps the carried sugar, ends Repeat and leaves a lesson at the work site',()=>{
  let {s,w,a}=firstLoad()
  const [title,body,key]=fruitJob(s,a,false)
  assert.match(title,/2 sugar.*1/)
  assert.match(body,/Right-click.*3 spaces.*5s plus travel.*ends 01’s Repeat.*Teach 02.*E to surface/)
  assert.ok(body.length<=140)
  assert.equal(key,'dig')
  const {sugar,capacity}=s
  command(s,{type:key,queue:true})
  assert.equal(a.haul,undefined)
  assert.equal(a.afterDrop.type,'dig')
  ;({s,w,a}=restore(s,w))
  assert.match(fruitJob(s,a,true)[0],/queued/)
  reach(s,w,()=>s.stats.delivered)
  assert.equal(s.sugar,sugar+2)
  assert.equal(s.rooms,0)
  assert.equal(fruitJob(s,a,true),undefined)
  reach(s,w,()=>s.rooms===1)
  assert.equal(s.sugar,sugar+1)
  assert.equal(s.capacity,capacity+3)
  assert.equal(a.task,'idle')
  ;({s,w,a}=restore(s,w))
  const teach=fruitJob(s,a,true)
  assert.equal(teach[2],'teachFirst:0')
  const peach=s.foods[0],left=peach.amount
  peach.amount=1
  assert.equal(fruitJob(s,a,true),undefined)
  peach.amount=left
  assert.match(teach[1],/Press E to surface/)
  chooseTrip(s,0,true)
  assert.equal(s.firstTrip.repeat,true)
  assert.equal(fruitJob(s,a,true),undefined)
  command(s,{type:'exit'})
  reach(s,w,()=>!a.inside)
  assert.equal(s.firstTrip.source,0)
})

test('a savory scent queued instead of digging takes precedence on the same sugar return',()=>{
  const {s,w,a}=firstLoad(),f=s.foods[1]
  command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true,queue:true})
  assert.equal(fruitJob(s,a,false),undefined)
  reach(s,w,()=>a.load==='protein')
  command(s,{type:'feed',queue:true,resume:true})
  assert.equal(fruitJob(s,a,false),undefined)
  reach(s,w,()=>s.stats.fed)
  assert.equal(s.rooms,0)
  assert.equal(a.haul.source,1)
})

test('ignoring Dig keeps the repeat, the first unloading cue and the usual handoff',()=>{
  const {s,w,a}=firstLoad()
  for(const other of [{sugar:1},{rooms:1},{issued:2},{searchNest:{}},{mode:'park'},
      {border:{food:a.source}},{habitat:'garden'}])
    assert.equal(fruitJob({...s,...other},a,false),undefined)
  for(const other of [{haul:undefined},{auto:false},{task:'flee'},{nextJob:'feed'},{errand:'marker'}])
    assert.equal(fruitJob(s,{...a,...other},false),undefined)
  reach(s,w,()=>a.task==='deposit')
  assert.equal(fruitJob(s,a,true)[2],'dig')
  assert.doesNotMatch(fruitJob(s,a,true)[1],/Right-click/)
  reach(s,w,()=>s.stats.delivered)
  assert.match(handoffGoal(s,a,true)[0],/Give her the peach run/)
  reach(s,w,()=>a.load==='sugar')
  assert.equal(fruitJob(s,a,false),undefined)
  reach(s,w,()=>a.haul?.loads===2)
  assert.equal(s.rooms,0)
})
