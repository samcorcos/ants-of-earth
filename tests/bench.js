// Run with npm run bench. Each policy gets the same starting state for each seed.
// Headless throughput excludes rendering. Times below represent simulation seconds.
import { cpus } from 'node:os'
import assert from 'node:assert/strict'
import { createGame, command, step } from '../src/sim.js'

const checkpoints = [120, 300, 900, 1800]

function run(seed, first) {
  const s = createGame(seed)
  const policy = first === 0 ? 'dig first' : 'feed first'
  const results = []
  // Reveal the same two nearby sources in opposite orders. Invest the first load
  // in more space or in brood, then do the other job before releasing control.
  function scout(id) {
    const { x, y } = s.foods[id]
    command(s, { type: 'exit' })
    command(s, { type: 'move', x, y })
  }
  const actions = new Map([
    [0, () => scout(first)],
    [20, () => command(s, { type: 'food', id: first })],
    [50, () => command(s, { type: first === 0 ? 'dig' : 'feed' })],
    [95, () => scout(1 - first)],
    [115, () => command(s, { type: 'food', id: 1 - first })],
    [145, () => command(s, { type: first === 0 ? 'feed' : 'dig' })],
    [195, () => command(s, { type: 'auto' })],
  ])
  const start = performance.now()
  let ticks = 0
  for (let second = 0; second < checkpoints.at(-1); second++) {
    actions.get(second)?.()
    for (let frame = 0; frame < 30 && !s.over; frame++) {
      step(s, 1 / 30)
      ticks++
    }
    if (checkpoints.includes(second + 1) || s.over) {
      const { delivered, fed, lost } = s.stats
      results.push({ seed, policy, seconds: Math.round(s.time),
        workers: s.ants.filter(a => !a.rival).length, rooms: s.rooms,
        sugar: s.sugar, protein: s.protein, delivered, fed, lost, contact: !!s.contact, rivalLoads: s.rival.stats.delivered, over: s.over })
    }
    if (s.over) break
  }
  const ms = performance.now() - start
  assert.ok(Math.abs(ticks / 30 - s.time) < 0.1, 'elapsed time drift')
  assert.ok(s.stats.delivered >= 2, 'opening trips failed')
  assert.equal(results[0].rooms, first === 0 ? 1 : 0, 'digging policy drift')
  assert.equal(results[0].fed, first === 0 ? 0 : 1, 'feeding policy drift')
  assert.equal(results[1].rooms, 1, 'both policies must excavate')
  assert.ok(results[1].fed >= 1, 'both policies must feed')
  return { ms, ticks, results }
}

console.log(process.version, process.platform, process.arch, cpus()[0].model)
const runs = [42, 73, 1234].flatMap(seed => [run(seed, 0), run(seed, 1)])
console.table(runs.flatMap(run => run.results))
const seconds = runs.reduce((n, run) => n + run.ticks, 0) / 30
const wall = runs.reduce((n, run) => n + run.ms, 0) / 1000
console.log(`${seconds.toFixed(1)} simulated seconds in ${wall.toFixed(3)} s (${(seconds / wall).toFixed(1)}× real time), peak process RSS ${(process.resourceUsage().maxRSS / 1024).toFixed(1)} MiB`)
