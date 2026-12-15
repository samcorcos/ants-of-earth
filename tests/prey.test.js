import assert from 'node:assert/strict'
import test from 'node:test'
import {preyFall} from '../src/windfall.js'
import {createGame} from '../src/sim.js'

function bare(){
  const s=createGame()
  for(const f of s.foods)f.amount=0
  s.time=3600
  return s
}
test('a ripe patch supports more prey than bare ground without giving free stores',()=>{
  const s=bare(),early=bare(),ripe=bare()
  early.time=3000
  Object.assign(ripe.foods[0],{x:ripe.foods[7].x+120,y:ripe.foods[7].y,amount:6})
  preyFall(early)
  preyFall(s)
  preyFall(ripe)
  const prey=g=>g.foods.filter(f=>f.kind==='protein').reduce((n,f)=>n+f.amount,0)
  assert.equal(prey(early),0)
  assert.equal(prey(s),1)
  assert.equal(prey(ripe),3)
  assert.equal(ripe.protein,0)
  preyFall(ripe)
  assert.equal(prey(ripe),3)
})
test('a laden return trip cannot be overwritten by a new source',()=>{
  const s=bare()
  const f=s.foods[1]
  s.ants[0].source=f.id
  s.ants[0].load=f.kind
  f.taught=true
  preyFall(s)
  assert.equal(f.amount,0)
  assert.ok(f.taught)
  assert.ok(s.foods.some(g=>g.amount))
})
