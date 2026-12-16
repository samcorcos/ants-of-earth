import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker} from '../src/sim.js'
import {lateObjective} from '../src/history.js'
import {coolY,exposed} from '../src/terrain.js'

test('the first eastward scouting hint uses the shaded crossing when the slab heats up',()=>{
  const s=createGame()
  s.habitat='home'
  worker(s)
  s.capacity=8
  s.heat=.399
  assert.match(lateObjective(s)[1],/across the slab/)
  s.heat=.4
  assert.match(lateObjective(s)[1],/east through the shaded crack/)
  assert.equal(exposed(2000,coolY(2000)),false)
  assert.equal(exposed(2000,coolY(2000)+100),true)
  s.contact=true
  assert.doesNotMatch(lateObjective(s)[1],/shaded crack/)
})
