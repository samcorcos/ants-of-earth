// node tests/perf-detours.js /path/to/baseline-checkout
// First obstructed trip in each of seven independently restored sites.
// This measures pathfinding only, not total simulation or rendering time.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {route} from '../src/terrain.js'

assert.ok(process.argv[2],'Expected a separate baseline checkout')
const {route:before}=await import(pathToFileURL(resolve(process.argv[2],'src/terrain.js')))
assert.notEqual(before,route)
const raw=gunzipSync(readFileSync(new URL('fixtures/saves/rose-v3.json.gz',import.meta.url)))
const {s,realm}=JSON.parse(raw)
const sites=realm.nodes.map(n=>n.id===realm.active?s:n.sim)
assert.equal(sites.length,7)
const jobs=sites.map(n=>{
  const start=n.home
  const goal=n.foods.find(f=>before(n,start,f).length>1)
  assert.ok(goal)
  return {obstacles:n.obstacles,start,goal}
})
function measure(fn){
  const copies=structuredClone(jobs)
  // Start with an unrelated layout to exclude reuse across measurements.
  fn({obstacles:[{x:100,y:100,r:8}]},{x:30,y:100},{x:170,y:100})
  const t=process.cpuUsage()
  const paths=copies.map(n=>fn(n,n.start,n.goal))
  const {user,system}=process.cpuUsage(t)
  return {paths,ms:(user+system)/1000}
}
const original=[],candidate=[]
for(let i=0;i<12;i++){
  const [a,b]=i%2?[measure(route),measure(before)].reverse():[measure(before),measure(route)]
  assert.deepEqual(b.paths,a.paths)
  if(i>=3){
    original.push(a.ms)
    candidate.push(b.ms)
  }
}
const median=values=>values.toSorted((a,b)=>a-b)[4]
console.log({node:process.version,sites:sites.length,trials:original.length,
  medianCpuMs:{original:median(original),candidate:median(candidate)}})
