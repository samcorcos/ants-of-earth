// node tests/policies.js [--quick] [--details]
// Each opening runs for 30 simulated minutes or until extinction. A win is
// the game's actual heat challenge. Never infer player enjoyment from this.
import assert from 'node:assert/strict'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { createGame, command, step } from '../src/sim.js'
import { initHistory, recordHistory } from '../src/history.js'
import { dist } from '../src/terrain.js'

const seeds = process.argv.includes('--quick') ? [42] : [42, 73, 1234, 12, 20, 77]
const policies = ['auto', 'hoard', 'scout', 'rapid', 'early', 'west']
const modes = ['oak', 'lean', 'crossing']

// All policies start by following the closest sweet scent. The controller
// uses the same 530-unit range as the client. After that, only discovered
// sites and the player's own colony inform orders.
function controller(s, policy) {
  let opening, scoutId, sentScout = false
  const order = (type, options) => command(s, { type, ...options })
  return second => {
    const workers = s.ants.filter(a => !a.rival)
    const a = workers.find(b => b.id === s.player)
    if (second === 0) {
      opening = s.foods.filter(f => f.kind === 'sugar' && dist(a, f) < 530)
        .sort((u,v) => dist(a,u) - dist(a,v))[0]
      if (opening) order('move', { x: opening.x, y: opening.y })
      else order('auto')
      return
    }
    if (opening && second < 20) {
      if (opening.seen) {
        order('food', { id: opening.id })
        opening = null
      }
      return
    }
    if (!s.stats.delivered && second < 55) return

    // Two alternatives to immediate nest building after the first trip.
    if (policy === 'early') {
      if (second < 160) {
        if (second < 30 && !a.load && a.task === 'idle') {
          order('role', { role: 'scout', id: a.id })
        }
        return
      }
      if (second === 160) order('role', { role: 'general', id: a.id })
    }
    if (policy === 'west' && second < 120) {
      if (second === 28) order('move', { x: 300, y: 1250 })
      if (second === 48) order('move', { x: 300, y: 450 })
      if (second === 66) order('move', { x: 1350, y: 320 })
      if (second === 94) order('move', s.home)
      return
    }

    // Auto digs two rooms as needed. Rapid tries to open all four early.
    if (second % 10) return
    if (!a.auto && a.task === 'idle') order('auto')
    const rapid = policy === 'rapid'
    const full = workers.length + s.brood.length >= s.capacity
    const free = !a.load && ['idle', 'scout', 'forage'].includes(a.task)
    if (s.rooms < (rapid ? 4 : 2) && s.sugar >= 2 && free && (!s.rooms || full || rapid)) {
      order('dig')
    }
    if (policy === 'auto') return

    // Scout and rapid commit a sister to exploration until five fruit
    // patches are known or the second hot spell is approaching.
    const fruit = s.foods.filter(f => f.seen && f.amount && f.kind === 'sugar')
    if ((policy === 'scout' || rapid) && workers.length >= 3 && !sentScout && second < 850) {
      const scout = workers.find(b => b !== a && !b.load)
      if (scout) {
        sentScout = true
        scoutId = scout.id
        order('role', { role: 'scout', id: scoutId })
      }
    }
    if (scoutId != null && (second > 890 || fruit.length >= 5)) {
      order('role', { role: 'general', id: scoutId })
      scoutId = null
    }

    // Hoard and all its variants revisit the harvest twice per minute.
    // Favor abundant fruit but account for distance and fresh alarm scent.
    if (second < 800 || second % 30) return
    if (s.sugar >= 40 || (s.sugar > 12 && workers.length < 8 && s.protein < 2)) {
      if (s.focus >= 0) order('assign', { id: -1 })
    } else if (s.focus < 0 && fruit.length) {
      const score = f => f.amount - dist(f,s.home)/130 - (f.alarm > s.time ? 25 : 0)
      fruit.sort((u,v) => score(v) - score(u))
      order('assign', { id: fruit[0].id })
    }
  }
}

function play(mode, seed, policy) {
  const s = createGame(seed, mode)
  assert.equal(s.mode, mode)
  initHistory(s)
  const decide = controller(s, policy)
  let emptyTicks = 0
  for (let tick = 0; tick < 30 * 1800 && !s.over; tick++) {
    if (tick % 30 === 0) decide(tick / 30)
    step(s, 1/30)
    recordHistory(s)
    if (!s.sugar) emptyTicks++
  }
  assert.ok(s.over || s.tick === 54000)
  return {
    mode, seed, policy, won: s.history.won, survived: !s.over,
    workers: s.ants.filter(a => !a.rival).length, losses: s.stats.lost,
    sugar: s.sugar, secondsEmpty: Math.round(emptyTicks/30),
    firstMeal: Math.round(s.history.firsts.store?.time) || null,
  }
}

function summary(group) {
  const mean = key => Number((group.reduce((sum,v) => sum + v[key],0) / group.length).toFixed(1))
  return {
    games: group.length, wins: group.filter(v => v.won).length,
    survived: group.filter(v => v.survived).length,
    workers: mean('workers'), losses: mean('losses'),
    sugar: mean('sugar'), secondsEmpty: mean('secondsEmpty')
  }
}

// One independent worker per map. Print results in the same order every run.
if (isMainThread) {
  const groups = await Promise.all(modes.map(mode => new Promise((resolve,reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: mode, argv: process.argv.slice(2) })
    worker.once('message', resolve)
    worker.once('error', reject)
    worker.once('exit', code => { if (code) reject(new Error(mode + ' exited with ' + code)) })
  })))
  const all = groups.flat()
  assert.equal(all.length, modes.length * seeds.length * policies.length)
  console.log('Seeds', seeds.join(', '), '· 30 simulated minutes per game')
  console.log('Wins and survivors are counts. Workers, losses, remaining sugar and seconds without sugar are averages.')
  if (process.argv.includes('--details')) console.table(all)
  console.table(groups.flatMap(group => policies.map(policy => ({
    mode: group[0].mode, policy, ...summary(group.filter(v => v.policy === policy))
  }))))
  console.table([...groups.map(group => ({ mode: group[0].mode, ...summary(group) })),
    { mode: 'all', ...summary(all) }])
} else {
  parentPort.postMessage(seeds.flatMap(seed => policies.map(policy => play(workerData,seed,policy))))
}
