import test from 'node:test'
import assert from 'node:assert/strict'
import {worker} from '../src/sim.js'
import {load,dump} from '../src/save.js'
import {inboundLift,pendingHelper} from '../src/lift-call.js'
import {waitForHelp} from '../src/staffing.js'
import {beetleRun,original,compare} from './lift-call-run.js'

test('Worker 01 turns around only after her real sugar deposit, across a reload',()=>{
  const start=beetleRun()
  const {s,caller:a,helper:b,order,tick}=start
  assert.equal(waitForHelp(s,a)[0],'Call after delivery')
  order('help')
  assert.equal(pendingHelper(s,a),b)
  assert.match(waitForHelp(s,a)[1],/C cancels.*T to resume Auto/)
  tick(120)
  const resumed=beetleRun(start.save())
  assert.deepEqual(resumed.s.liftCall,s.liftCall)
  for(const game of [start,resumed]){
    const {s,caller:a,helper:b,order,tick}=game
    order('auto')
    tick(141)
    assert.equal(b.task,'deposit')
    assert.equal(b.load,'sugar')
    assert.equal(s.sugar,13)
    assert.equal(a.task,'waiting')
    assert.equal(s.stats.delivered,9)
    tick()
    assert.equal(s.sugar,15)
    assert.equal(s.stats.delivered,10)
    assert.equal(b.load,null)
    assert.equal(b.task,'tunnel')
    assert.equal(inboundLift(s,a),b)
    assert.equal(s.liftCall,undefined)
    assert.equal(s.foods[2].amount,10)
    tick(177)
    assert.equal(a.load,'protein')
    assert.equal(b.load,'protein')
    assert.equal(a.pairedAt,b.pairedAt)
    assert.equal(s.foods[2].amount,8)
    tick(600)
    assert.ok(s.stats.delivered>=12)
    assert.equal(a.auto,true)
    assert.equal(b.auto,true)
  }
  assert.deepEqual(JSON.parse(resumed.save()),JSON.parse(start.save()))
})

test('calling early saves a retry but takes a carrier away from fruit',()=>{
  const q=compare('queueAuto').result,again=compare('retry').result,free=compare('auto').result
  assert.equal(q.unload,again.unload)
  assert.equal(q.depart,q.unload)
  assert.ok(again.pair-q.pair>4)
  assert.ok(q.idle<.1&&again.idle>10)
  assert.ok(free.sugar>q.sugar&&free.protein<q.protein)
  assert.equal(free.pair,null)
})

test('a second call releases a pending carrier with the original cargo and Focus intact',()=>{
  const {s,helper,order,tick}=beetleRun()
  order('help')
  tick(230)
  const before=structuredClone(helper)
  order('help')
  assert.equal(s.liftCall,undefined)
  assert.deepEqual(helper,before)
  assert.equal(s.focus,17)
  tick(150)
  assert.equal(helper.source,17)
  assert.equal(s.foods[2].amount,10)
})

test('leaving, losing the load and reassigning either worker all supersede the call',()=>{
  for(const stop of [
    ({order})=>order('cancel'),
    ({order})=>order('move',{x:1100,y:1200}),
    ({order,helper:b})=>order('switch',{id:b.id}),
    ({order,helper:b})=>order('role',{id:b.id,role:'nurse'}),
    ({helper:b})=>{b.load=null},
    ({s})=>{s.foods[2].amount=0},
    ({s,helper:b})=>{s.ants=s.ants.filter(a=>a!==b)},
    ({s})=>{s.liftCall.until=s.time}
  ]){
    const game=beetleRun()
    game.order('help')
    stop(game)
    game.tick()
    assert.equal(game.s.liftCall,undefined,String(stop))
  }
})

test('a call cannot redirect a personal job, shift, specialist, relay or injured worker',()=>{
  for(const deny of [
    ({helper:b})=>{b.haul={source:17,loads:0}},
    ({helper:b})=>{b.afterDrop={type:'feed'}},
    ({helper:b})=>{b.nextJob='dig'},
    ({helper:b})=>{b.visiting='creek'},
    ({helper:b})=>{b.errand='marker'},
    ({helper:b})=>{b.health=.65},
    ({helper:b})=>{b.role='guard'},
    ({s,helper:b})=>{s.satellite={inner:b.id}},
    ({s,helper:b})=>{s.opening={active:true,id:b.id}},
    ({s,helper:b})=>{s.group={members:[{id:b.id}]}}
  ]){
    const game=beetleRun()
    deny(game)
    const before=structuredClone(game.helper)
    game.order('help')
    assert.equal(game.s.liftCall,undefined,String(deny))
    assert.deepEqual(game.helper,before)
  }
})

test('a free third sister gets the first call, no second sister leaves for the same lift',()=>{
  const {s,caller,helper,order}=beetleRun()
  const fresh=worker(s)
  order('help')
  assert.equal(inboundLift(s,caller),fresh)
  assert.equal(s.liftCall,undefined)
  const before=structuredClone(helper)
  order('help')
  assert.equal(s.message,'A sister is already coming')
  assert.deepEqual(helper,before)
  assert.equal(s.liftCall,undefined)
})

test('an older failed call grants no permission and invalid future calls cannot load',()=>{
  const old=JSON.parse(original)
  const call={source:2,caller:3,helper:0,until:old.s.time+60}
  old.s.liftCall=call
  assert.equal(load(JSON.stringify(old)).s.liftCall,undefined)
  for(const invalid of [{source:17},{caller:0},{caller:5000},{until:old.s.time+61},{helper:-1}]){
    const d=load(original)
    d.s.liftCall={...call,...invalid}
    assert.throws(()=>load(dump(d)),/Incomplete colony save/)
  }
})
