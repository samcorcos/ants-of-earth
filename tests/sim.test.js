import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, command, step } from '../src/sim.js'

const player = s => s.ants.find(a => a.id === s.player)
const workers = s => s.ants.filter(a => !a.rival)
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

function advance(s, seconds, until = () => false) {
  for (let i = 0; i < seconds * 30; i++) {
    if (until() || s.over) break
    step(s, 1 / 30)
  }
}

test('first trip separates finding, carrying, and storing food', () => {
  const s = createGame()
  assert.equal(workers(s).length, 1)
  const peach = s.foods[0]
  const before = peach.amount
  command(s, { type: 'move', x: peach.x, y: peach.y })
  advance(s, 45, () => peach.seen)
  assert.ok(peach.seen)
  command(s, { type: 'food', id: peach.id })
  advance(s, 45, () => player(s).load)
  assert.equal(player(s).load, 'sugar')
  assert.equal(s.stats.delivered, 0)
  assert.ok(peach.amount < before)
  const stored = s.sugar
  advance(s, 60, () => s.stats.delivered)
  assert.equal(s.stats.delivered, 1)
  assert.equal(player(s).load, null)
  assert.ok(s.sugar > stored)
  assert.ok(player(s).inside)
  assert.ok(s.time <= 120)
})

test('an explicit movement order can be canceled, then overridden by steering', () => {
  const s = createGame()
  command(s, { type: 'move', x: s.home.x + 250, y: s.home.y })
  advance(s, 0.5)
  const pos = { ...player(s) }
  assert.ok(distance(pos, s.home) > 0)
  command(s, { type: 'cancel' })
  advance(s, 2)
  assert.ok(distance(player(s), pos) < 1)
  for (let i = 0; i < 15; i++) {
    command(s, { type: 'drive', dx: 0, dy: 1 })
    step(s, 1 / 30)
  }
  assert.ok(player(s).y > pos.y)
})

test('a founding pupa matures without a delivery and control transfers to her', () => {
  const s = createGame()
  advance(s, 330, () => workers(s).length >= 2)
  const [first, second] = workers(s)
  assert.ok(second)
  assert.equal(s.stats.delivered, 0)
  assert.ok(second.auto)
  command(s, { type: 'switch', id: second.id })
  assert.equal(s.player, second.id)
  assert.equal(second.auto, false)
  assert.equal(first.auto, true)
})

test('the same commands produce the same history through a JSON save and restore', () => {
  const s = createGame(1234)
  const replay = createGame(1234)
  for (const game of [s, replay]) {
    command(game, { type: 'move', x: s.foods[0].x, y: s.foods[0].y })
    advance(game, 3)
  }
  const restored = JSON.parse(JSON.stringify(s))
  for (const game of [s, replay, restored]) {
    advance(game, 30)
    command(game, { type: 'food', id: 0 })
    advance(game, 240)
  }
  assert.ok(s.stats.delivered >= 1)
  assert.deepEqual(replay, s)
  assert.deepEqual(restored, s)
})

function scout(s, food) {
  command(s, { type: 'move', x: food.x, y: food.y })
  advance(s, 30, () => food.seen)
  assert.ok(food.seen)
  command(s, { type: 'food', id: food.id })
}

test('a lone worker cannot collect a heavy beetle', () => {
  const s = createGame()
  const beetle = s.foods.find(f => f.heavy)
  const before = beetle.amount
  scout(s, beetle)
  advance(s, 25)
  assert.equal(player(s).load, null)
  assert.equal(s.stats.delivered, 0)
  assert.equal(beetle.amount, before)
})

test('a dig spends sugar and increases future brood capacity', () => {
  const s = createGame()
  const capacity = s.capacity
  scout(s, s.foods[0])
  advance(s, 45, () => s.stats.delivered > 0)
  const sugar = s.sugar
  command(s, { type: 'dig' })
  advance(s, 60, () => s.rooms > 0)
  assert.equal(s.rooms, 1)
  assert.ok(s.sugar < sugar)
  assert.ok(s.capacity > capacity)
})

test('a protein delivery lets the player feed a larva', () => {
  const s = createGame()
  scout(s, s.foods[1])
  advance(s, 45, () => s.stats.delivered > 0)
  const stock = s.protein
  assert.ok(stock > 0)
  command(s, { type: 'feed' })
  advance(s, 30, () => s.stats.fed > 0)
  assert.equal(s.stats.fed, 1)
  assert.ok(s.protein < stock)
})

test('a recruited worker repeats the harvest without player intervention', () => {
  const s = createGame()
  scout(s, s.foods[0])
  advance(s, 45, () => s.stats.delivered > 0)
  command(s, { type: 'assign', id: 0 })
  advance(s, 420, () => s.stats.delivered >= 3)
  assert.ok(s.stats.delivered >= 3)
  assert.ok(workers(s).length > 1)
  assert.ok(s.trails.length)
})

test('scouting reaches each food from the nest while staying outside obstacles', () => {
  for (const food of createGame().foods) {
    const s = createGame()
    const a = player(s)
    command(s, { type: 'move', x: food.x, y: food.y })
    advance(s, 70, () => {
      for (const stone of s.obstacles) {
        assert.ok(distance(a, stone) >= stone.r, `crossed stone en route to ${food.id}`)
      }
      return distance(a, food) < 5
    })
    assert.ok(distance(a, food) < 5, `didn't reach source ${food.id}`)
    assert.ok(s.foods[food.id].seen)
  }
})

test('the rival has its own food line and cannot be commandeered', () => {
  const s = createGame()
  const red = s.ants.find(a => a.rival)
  const id = s.player
  command(s, { type: 'switch', id: red.id })
  assert.equal(s.player, id)
  advance(s, 90, () => s.rival.stats.delivered > 0)
  assert.ok(s.rival.stats.delivered > 0)
  assert.equal(s.stats.delivered, 0)
})

test('calling for help at heavy prey recruits a second carrier and delivers both loads', () => {
  const s = createGame()
  advance(s, 330, () => workers(s).length === 2)
  const beetle = s.foods.find(f => f.heavy)
  const before = beetle.amount
  scout(s, beetle)
  advance(s, 15, () => player(s).task === 'waiting')
  assert.equal(player(s).task, 'waiting')
  command(s, { type: 'help' })
  advance(s, 40, () => workers(s).every(a => a.load === 'protein'))
  assert.equal(beetle.amount, before - 2)
  assert.ok(workers(s).every(a => a.load === 'protein'))
  advance(s, 45, () => s.stats.delivered === 2)
  assert.equal(s.stats.delivered, 2)
  assert.equal(s.protein, 2)
})

test('a depleted patch clears its assignment and its unused trail fades', () => {
  const s = createGame()
  const peach = s.foods[0]
  peach.amount = 1
  scout(s, peach)
  command(s, { type: 'assign', id: peach.id })
  assert.equal(s.focus, peach.id)
  advance(s, 45, () => s.stats.delivered === 1)
  assert.equal(peach.amount, 0)
  assert.equal(s.focus, -1)
  assert.ok(s.trails.length > 0)
  advance(s, 70)
  assert.equal(s.trails.length, 0)
})

test('ambushed carriers drop their load and retreat toward home', () => {
  const s = createGame()
  const a = player(s)
  Object.assign(a, { x: s.rival.x, y: s.rival.y, load: 'sugar' })
  advance(s, 1)
  assert.ok(s.rival.seen)
  assert.ok(s.contact)
  assert.equal(a.load, null)
  assert.equal(a.task, 'flee')
  assert.ok(distance(a, s.home) < distance(s.rival, s.home))
  advance(s, 20)
  assert.ok(distance(a, s.home) < 10)
  assert.equal(s.stats.delivered, 0)
})

test('a fatal encounter follows another worker without stealing her job', () => {
  const s = createGame()
  advance(s, 330, () => workers(s).length === 2)
  const [first, survivor] = workers(s)
  const red = s.ants.find(a => a.rival)
  Object.assign(red, { x: s.rival.x, y: s.rival.y, inside: false, task: 'idle', wait: 2 })
  Object.assign(first, { x: red.x, y: red.y, health: 0.1 })
  advance(s, 1)
  assert.equal(s.stats.lost, 1)
  assert.equal(s.over, false)
  assert.equal(s.player, survivor.id)
  assert.equal(survivor.auto, true)
  assert.match(s.message, /Worker 2 .*Auto .*T to take over/)
  command(s, { type: 'switch', id: survivor.id })
  assert.equal(survivor.auto, false)
})

test('running out of sugar allows a grace period, then extinction stops time', () => {
  const s = createGame()
  s.sugar = 0
  advance(s, 90)
  assert.equal(s.over, false)
  advance(s, 45)
  assert.equal(s.over, true)
  assert.equal(s.stats.lost, 1)
  const t = s.time
  step(s, 1 / 30)
  assert.equal(s.time, t)
})

test('a contested harvest drives the outnumbered scout to a safer source', () => {
  // Both colonies know only the central fruit. Leave an alternative near home.
  const s = createGame(42)
  for (const f of s.foods) {
    f.known = f.seen = false
    f.amount = 0
  }
  const [fruit, spare] = s.foods.filter(f => f.kind === 'sugar')
  Object.assign(fruit, { x: 1920, y: 970, known: true, seen: true, amount: 4 })
  Object.assign(spare, { x: 1300, y: 1240, amount: 5 })
  command(s, { type: 'auto' })
  advance(s, 25, () => player(s).task === 'flee')
  assert.ok(s.contact)
  assert.ok(fruit.alarm > s.time)
  assert.ok(spare.seen)
  advance(s, 35, () => s.stats.delivered && s.rival.stats.delivered)
  assert.ok(spare.amount < 5)
  assert.ok(s.stats.delivered > 0)
  assert.ok(s.rival.stats.delivered > 0)
  assert.equal(s.stats.lost, 0)
})

test('fast expansion trades a bigger workforce for vulnerability to a lean season', () => {
  // Isolate upkeep. No rival or alternative supplies, same 42 sugar loads for each colony.
  function run(expand) {
    const s = createGame(42)
    s.ants = workers(s)
    s.rival.brood = []
    for (const f of s.foods) f.amount = 0
    Object.assign(s.foods[0], { amount: 42, max: 42, seen: true })
    Object.assign(s.foods[1], { amount: 24, max: 24, seen: true })
    if (expand) command(s, { type: 'dig' })
    advance(s, 45)
    command(s, { type: 'auto' })
    advance(s, 855)
    const mid = workers(s).length
    advance(s, 900)
    return { mid, survivors: workers(s).length, lost: s.stats.lost }
  }
  const compact = run(false)
  const expanded = run(true)
  assert.ok(expanded.mid > compact.mid)
  assert.equal(compact.lost, 0)
  assert.ok(expanded.lost > compact.lost)
  assert.ok(expanded.survivors < compact.survivors)
})

test('a direct order wins in the morning, the autonomous shaded detour wins at noon', () => {
  function crossing(time, auto) {
    const s = createGame()
    const a = player(s)
    s.ants = [a]
    s.time = time
    Object.assign(a, { x: 1800, y: 1000 })
    Object.assign(s.foods[0], { x: 2300, y: 1000, seen: true })
    command(s, auto ? { type: 'auto' } : { type: 'move', x: 2300, y: 1000 })
    let detour = false
    advance(s, 30, () => {
      if (a.y > 1060) detour = true
      return a.x >= 2299
    })
    assert.ok(a.x >= 2299)
    return { duration: s.time - time, detour }
  }
  const early = crossing(0, true)
  assert.equal(early.detour, false)
  assert.ok(crossing(0, false).duration < early.duration)
  const hot = crossing(480, true)
  assert.ok(hot.detour)
  assert.ok(hot.duration < crossing(480, false).duration)
})
