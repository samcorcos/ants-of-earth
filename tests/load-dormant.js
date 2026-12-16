// node tests/load-dormant.js /path/to/trusted/prior/server [seed] [hours] [pairs]
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as current from '../server/region.js'

const [source,seedText='72',hoursText='24',pairText='1']=process.argv.slice(2)
const seed=Number(seedText),hours=Number(hoursText),pairs=Number(pairText)
assert(source&&Number.isInteger(seed)&&Number.isInteger(hours)&&hours>0&&hours<=24&&Number.isInteger(pairs)&&pairs>0)
const prior=await import(pathToFileURL(resolve(source,'region.js')))
const hash=w=>createHash('sha256').update(JSON.stringify(w)).digest('hex')
const initial=JSON.stringify(prior.createRegion(seed))
assert.equal(JSON.stringify(current.createRegion(seed)),initial)
const make=api=>({api,w:JSON.parse(initial),thread:0,cpu:0,wall:0})
const ms=v=>(v.user+v.system)/1000
const totals=run=>[run.thread,run.cpu,run.wall].map(Math.round)
function hour(run){
  const hashes=[]
  for(let i=0;i<30;i++){
    const wall=performance.now(),cpu=process.cpuUsage(),thread=process.threadCpuUsage()
    run.api.advance(run.w,120)
    run.thread+=ms(process.threadCpuUsage(thread))
    run.cpu+=ms(process.cpuUsage(cpu))
    run.wall+=performance.now()-wall
    hashes.push(hash(run.w))
  }
  return hashes
}
function join({api,w}){
  const p=api.register(w)
  const joined=hash(w)
  const initial=hash(api.snapshot(w,p,'home'))
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])api.apply(w,p,{type:'yard',action})
  const preview=api.snapshot(w,p,'home')
  const to=preview.me.landing?.id??preview.nodes.find(n=>!n.owner).id
  api.apply(w,p,{type:'found',to})
  api.advance(w,60)
  return {joined,initial,to,world:hash(w),home:hash(api.snapshot(w,p,'home'))}
}
console.log(JSON.stringify({seed,hours,pairs,node:process.version,units:['thread ms','process ms','wall ms']}))
for(let pair=1;pair<=pairs;pair++){
  const a=make(prior),b=make(current)
  for(let i=1;i<=hours;i++){
    const [first,second]=(pair+i)%2?[b,a]:[a,b]
    const checks=hour(first)
    assert.deepEqual(hour(second),checks,'120-second replay slices up to hour '+i)
    console.log(JSON.stringify({pair,through:i,prior:totals(a),current:totals(b),world:checks.at(-1).slice(0,16)}))
  }
  const result=join(a)
  assert.deepEqual(join(b),result)
  console.log(JSON.stringify({pair,...result}))
}
