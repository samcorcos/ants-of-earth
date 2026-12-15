import test from 'node:test'
import assert from 'node:assert/strict'
import { command, createGame, step } from '../src/sim.js'
import { dist, exposed, point, route } from '../src/terrain.js'

function encounter(x = 1550, y = 1140, offset = 270) {
  const s = createGame()
  const [a, b] = s.ants
  s.ants = [a,b]
  Object.assign(a, { x, y })
  Object.assign(b, { x: x + offset, y, auto: false })
  for (let i = 0; i < 6; i++) step(s)
  assert.ok(b.visible)
  return { s, a, b }
}

test('following a returning carrier reveals her nest by walking there', () => {
  const { s,a,b } = encounter()
  Object.assign(b, { task: 'home', job: 'deposit', load: 'sugar', path: route(s, b, s.rival) })
  command(s, {type:'shadow', id:b.id})
  assert.equal(a.task, 'shadow')
  assert.equal(s.rival.seen, false)
  let closeFrames = 0
  for (let i = 0; i < 30 * 30 && a.task === 'shadow'; i++) {
    const from = point(a)
    step(s)
    assert.ok(dist(from, a) <= 94/30 + 1e-8)
    if (Math.abs(dist(a,b)-102) < 10) closeFrames++
    if (s.rival.seen) assert.ok(dist(a,s.rival) < 220)
  }
  assert.ok(closeFrames > 90)
  assert.equal(s.rival.seen, true)
  assert.ok(b.inside)
  assert.equal(a.task, 'idle')
  assert.equal(a.target, null)
  assert.equal(a.health, 1)
})

test('a worker detours around a stone and stops short of a stationary rival', () => {
  const { s,a,b } = encounter(1110,1120,360)
  command(s, {type:'shadow',id:b.id})
  for (let i=0; i<180; i++) {
    step(s)
    assert.ok(s.obstacles.every(o => dist(a,o)>o.r))
    assert.ok(dist(a,b) > 95)
  }
  assert.ok(dist(a,b) < 110)
  assert.ok(s.foods[0].seen)
  command(s, {type:'cancel'})
  assert.equal(a.task,'idle')
  const stop = point(a)
  for (let i=0; i<30; i++) step(s)
  assert.deepEqual(point(a),stop)
})

test('hidden rivals, distant contacts and nest entries cannot be tracked', () => {
  for (const change of [{visible:false}, {x:1960}, {inside:true}]) {
    const { s,a,b } = encounter()
    command(s, {type:'shadow',id:b.id})
    step(s)
    const last = point(a)
    Object.assign(b,change)
    step(s)
    assert.equal(a.task, 'idle')
    assert.equal(a.target, null)
    assert.deepEqual(point(a),last)
    command(s, {type:'shadow',id:b.id})
    assert.equal(a.task, 'idle')
  }
})

test('shadowing respects exposed pavement and an immediate retreat order', () => {
  const { s,a,b } = encounter(1910,900,260)
  assert.ok(exposed(a.x,a.y))
  s.time=480
  const from=point(a)
  command(s, {type:'shadow',id:b.id})
  for (let i=0; i<30; i++) step(s)
  assert.ok(dist(a,from)>25 && dist(a,from)<35)
  command(s, {type:'retreat'})
  assert.equal(a.task,'flee')
  for (let i=0; i<30; i++) step(s)
  assert.ok(dist(a,s.home)<dist(from,s.home))
})

test('a rival coming straight at the worker can pass without triggering a fight', () => {
  const { s,a,b } = encounter(1550,980,280)
  Object.assign(b, { task: 'move', auto: true, path: route(s, b, {x: 1350, y: 980}) })
  command(s, {type:'shadow',id:b.id})
  for (let i=0; i<180; i++) {
    step(s)
    assert.equal(a.task, 'shadow')
    assert.ok(dist(a,b) > 45)
  }
  assert.ok(b.x < a.x)
  assert.equal(a.health, 1)
})

test('a restored shadow order follows observations independent of unseen nest coordinates', () => {
  const { s,a,b } = encounter()
  command(s, {type:'shadow',id:b.id})
  for (let i=0; i<8; i++) step(s)
  const restored = JSON.parse(JSON.stringify(s))
  restored.rival.x += 220
  for (let i=0; i<24; i++) {
    step(s)
    step(restored)
    assert.deepEqual(point(a), point(restored.ants[0]))
  }
  assert.equal(a.task, 'shadow')
  command(s, {type:'move',x: s.home.x, y: s.home.y})
  assert.equal(a.task, 'move')
  assert.equal(a.shadowId, null)
})
