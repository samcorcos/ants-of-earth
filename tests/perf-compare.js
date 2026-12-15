// node tests/perf-compare.js BASELINE_DIRECTORY save.json [seconds] [window] [warm]
// Alternate order each window. Both trees must be trusted local source.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const [base,file,duration='3600',chunk='600',initial='600']=process.argv.slice(2)
const seconds=Number(duration),window=Number(chunk),warm=Number(initial)
assert.ok(base&&file&&[seconds,window,warm].every(Number.isInteger)&&seconds>0&&window>0&&warm>=0)
const save=readFileSync(file,'utf8')
const hash=text=>createHash('sha256').update(text).digest('hex')
const root=new URL('../',import.meta.url)
const reference=pathToFileURL(resolve(base)+'/')
assert.notEqual(root.href,reference.href,'Compare against a separate frozen source tree')

async function trial(tree){
  const {advance,site,ours}=await import(new URL('src/campaign.js',tree))
  const {step}=await import(new URL('src/sim.js',tree))
  const {recordHistory}=await import(new URL('src/history.js',tree))
  const {s,realm:w}=JSON.parse(save)
  site(w).sim=s
  return n=>{
    const start=w.tick,clock=performance.now(),cpu=process.cpuUsage()
    for(let i=0;i<n*30;i++){
      const a=site(w).sim
      if(a.over)throw Error('No active colony at '+w.time)
      step(a,1/30)
      recordHistory(a)
      advance(w,1/30)
    }
    const {user,system}=process.cpuUsage(cpu)
    const wall=performance.now()-clock
    assert.equal(w.tick-start,n*30,'Unexpected campaign fast-forward')
    const patches=w.nodes.map(n=>n.sim||n.redNest)
    const knowledge=patches.map(a=>a&&[a.surveyed,a.rival.intel,a.ants.map(k=>[k.reports,k.sweep,k.searchSample])])
    return {ms:(user+system)/1000,wall,sites:ours(w).length,
      ants:patches.reduce((count,a)=>count+(a?.ants.length||0),0),
      world:hash(JSON.stringify(w)),knowledge:hash(JSON.stringify(knowledge))}
  }
}

const before=await trial(reference),after=await trial(root)
let baseline=0,candidate=0,wins=0,windows=0
function pair(elapsed,n,flip){
  const [a,b]=flip?[after(n),before(n)].reverse():[before(n),after(n)]
  assert.equal(a.knowledge,b.knowledge,'Knowledge mismatch at '+elapsed+'s')
  assert.equal(a.world,b.world,'Serialized campaign mismatch at '+elapsed+'s')
  if(elapsed){
    baseline+=a.ms
    candidate+=b.ms
    windows++
    if(a.ms>b.ms)wins++
  }
  console.log(JSON.stringify({elapsed,n,first:flip?'candidate':'baseline',sites:a.sites,ants:a.ants,
    beforeMs:a.ms,afterMs:b.ms,wallMs:Math.round(a.wall+b.wall),world:a.world,knowledge:a.knowledge}))
}

console.log(JSON.stringify({fixture:hash(save),node:process.version,seconds,window,warm}))
pair(0,warm,true)
for(let t=0;t<seconds;t+=window){
  const n=Math.min(window,seconds-t)
  pair(t+n,n,windows%2===0)
}
console.log(JSON.stringify({baselineMs:Math.round(baseline),candidateMs:Math.round(candidate),wins,windows,
  savedPercent:+(100*(1-candidate/baseline)).toFixed(2)}))
