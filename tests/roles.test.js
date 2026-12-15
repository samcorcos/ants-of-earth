import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createGame, command, step } from '../src/sim.js'

function advance(s, seconds, done) {
  for (let frame = 0; frame < seconds * 30; frame++) {
    if (done?.()) return
    step(s, 1 / 30)
  }
  if (done) assert.ok(done(), `Timed out waiting for ${done} · ${s.message}`)
}

function bringMothHome() {
  const s = createGame(42)
  const a = s.ants.find(b => b.id === s.player)
  const moth = s.foods[1]
  command(s, { type: 'move', x: moth.x, y: moth.y })
  advance(s, 20, () => moth.seen)
  command(s, { type: 'food', id: moth.id })
  advance(s, 35, () => a.inside && a.load === 'protein')
  return { s, a }
}

test('orders while entering the pantry wait for delivery and keep the latest job', () => {
  const { s, a } = bringMothHome()
  command(s, { type: 'dig' })
  advance(s, 5, () => a.task === 'deposit')
  command(s, { type: 'feed' })
  for (const type of ['drop', 'home', 'enter', 'drop']) {
    advance(s, 0.8)
    command(s, { type })
  }
  assert.equal(s.stats.delivered, 1)
  assert.equal(a.load, null)
  assert.equal(s.protein, 1)
  advance(s, 20, () => s.stats.fed === 1)
  assert.equal(s.rooms, 0)
  assert.equal(s.protein, 0)
})

test('cancel during unloading keeps the load and clears the queued job across save and resume', () => {
  const { s, a } = bringMothHome()
  advance(s, 5, () => a.task === 'deposit' && a.progress > 0.5)
  command(s, { type: 'feed' })
  command(s, { type: 'cancel' })
  const resumed = JSON.parse(JSON.stringify(s))
  advance(resumed, 5)
  assert.equal(resumed.stats.delivered, 0)
  assert.equal(resumed.ants.find(b => b.id === s.player).load, 'protein')
  command(resumed, { type: 'drop' })
  advance(resumed, 25)
  assert.equal(resumed.stats.delivered, 1)
  assert.equal(resumed.protein, 1)
  assert.equal(resumed.stats.fed, 0)
})

test('canceling an outbound tunnel trip leaves no stale order on a later exit', () => {
  const { s, a } = bringMothHome()
  advance(s, 6, () => s.stats.delivered === 1)
  command(s, { type: 'food', id: 1 })
  advance(s, 0.5)
  assert.ok(a.inside)
  command(s, { type: 'cancel' })
  advance(s, 3)
  assert.ok(a.inside)
  command(s, { type: 'exit' })
  advance(s, 20)
  assert.equal(a.inside, false)
  assert.ok(Math.hypot(a.x - s.home.x, a.y - s.home.y) < 10)
  assert.equal(a.load, null)
  assert.equal(s.stats.delivered, 1)
})

function assign(s, a, role) {
  command(s, { type: 'role', id: a.id, role })
  assert.equal(a.role, role)
  assert.equal(a.auto, true)
}

test('a carrier leaves protein for a nurse, who feeds the brood and stays underground', () => {
  const { s, a } = bringMothHome()
  advance(s, 6, () => s.stats.delivered === 1)
  assign(s, a, 'carrier')
  advance(s, 90, () => s.stats.delivered >= 2)
  assert.equal(s.stats.fed, 0)
  advance(s, 300, () => s.ants.some(b => !b.rival && b.id !== a.id))
  const nurse = s.ants.find(b => !b.rival && b.id !== a.id)
  assign(s, nurse, 'nurse')
  advance(s, 30, () => s.stats.fed > 0)
  advance(s, 30)
  assert.ok(nurse.inside)
  assert.equal(nurse.load, null)
  assert.equal(s.player, a.id)
})

test('a scout discovers food without collecting until reassigned to general work', () => {
  const s = createGame(42)
  const a = s.ants.find(b => b.id === s.player)
  assign(s, a, 'scout')
  advance(s, 90, () => s.foods.some(f => f.seen && !f.heavy))
  advance(s, 35)
  assert.equal(a.load, null)
  assert.equal(s.stats.delivered, 0)
  assign(s, a, 'general')
  advance(s, 75, () => s.stats.delivered > 0)
  command(s, { type: 'move', x: 1150, y: 1000 })
  assert.equal(a.auto, false)
  advance(s, 15, () => !a.inside && Math.hypot(a.x - 1150, a.y - 1000) < 8)
})

test('a guard leaves home with a carrier, follows the load, and returns to the entrance', () => {
  const s = createGame()
  const a = s.ants.find(b => b.id === s.player)
  advance(s, 330, () => s.ants.some(b => !b.rival && b.id !== a.id))
  const guard = s.ants.find(b => !b.rival && b !== a)
  assign(s, guard, 'guard')
  const peach = s.foods[0]
  command(s, { type: 'move', x: peach.x, y: peach.y })
  advance(s, 10, () => peach.seen)
  command(s, { type: 'food', id: peach.id })
  advance(s, 15, () => a.load && guard.task === 'escort')
  assert.equal(guard.escortId, a.id)
  advance(s, 6, () => Math.hypot(a.x - guard.x, a.y - guard.y) < 80)
  assert.ok(Math.hypot(guard.x - s.home.x, guard.y - s.home.y) > 90)
  advance(s, 25)
  assert.equal(s.stats.delivered, 1)
  assert.equal(guard.load, null)
  assert.ok(Math.hypot(guard.x - s.home.x, guard.y - s.home.y) < 65)
})

test('reassigning a loaded worker finishes delivery and supersedes a queued order', () => {
  const { s, a } = bringMothHome()
  command(s, { type: 'dig' })
  assign(s, a, 'nurse')
  advance(s, 25, () => s.stats.fed === 1)
  assert.equal(s.stats.delivered, 1)
  assert.equal(s.rooms, 0)
  assert.ok(a.inside)
  assert.equal(a.load, null)
})

test('a lone forager prioritizes available sugar over an impossible team carry', () => {
  const s = createGame()
  const peach = s.foods[0]
  const beetle = s.foods[2]
  s.sugar = 1
  peach.seen = beetle.seen = true
  command(s, { type: 'assign', id: beetle.id })
  command(s, { type: 'auto' })
  advance(s, 60)
  assert.ok(s.stats.delivered > 0)
  assert.ok(s.sugar > 1)
  assert.ok(peach.amount < peach.max)
  assert.equal(beetle.amount, beetle.max)
  assert.notEqual(s.ants.find(b => b.id === s.player).task, 'waiting')
})
