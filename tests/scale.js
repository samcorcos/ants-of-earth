// node --expose-gc tests/scale.js
// Omit --expose-gc for a faster run without a retained-heap estimate.
// One simulation thread, multiple independent yards. This does not measure
// interactions among a thousand ants in one space, rendering or network delay.
import assert from 'node:assert/strict'
import { cpus } from 'node:os'
import { performance } from 'node:perf_hooks'
import { createGame, command, step } from '../src/sim.js'

const hz = 30
const duration = 120
const MiB = 1024 ** 2
const fixed = x => Number(x.toFixed(3))
const p95 = values => fixed(values.sort((a,b) => a-b)[Math.ceil(values.length * 0.95) - 1])
const deliveries = s => s.stats.delivered + s.rival.stats.delivered

// Grow two chambers with ordinary commands. Vary the seeds and clock offsets
// so different routes, jobs and daylight conditions are active at once.
function prepare(seed, offset) {
  const s = createGame(seed, 'oak')
  const opening = new Map([
    [0, { type:'move', x:1460, y:1060 }], [8, { type:'food', id:0 }],
    [30, { type:'move', x:740, y:920 }], [45, { type:'food', id:1 }],
    [75, { type:'dig' }], [125, { type:'auto' }],
    [300, { type:'dig' }], [360, { type:'auto' }]
  ])
  for (let t=0; t<(1200+offset)*hz; t++) {
    if (opening.has(t/hz)) command(s, opening.get(t/hz))
    step(s)
  }
  assert.ok(!s.over && s.ants.length >= 8 && s.stats.delivered && s.rival.stats.delivered)
  return JSON.stringify(s)
}

function measure(count, snapshots) {
  global.gc?.()
  const base = process.memoryUsage().heapUsed
  const yards = Array.from({length:count}, (_,i) => JSON.parse(snapshots[i % snapshots.length]))
  // Warm up deserialized states, pathfinding caches and the command handler.
  for (const s of yards) {
    command(s, {type:'assign', id:-1})
    for (let i=0; i<10*hz; i++) step(s)
  }
  const initial = yards.map(s => ({ tick:s.tick, deliveries:deliveries(s) }))
  const workers = yards.reduce((n,s) => n + s.ants.length, 0)
  global.gc?.()
  const heap = global.gc ? fixed((process.memoryUsage().heapUsed - base)/MiB) : 'n/a'

  const batches = []
  const start = performance.now()
  for (let i=0; i<duration*hz; i++) {
    const t = performance.now()
    for (const s of yards) step(s)
    batches.push(performance.now() - t)
  }
  const wallSeconds = (performance.now() - start)/1000
  let loads = 0
  for (const [i,s] of yards.entries()) {
    assert.ok(!s.over && s.tick - initial[i].tick === duration * hz)
    const trips = deliveries(s) - initial[i].deliveries
    assert.ok(trips > 0, 'Every yard must have active carriers')
    loads += trips
  }

  // Independent latency probe, excluded from throughput. Issue a route order
  // in one yard and time until the next full batch is available to a client.
  const commands = [], responses = []
  for (let i=0; i<128; i++) {
    const s = yards[i % count]
    const f = s.foods.find(f => f.seen && f.amount && !f.heavy)
    assert.ok(f, 'Probe needs a known food source')
    const order = {type:'trail', id:f.id, points:[{ x:1300, y:1280 }]}
    const placed = s.time
    const t = performance.now()
    command(s, order)
    commands.push(performance.now() - t)
    for (const yard of yards) step(yard)
    responses.push(performance.now() - t)
    assert.ok(f.planned?.path.length && f.planned.placed === placed, 'Trail order was not accepted')
  }

  return {
    yards:count, workers, loads, wallSeconds:fixed(wallSeconds),
    realtimeX:fixed(duration/wallSeconds), tickP95ms:p95(batches),
    orderP95ms:p95(commands), responseP95ms:p95(responses),
    heapMiB:heap, jsonMiB:fixed(yards.reduce((n,s) => n+Buffer.byteLength(JSON.stringify(s)),0)/MiB),
  }
}

console.log(process.version, process.platform, process.arch, cpus()[0].model)
console.log('Serial simulation only. Each yard advances 120 seconds at 30 Hz across the afternoon heat transition.')
console.log('Workers include rivals. Tick and response latency cover all yards. Order latency covers one trail command.')
console.log('Heap estimates additional live JS state after warmup. JSON is the serialized simulation state.')
const snapshots = [42, 73, 1234, 12].map((seed,i) => prepare(seed,i*7))
console.table([1,8,32,64].map(count => measure(count,snapshots)))
console.log('Peak RSS across the full Node process (MiB)',fixed(process.resourceUsage().maxRSS/1024))
