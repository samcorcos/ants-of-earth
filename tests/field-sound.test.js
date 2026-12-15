import test from 'node:test'
import assert from 'node:assert/strict'
import {nearestBank,position,sceneMix} from '../src/field-sound.js'
import {river,coast} from '../src/locality.js'

test('a fixed water source crosses the stereo field when a trail camera turns',()=>{
  const ear={x:100,y:300},source={x:420,y:300}
  assert.ok(position(ear,source).pan>.8)
  assert.ok(position(ear,source,Math.PI).pan<-.8)
  assert.ok(Math.abs(position(ear,source,Math.PI/2).pan)<1e-5)
  assert.deepEqual(position(ear,ear),{level:1,pan:0})
  assert.deepEqual(nearestBank([[0,0],[30,0],[30,100]],{x:2,y:90}),{x:30,y:90})
})
test('water gets louder on approach and when it rises, with no sound in a dry yard',()=>{
  assert.deepEqual(sceneMix({},{x:0,y:0}),{})
  for(const [habitat,path] of [['creek',river],['coast',coast]]){
    const [x,y]=path[4],ear={x,y},s={habitat,ecology:{age:0}}
    const low=sceneMix(s,ear).water
    s.ecology.age=105
    const high=sceneMix(s,ear).water
    assert.ok(high.level>low.level*3)
    assert.ok(high.level>sceneMix(s,{x,y:50}).water.level)
    assert.equal(high.tide,habitat==='coast')
  }
})
test('kitchen footsteps play only during a visible approach, never giving away a later edge',()=>{
  const ear={x:1300,y:1120},kitchen={usual:'north',at:85}
  const s={habitat:'house',ecology:{age:74,kitchen}}
  assert.deepEqual(sceneMix(s,ear),{})
  kitchen.next='south'
  const early=sceneMix(s,ear,Math.PI/2).step
  s.ecology.age=84
  const close=sceneMix(s,ear,Math.PI/2).step
  assert.ok(close.level>early.level&&close.pan>0)
  kitchen.next='north'
  assert.ok(sceneMix(s,ear,Math.PI/2).step.pan<0)
  s.ecology.swept=true
  assert.deepEqual(sceneMix(s,ear),{})
})
