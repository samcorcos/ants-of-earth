import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame} from '../src/sim.js'
import {groundKey,recentGround} from '../src/yard-cache.js'

test('a round trip reuses two static yards and a third evicts the least recent',()=>{
  let baked=0
  const ground=recentGround(s=>({seed:s.seed,paint:++baked}))
  const a=createGame(42),b=createGame(81),c=createGame(19)
  const first=ground(a),second=ground(b)
  assert.notEqual(first,second)
  a.rival.seen=true
  a.heat=1
  a.foods[0].amount--
  a.ants[0].x+=13
  assert.equal(ground(structuredClone(a)),first)
  assert.equal(ground(b),second)
  assert.equal(ground(a),first)
  assert.equal(baked,2)
  ground(c)
  assert.equal(ground(a),first)
  assert.notEqual(ground(b),second)
  assert.equal(baked,4)
})

test('a relocated gate, an opened pass or a geographic overlay also changes the chart',()=>{
  const s=createGame(42)
  const key=groundKey(s)
  const moved={...s,home:{x:s.home.x+290,y:s.home.y}}
  assert.notEqual(groundKey(moved),key)
  assert.notEqual(groundKey({...moved,relocated:true}),groundKey(moved))
  assert.notEqual(groundKey({...s,obstacles:s.obstacles.slice(1)}),key)
  assert.notEqual(groundKey({...s,mode:'park'}),key)
  assert.notEqual(groundKey({...s,mode:'natoma'}),key)
  assert.equal(groundKey({...s,seed:12,groundSeed:s.seed}),key)
})
