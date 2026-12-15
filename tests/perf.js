// node tests/perf.js earned.json [sim seconds=600] [1|8|both] [warm-up seconds=120]
// 60 Hz nominal frames. No display, input, audio, save I/O or frame pacing.
// Use the same Node version, fixture and warm-up to compare different checkouts.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {advance,site,ours} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'

const [file,duration='600',speed='both',warmup='120']=process.argv.slice(2)
assert.ok(file&&['1','8','both'].includes(speed),'Provide a campaign save, duration and 1, 8 or both')
const seconds=Number(duration),warm=Number(warmup)
assert.ok(Number.isInteger(seconds)&&seconds>0&&Number.isInteger(warm)&&warm>=0)
const save=readFileSync(file,'utf8')
const hash=value=>createHash('sha256').update(value).digest('hex')
const report=rate=>{
  const {s,realm:w}=JSON.parse(save)
  site(w).sim=s
  function replay(count){
    let carry=0,left=30*count
    while(left){
      carry+=rate
      while(left&&carry>=2){
        const active=site(w).sim
        if(active.over)throw Error('No active nest at '+w.time)
        step(active,1/30)
        recordHistory(active)
        advance(w,1/30)
        carry-=2
        left--
      }
    }
  }
  replay(warm)
  const start=w.tick,sites=ours(w).length,ants=ours(w).reduce((k,n)=>k+n.sim.ants.length,0)
  const cpu=process.cpuUsage(),clock=performance.now()
  replay(seconds)
  const wall=performance.now()-clock,{user,system}=process.cpuUsage(cpu)
  assert.equal(w.tick-start,seconds*30,'Unexpected campaign fast-forward')
  const ms=(user+system)/1000
  const result={node:process.version,fixture:hash(save),rate,warm,seconds,sites,ants,living:ours(w).length,
    cpuMs:Math.round(ms),wallMs:Math.round(wall),simSecondsPerCPU:+(seconds*1000/ms).toFixed(2),
    cpuMsPerFrame:+(ms*rate/(60*seconds)).toFixed(4),digest:hash(JSON.stringify(w))}
  console.log(JSON.stringify(result))
  return result.digest
}
if(speed==='both')assert.equal(report(1),report(8),'Frame batching changed simulation')
else report(Number(speed))
