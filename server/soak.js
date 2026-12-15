// Long simulation soak with scripted players, JSON save/reload and invariant
// checks. Use bench.js separately for real HTTP and SQLite costs.
import { strict as assert } from 'node:assert'
import { createRegion, apply, advance, register, snapshot } from './region.js'

const players = Number(process.argv[2] ?? 256)
const days = Number(process.argv[3] ?? 7)
assert.ok(Number.isInteger(players) && players>=1 && players<=256)
assert.ok(Number.isInteger(days) && days>=1 && days<=365)
const start = performance.now()
let w=createRegion(9423)
for (let i=0;i<players;i++) {
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
  apply(w,p,{type:'policy',policy:i%2?'harvest':'guard'})
}

let recoveries=0, dispatched=0, peakBytes=0, peakRSS=0
function check() {
  assert.ok(w.nodes.length<=Math.max(192,2*w.players.length+6))
  assert.ok(w.nodes.some(n=>!n.owner))
  assert.ok(w.log.length<=24 && w.regions.every(r=>r.log.length<=16))
  for (const n of w.nodes) {
    assert.ok(n.guard>=0 && n.guard<=12)
    assert.ok(!n.owner || w.players[n.owner-1]?.qualified)
    assert.ok(n.links.every(id=>w.nodes[id-1].links.includes(n.id)))
  }
  for(const p of w.players) {
    assert.ok(p.stock>=0 && p.stock<=80)
    assert.ok(p.qualified && p.chronicle.length<=16)
  }
  assert.ok(w.routes.every(r=>r.arrival>w.tick))
  const p=w.players.at(-1)
  const visible=snapshot(w,p,'home')
  assert.equal(visible.wild,w.nodes.filter(n=>!n.owner).length)
  assert.equal(visible.regions.reduce((n,r)=>n+r.owned,0),w.nodes.filter(n=>n.owner===p.id).length)
}

for(let hour=0;hour<24*days;hour++) {
  // Stagger half the players. Repeat only publicly observable neighboring orders.
  for(const p of w.players) {
    if (p.ai || (p.id+hour)%2) continue
    const own=w.nodes.filter(n=>n.owner===p.id)
    if(!own.length && p.stock>=8){
      apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
      recoveries++
      continue
    }
    const from=own.find(n=>n.guard>5)
    if(!from || p.stock<5) continue
    const victim=from.links.map(id=>w.nodes[id-1]).find(n=>n.owner && n.owner!==p.id)
    if(victim){
      apply(w,p,{type:hour%3?'claim':'raid',from:from.id,to:victim.id})
      dispatched++
    }
  }
  advance(w,15)
  check()
  const serialized=JSON.stringify(w)
  peakBytes=Math.max(peakBytes,Buffer.byteLength(serialized))
  const restored=JSON.parse(serialized)
  if(hour%24===0) {
    // Verify batching idle simulation makes exactly the same decisions as
    // continuously advancing each second from the in-flight checkpoint.
    for(let i=0;i<3585;i++) advance(w,1)
    advance(restored,3585)
    assert.deepEqual(restored,w)
  } else advance(restored,3585)
  w=restored
  check()
  peakRSS=Math.max(peakRSS,process.memoryUsage().rss)
}
assert.equal(w.tick,days*86400)
console.table([{days,players,ai:w.players.length-players,sites:w.nodes.length,dispatched,recoveries,
  reloads:24*days,peakWorldKiB:Math.ceil(peakBytes/1024),peakRSSMiB:Math.ceil(peakRSS/2**20),
  wallSeconds:+((performance.now()-start)/1000).toFixed(2)}])
