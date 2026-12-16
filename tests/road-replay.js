// Run from the repository root. Input earned snapshots from tests/road-return.js.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {load,dump} from '../src/save.js'
import {advance,site} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {replayList} from '../src/tracememory.js'
import {endingOrder} from '../src/endings.js'
import {roadReplays} from '../src/road-memory.js'
const input=process.argv[2]
function open(raw){
 const {s,realm:w}=load(raw)
 site(w).sim=s
 return w
}
function snapshot(w){
 const s=site(w).sim
 return dump({s,realm:{...w,nodes:w.nodes.map(n=>n.sim===s?{...n,sim:undefined}:n)},muted:true,scents:true})
}
const read=file=>readFileSync(resolve(input,file+'.json'))
const store=(file,w)=>writeFileSync(resolve(input,file+'.json'),snapshot(w))
const tick=(w,n)=>{for(let j=0;j<n;j++){const s=site(w).sim;step(s);recordHistory(s);advance(w,1/30)}}
const tags=w=>w.nodes.flatMap(n=>replayList(n).filter(r=>r.roadReturn))
const identity=w=>tags(w).map(r=>[r.habitat,r.worker,r.name,r.roadReturn.role])
const pattern=[['garden',2,'Plum','first'],['garden',4,'Plum','next'],['house',6,'Cricket','first'],['house',8,'Cricket','next']]
const win=open(read('early-60'))
tick(win,1800)
assert.ok(win.won)
assert.deepEqual(identity(win),pattern)
assert.equal((roadReplays(win).match(/data-act="roadReplay:/g)||[]).length,4)
assert.ok(tags(win).every(r=>r.fate==='Delivered'&&r.path.length>1))
assert.ok(tags(win).slice(0,2).every(r=>r.path.some(p=>Math.hypot(p.x-550,p.y-1490)<1)))
const proof=JSON.parse(JSON.stringify(tags(win)))
const early=open(read('early-120'))
assert.deepEqual(tags(early),proof)
const before=snapshot(win).length
for(const r of tags(win))delete r.roadReturn
console.log('Four in-place tags',before-snapshot(win).length,'UTF-16 code units excluding the additional retained journeys')
for(const name of ['default','follow','home']){
 const w=open(read(name+'-120'))
 assert.equal(w.won,false)
 if(name==='follow'){
  assert.deepEqual(w.finale.roadMiss,{site:'garden',phase:'gate',worker:4})
  assert.match(roadReplays(w),/39s/)
  assert.deepEqual(identity(w),[pattern[0]])
 }else if(name==='home'){
  assert.equal(w.finale.roadMiss.phase,'diverted')
  assert.deepEqual(identity(w),[pattern[0],['garden',4,'Plum','diverted']])
 }else assert.equal(tags(w).length,0)
 const restored=open(snapshot(w))
 endingOrder(restored,'roads')
 assert.equal(restored.finale.attempt,2)
 assert.equal(tags(restored).length,0)
 assert.equal(roadReplays(restored),'')
 console.log(name,'retained',identity(w),'and cleared them on retry')
}
const after=open(snapshot(early))
const start=site(after).sim.stats.delivered
tick(after,30*180)
assert.ok(site(after).sim.stats.delivered>start)
assert.deepEqual(tags(open(snapshot(after))),proof)
assert.ok(after.nodes.every(n=>(n.memories?.length||0)<=16))
store('after-120',after)
console.log('All four journeys survive a reload and',site(after).sim.stats.delivered-start,'new foreground deliveries')
const end=open(snapshot(early))
// Controlled display only. The living campaign above reached victory through ordinary orders.
for(const n of end.nodes)if(n.sim){n.sim.over=true;n.owner='wild'}
store('extinct-120',end)
assert.deepEqual(identity(open(snapshot(end))),pattern)
console.log('Terminal display fixture is synthetic')
