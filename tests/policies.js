// node tests/policies.js --standing [--quick] [--details] compares single orders.
import {standing} from './standing.js'
import {reserveRegion} from './reserve-region.js'
// node tests/policies.js [--quick] [--details]
// node tests/policies.js --recovery [--quick] [--details] continues Crossing to minute 45.
// Each opening runs for 30 simulated minutes or until extinction. A win is
// the game's actual heat challenge. Never infer player enjoyment from this.
import assert from 'node:assert/strict'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { createGame, command, step } from '../src/sim.js'
import { initHistory, recordHistory } from '../src/history.js'
import { campaign, advance } from '../src/campaign.js'
import { dist } from '../src/terrain.js'

const seeds = process.argv.includes('--quick') ? [42] : [42, 73, 1234, 12, 20, 77]
const policies = ['auto', 'hoard', 'scout', 'rapid', 'early', 'west']
const modes = ['oak', 'lean', 'crossing']

// All policies start by following the closest sweet scent. The controller
// uses the same 530-unit range as the client. After that, only discovered
// sites and the player's own colony inform orders.
function controller(s, policy, limit=4, waitForSpace=false) {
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
    if (s.rooms < (rapid ? limit : 2) && s.sugar >= 2 && free && (!s.rooms || full || rapid && !waitForSpace)) {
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

// The journal permanently records the first win. Independently observe the
// third heat cycle to see whether a winning colony can repeat the feat.
function recovery(s, decide, first) {
  let emptyTicks = 0, falls = 0, lowest = Infinity
  let restock = s.sugar >= 3 ? 0 : null
  let began = false, cooled = false, held = true
  for (let tick = 30 * 1800; tick < 30 * 2700 && !s.over; tick++) {
    if (tick % 30 === 0) decide(tick / 30)
    const previousFall = s.lastFall
    step(s, 1/30)
    recordHistory(s)
    if (s.lastFall !== previousFall) falls++
    if (!s.sugar) emptyTicks++
    if (s.sugar >= 3) restock ??= Math.round(s.time - 1800)
    if (s.history.wasHot) began = true
    if (began && !cooled) {
      lowest = Math.min(lowest, s.sugar)
      if (s.sugar < 3 || s.ants.filter(a => !a.rival).length < 8) held = false
      cooled = !s.history.wasHot
    }
  }
  assert.ok(s.over || (s.tick === 81000 && began && cooled))
  return {
    policy:first.policy, seed:first.seed, won30:first.won, won45:s.history.won,
    workers30:first.workers, workers45:s.ants.filter(a => !a.rival).length,
    sugar30:first.sugar, sugar45:s.sugar, restock, falls,
    lowHot:began ? lowest : null, held:cooled && held,
    secondsEmpty:Math.round(emptyTicks / 30), lost:s.stats.lost-first.losses, survived:!s.over,
  }
}

function play(mode, seed, policy, extend = false, limit=4, waitForSpace=false) {
  const s = createGame(seed, mode)
  assert.equal(s.mode, mode)
  initHistory(s)
  const decide = controller(s, policy, limit, waitForSpace)
  let emptyTicks = 0
  for (let tick = 0; tick < 30 * 1800 && !s.over; tick++) {
    if (tick % 30 === 0) decide(tick / 30)
    step(s, 1/30)
    recordHistory(s)
    if (!s.sugar) emptyTicks++
  }
  assert.ok(s.over || s.tick === 54000)
  const first = {
    mode, seed, policy, won: s.history.won, survived: !s.over,
    workers: s.ants.filter(a => !a.rival).length, losses: s.stats.lost,
    sugar: s.sugar, secondsEmpty: Math.round(emptyTicks/30),
    firstMeal: Math.round(s.history.firsts.store?.time) || null,
  }
  return extend ? recovery(s, decide, first) : first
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

// Pressure check in a real campaign, separate from the isolated yard
// benchmarks. Auto digs as in the opening policy and never contests a site.
function pressure(seed) {
  const s=createGame(seed), w=campaign(s), decide=controller(s,'auto')
  for(let i=0;i<30*1800&&!s.over;i++){
    if(i%30===0)decide(i/30)
    step(s)
    recordHistory(s)
    advance(w,1/30)
    const n=w.nodes.find(n=>n.owner==='red')
    if(n)return {seed,first:n.name,second:Math.round(w.time)}
  }
  return {seed,first:'none'}
}

if (process.argv.includes('--space')) {
  // The same search and Focus rules, changing only the timing and cap of
  // excavation. Seed 42 in Lean lost both workers with six beds to spare.
  const rows=[]
  for (const mode of modes) for (const limit of [2,3,4]) for (const wait of [false,true]) {
    const r=play(mode,42,'rapid',false,limit,wait)
    rows.push({...r,limit,wait})
  }
  console.table(rows)
} else if (process.argv.includes('--standing')) standing(modes,seeds,controller)
else if (process.argv.includes('--reserve-region')) reserveRegion(controller)
else if (process.argv.includes('--recovery')) {
  const results = ['rapid', 'early'].map(policy =>
    seeds.map(seed => play('crossing', seed, policy, true)))
  console.log('Crossing · minutes 30–45 · same policies continue through the next heat')
  console.log('Restock is seconds from minute 30 to at least 3 sugar. Held requires 8 workers and 3 sugar throughout heat.')
  console.log('Wins, held, survivors and losses are counts. Sugar levels and empty seconds are averages.')
  if (process.argv.includes('--details')) console.table(results.flat())
  console.table(results.map(group => {
    const total = key => group.reduce((sum,v) => sum + v[key], 0)
    const average = key => Number((total(key) / group.length).toFixed(1))
    return {
      policy:group[0].policy, games:group.length, won30:total('won30'), won45:total('won45'),
      sugar30:average('sugar30'), sugar45:average('sugar45'),
      held:total('held'), secondsEmpty:average('secondsEmpty'), lost:total('lost'), survived:total('survived')
    }
  }))
} else if (isMainThread) {
  // One independent worker per map. Print results in the same order every run.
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
  const pressureRuns=seeds.map(pressure)
  console.log('Red settlement against passive Oak colonies · campaign')
  console.table(pressureRuns)
  assert.ok(pressureRuns.some(r=>r.second),'Red never settled a site')
} else {
  parentPort.postMessage(seeds.flatMap(seed => policies.map(policy => play(workerData,seed,policy))))
}
