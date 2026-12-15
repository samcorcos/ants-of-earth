import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fruitNeeded,pantryTime,forecast} from '../src/economy.js'
import {heat} from '../src/terrain.js'

test('the pantry estimate accounts for partially consumed sugar',()=>{
  assert.equal(pantryTime({sugar:3,energy:65},8),20)
  assert.equal(pantryTime({sugar:0,energy:50},8),0)
})

test('the heat forecast preserves three sugar and includes the next cool-down',()=>{
  const s={sugar:3,energy:0,time:640}
  assert.ok(heat(s.time)>.4)
  assert.equal(fruitNeeded(s,8),1)
  assert.match(forecast(s,8),/1 more fruit load by/)
  s.energy=40
  assert.equal(fruitNeeded(s,8),1)
  assert.equal(fruitNeeded(s,12),2)
  s.sugar+=4
  assert.equal(fruitNeeded(s,12),0)
  s.time+=30
  assert.ok(heat(s.time)<.4)
  assert.ok(fruitNeeded(s,8)>40)
})
