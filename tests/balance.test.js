import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, command, step } from '../src/sim.js'
import { windfall } from '../src/windfall.js'

const opening = [
  [0, { type: 'move', x: 1460, y: 1060 }], [8, { type: 'food', id: 0 }],
  [30, { type: 'move', x: 740, y: 920 }], [45, { type: 'food', id: 1 }],
  [75, { type: 'dig' }]
]

const fruit = s => s.foods.filter(f => f.kind === 'sugar')
const loads = s => fruit(s).reduce((n, f) => n + f.amount, 0)

test('new fruit arrives only after the opening and neither colony inherits the old route', () => {
  const s = createGame()
  const old = fruit(s)[0]
  Object.assign(old, { amount: 0, taught: true, seen: true, known: true, line: [{ ...s.home }],
    planned: { path: [{ ...s.home }], points: [], placed: 1 } })
  const before = loads(s)
  for (s.time = 1; s.time <= 1800; s.time++) windfall(s)
  assert.equal(loads(s), before)
  windfall(s)
  assert.equal(old.fell, s.time)
  assert.equal(old.amount, old.max)
  assert.ok(old.amount > 0)
  assert.equal(loads(s) - before, old.amount)
  assert.match(s.message, /Fruit fell near/)
  assert.ok(!old.seen && !old.known && !old.line && !old.planned && !old.taught)
  const saved = JSON.parse(JSON.stringify(s))
  windfall(s)
  assert.deepEqual(s, saved)
  // With no free site, the next windfall cannot overwrite a live source.
  s.time += 120
  const full = loads(s)
  windfall(s)
  assert.equal(loads(s), full)
})

test('windfalls rotate across the slab and skip sites with a carrier still coming home', () => {
  const s = createGame()
  for (const f of fruit(s)) f.amount = 0
  const old = fruit(s)[0]
  Object.assign(s.ants[0], { load: 'sugar', source: old.id })
  s.time = 1801
  windfall(s)
  assert.equal(old.amount, 0)
  const west = fruit(s).find(f => f.fell === s.time)
  assert.ok(west.x <= 1900)
  s.time += 120
  const restored = JSON.parse(JSON.stringify(s))
  windfall(s)
  windfall(restored)
  assert.deepEqual(restored, s)
  const east = fruit(s).find(f => f.fell === s.time)
  assert.ok(east.x > 1900)
})

test('two colonies conserve sugar and protein across trips, feeding, upkeep and digging', () => {
  const s = createGame(42)
  const initialRooms = s.rooms + s.rival.rooms
  let spent = 0
  function inventory() {
    // Each load of fruit yields two units. Count stored food, surface food,
    // carried loads and every unit spent by either colony.
    let sugar = s.sugar + s.rival.sugar + spent + s.rooms + s.rival.rooms - initialRooms
    let protein = s.protein + s.rival.protein + s.stats.fed + s.rival.stats.fed
    for (const f of s.foods) {
      if (f.kind === 'sugar') sugar += 2 * f.amount
      else protein += f.amount
    }
    for (const a of s.ants) {
      if (a.load === 'sugar') sugar += 2
      if (a.load === 'protein') protein++
    }
    return [sugar, protein]
  }
  const before = inventory()
  const actions = new Map([
    ...opening, [125, { type: 'feed' }]
  ])
  for (let t = 0; t < 150 * 30; t++) {
    if (actions.has(t / 30)) command(s, actions.get(t / 30))
    const ours = s.energy, theirs = s.rival.energy
    step(s)
    if (s.energy < ours) spent++
    if (s.rival.energy < theirs) spent++
    assert.deepEqual(inventory(), before)
  }
  assert.equal(s.stats.delivered, 2)
  assert.ok(s.rival.stats.delivered > 0)
  assert.equal(s.stats.fed, 1)
  assert.equal(s.rooms, 1)
  assert.ok(spent > 0)
})

test('a two-chamber colony and its rival can keep foraging for a full hour', () => {
  // Original fixed supply starved both sides before minute 49 on this seed.
  const s = createGame(42)
  const orders = new Map([
    ...opening, [125, { type: 'auto' }],
    [300, { type: 'dig' }], [360, { type: 'auto' }]
  ])
  let ours, theirs
  for (let second = 0; second < 3600 && !s.over; second++) {
    if (orders.has(second)) command(s, orders.get(second))
    if (second === 3000) {
      ours = s.stats.delivered
      theirs = s.rival.stats.delivered
    }
    for (let frame = 0; frame < 30; frame++) step(s)
  }
  assert.equal(s.over, false)
  assert.equal(s.rooms, 2)
  assert.ok(s.lastFall > 3000)
  assert.ok(s.stats.delivered > ours && s.rival.stats.delivered > theirs)
  assert.ok(s.ants.some(a => a.rival) && s.ants.some(a => !a.rival))
})
