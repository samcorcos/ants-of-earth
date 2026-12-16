import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {chooseTrip} from '../src/first-trip.js'
import {mealScent as cue} from '../src/meal-scent.js'
import {choice,forkSpace,forkMenu} from '../src/first-fork.js'
import {dist} from '../src/terrain.js'
import {load,dump} from '../src/save.js'

function until(s,done){
  for(let i=0;i<1800&&!done();i++)step(s)
  assert.ok(done(),s.time+' '+s.message)
}
function start(){
  cue.clear()
  const s=createGame(42)
  campaign(s)
  const a=s.ants[0], [fruit,food]=s.foods
  command(s,{type:'move',x:fruit.x,y:fruit.y,scentId:0,repeat:true})
  until(s,()=>s.stats.delivered===1)
  chooseTrip(s,0,true)
  assert.equal(s.firstTrip.repeat,true)
  until(s,()=>!a.inside&&a.task==='forage')
  assert.ok(dist(a,food)<530)
  return {s,a,food,fruit}
}
function take(s,a){
  cue.take(s,a,true,1,(type,opts)=>command(s,{type,...opts}),assert.fail)
}
test('the second outbound trip can trade its two sugar for the observed savory trace',()=>{
  const {s,a,food}=start()
  assert.equal(cue.goal(s,a,true),undefined)
  cue.observe(s,a,s.foods[2]) // A different bearing
  assert.equal(cue.goal(s,a,true),undefined)
  cue.observe(s,a,food)
  until(s,()=>dist(a,food)>630)
  const goal=cue.goal(s,a,true)
  assert.match(goal[1],/^Pick a savory scent.*northwest.*\+2 sugar/)
  assert.ok(goal[1].length<=140)
  assert.equal(goal[2],'mealScent:1')
  assert.equal(food.seen,false)
  take(s,a)
  assert.equal(a.scentId,1)
  assert.equal(s.firstTrip.source,0)
  until(s,()=>a.load==='protein')
  assert.equal(s.stats.delivered,1)
})
test('queue on the way back, preserving carried sugar, the lesson and the nursery stop on the next load',()=>{
  const {s,a,food}=start()
  cue.observe(s,a,food)
  until(s,()=>a.load==='sugar')
  assert.ok(dist(a,food)>530)
  const goal=cue.goal(s,a,true)
  assert.match(goal[1],/After storing this sugar/)
  assert.ok(goal[1].length<=140)
  assert.doesNotMatch(goal.join(' '),/Moth|left|heavy|3 protein/)
  const route=structuredClone(a.path)
  take(s,a)
  assert.deepEqual(a.path,route)
  assert.equal(a.afterDrop.scentId,1)
  assert.equal(food.seen,false)
  const realm=campaign(s)
  delete site(realm).sim
  const saved=load(dump({s,realm})).s,b=saved.ants[0]
  assert.equal(saved.firstTrip.source,0)
  assert.equal(b.afterDrop.scentId,1)
  until(saved,()=>b.load==='protein')
  assert.equal(saved.stats.delivered,2)
  command(saved,{type:'feed',queue:true,resume:true})
  assert.equal(b.haul.feedOnce,true)
  until(saved,()=>saved.stats.fed===1)
  assert.equal(b.haul.source,1)
})
test('no recall of missing observations, a different worker, a new game, old scent or a new fall',()=>{
  const base=start()
  for(const expire of [
    (s,a)=>cue.check(s,a,false),
    (s,a)=>cue.check(s,{...a},true),
    s=>cue.check(structuredClone(s),s.ants[0],true),
    (s,a)=>{s.time+=30},
    (s,a,f)=>{f.seen=true},
    (s,a,f)=>{f.fell=s.time},
    (s,a,f)=>{s.foods[1]={...f}},
    (s,a,f)=>{s.foods[0].fell=s.time},
    (s,a)=>{a.haul={...a.haul}},
    (s,a)=>{s.firstTrip.source=2},
    (s,a)=>{a.haul.feedOnce=true},
    (s,a)=>{a.afterDrop={type:'dig'}},
    (s,a)=>{a.nextJob='feed'}
  ]){
    const {s,a,food}=structuredClone(base)
    cue.observe(s,a,food)
    assert.ok(cue.goal(s,a,true))
    expire(s,a,food)
    assert.equal(cue.goal(s,a,true),undefined,String(expire))
    cue.take(s,a,true,1,assert.fail,()=>{})
  }
})
test('the reminder never reads the identity, amount or weight hidden by the badge',()=>{
  const {s,a,food}=start()
  for(const key of ['name','amount','heavy'])Object.defineProperty(food,key,{get(){assert.fail(key)}})
  cue.observe(s,a,food)
  assert.equal(cue.goal(s,a,true)[2],'mealScent:1')
  cue.take(s,a,true,2,assert.fail,()=>{})
  take(s,a)
  assert.equal(a.scentId,1)
})

function twoLoads(){
  cue.clear()
  const s=createGame(42),a=s.ants[0],[fruit,food]=s.foods
  campaign(s)
  command(s,{type:'move',x:fruit.x,y:fruit.y,scentId:0,repeat:true})
  until(s,()=>s.stats.delivered===1&&!a.inside&&a.task==='forage')
  cue.observe(s,a,food)
  assert.equal(cue.goal(s,a,true,true),undefined)
  until(s,()=>s.stats.delivered===2&&!a.inside&&a.task==='forage')
  assert.ok(dist(a,food)<530)
  cue.observe(s,a,food)
  return {s,a,food,fruit}
}
const turn=(s,a)=>cue.teachTurn(s,a,true,'teachTurn:0:1',(type,opts)=>command(s,{type,...opts}),assert.fail)

test('two paid trips can become a lesson and a turn without naming the unseen food',()=>{
  const {s,a,food}=twoLoads()
  const [title,hint,key]=cue.goal(s,a,true,true)
  assert.equal(key,'teachTurn:0:1')
  assert.match(hint,/Teach 02 the peach run.*Skip the next \+2 sugar/)
  assert.doesNotMatch(title+hint,/Moth|left|heavy|3 protein/)
  assert.equal(food.seen,false)
  turn(s,a)
  assert.equal(a.scentId,1)
  assert.equal(s.firstTrip.source,0)
  assert.equal(s.firstTrip.repeat,true)
  cue.teachTurn(s,a,true,key,assert.fail,()=>{})
  until(s,()=>a.load==='protein')
  assert.equal(s.stats.delivered,2)
})
test('a loaded turn saves both jobs and pays the third receipt before the scent trip',()=>{
  const {s,a,food}=twoLoads()
  until(s,()=>a.load==='sugar')
  assert.match(cue.goal(s,a,true,true)[1],/Store this load/)
  const path=structuredClone(a.path)
  turn(s,a)
  assert.deepEqual(a.path,path)
  assert.equal(a.afterDrop.scentId,1)
  assert.equal(food.seen,false)
  const realm=campaign(s)
  delete site(realm).sim
  const saved=load(dump({s,realm})).s,b=saved.ants[0]
  until(saved,()=>b.load==='protein')
  assert.equal(saved.stats.delivered,3)
  assert.equal(saved.firstTrip.source,0)
  assert.equal(saved.firstTrip.repeat,true)
})
test('an outdated combined action cannot write half a lesson or overwrite a different order',()=>{
  const base=twoLoads()
  for(const expire of [
    s=>{s.time+=30},s=>{s.foods[0].amount=1},s=>{s.foods[0].alarm=s.time+1},
    s=>{chooseTrip(s,0,false)},(s,a)=>{a.auto=false},(s,a)=>{a.haul.digOnce=true},
    (s,a)=>{a.afterDrop={type:'dig'}},(s,a)=>{a.nextJob='feed'},s=>{s.foods[1].seen=true},
    ()=>cue.clear()
  ]){
    const {s,a,food}=structuredClone(base)
    cue.observe(s,a,food)
    assert.ok(cue.goal(s,a,true,true))
    cue.teachTurn(s,a,true,'teachTurn:0:2',assert.fail,()=>{})
    assert.equal(s.firstTrip,undefined)
    expire(s,a)
    const before=structuredClone(s.firstTrip)
    cue.teachTurn(s,a,true,'teachTurn:0:1',()=>assert.fail(String(expire)),()=>{})
    assert.deepEqual(s.firstTrip,before,String(expire))
  }
})

test('the on-ground choice uses the proven curve and only a bearing for the new job',()=>{
  const {s,a,food,fruit}=twoLoads()
  const key='teachTurn:0:1'
  for(const k of ['name','amount','heavy'])Object.defineProperty(food,k,{get(){assert.fail(k)}})
  const f=choice(s,a,true,key)
  assert.deepEqual(f.points,[s.home,...fruit.line])
  assert.equal(f.stay,'teachStay:0:1')
  const menu=forkMenu(f,(act,label)=>act+' '+label)
  assert.match(menu,/Teach 02 and keep hauling/)
  assert.doesNotMatch(menu,/Moth|Beetle|heavy/)
  chooseTrip(s,0,true)
  assert.equal(choice(s,a,true,key),undefined)
  const taught=choice(s,a,true,'mealScent:1')
  assert.equal(taught.stay,null)
  assert.doesNotMatch(forkMenu(taught,act=>act),/teachStay/)
  assert.equal(choice(s,a,false,'mealScent:1'),undefined)
  assert.equal(choice(s,a,true,'mealScent:1'),undefined)
})

test('the layout never puts the fork over the worker, other buttons or header',()=>{
  const at=(x,y)=>forkSpace(x,y,120,[{x:332,y:410,width:146}],{x:683,y:384},1366,768,1.35)
  assert.equal(at(683,384),false)
  assert.equal(at(777,401),false)
  assert.equal(at(440,430),false)
  assert.equal(at(589,97),false)
  assert.equal(at(1280,748),false)
  assert.equal(at(844,412),true)
})
