// node tests/load-settlement.js /path/to/trusted/earlier/server [seed] [hours] [profiles] [pairs]
// The driver replays one common synthetic opening, alternating who goes first
// each simulated hour. View checks, hashing and setup are outside the timers.
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as candidate from '../server/region.js'
import {startWorkers,startCarriers} from './resume-opening.js'

const [path,seedText='42',hoursText='24',profilesText='256',pairsText='1']=process.argv.slice(2)
const pairs=Number(pairsText)
assert(Number.isInteger(pairs)&&pairs>=1)
const seed=Number(seedText),hours=Number(hoursText),profiles=Number(profilesText)
assert(path&&Number.isInteger(seed))
assert(Number.isInteger(hours)&&hours>=1&&hours<=24)
assert(Number.isInteger(profiles)&&profiles>=4&&profiles<=256)
const prior=await import(pathToFileURL(resolve(path,'region.js')))
const hash=w=>createHash('sha256').update(JSON.stringify(w)).digest('hex')
const w=prior.createRegion(seed)
const players=[]
for(let i=0;i<profiles;i++)players.push(prior.register(w))
for(const p of players){
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])prior.apply(w,p,{type:'yard',action})
  prior.apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
  prior.apply(w,p,{type:'outpost',enabled:true})
}
startWorkers(w)
startCarriers(w)
const initial=JSON.stringify(w)
console.log(JSON.stringify({seed,profiles,opening:hash(w),tick:w.tick,sites:w.nodes.length}))
const make=rules=>({rules,world:JSON.parse(initial),cpu:0,wall:0})
function time(run){
  const start=performance.now(),cpu=process.cpuUsage()
  // Mirror the server's cooperative simulation slices.
  for(let i=0;i<30;i++)run.rules.advance(run.world,120)
  const {user,system}=process.cpuUsage(cpu)
  const elapsed=performance.now()-start
  run.cpu+=user+system
  run.wall+=elapsed
  return [Math.round((user+system)/1000),Math.round(elapsed)]
}
function view(run,id){
  return run.rules.snapshot(run.world,run.world.players[id-1],'home')
}
for(let pair=1;pair<=pairs;pair++){
  const a=make(prior),b=make(candidate)
  for(let hour=1;hour<=hours;hour++){
    const [first,second]=(hour+pair)%2===0?[a,b]:[b,a]
    const one=time(first),two=time(second)
    const world=hash(a.world)
    assert.equal(hash(b.world),world,'world at hour '+hour)
    const sample=players[(hour-1)%profiles].id
    assert.equal(hash(view(a,sample)),hash(view(b,sample)))
    console.log(JSON.stringify({pair,hour,prior:(hour+pair)%2===0?one:two,candidate:(hour+pair)%2===0?two:one,world}))
  }
  for(const {id} of players)assert.equal(hash(view(a,id)),hash(view(b,id)),'home for '+id)
  const totals=run=>[Math.round(run.cpu/1000),Math.round(run.wall)]
  console.log(JSON.stringify({pair,prior:totals(a),candidate:totals(b),views:profiles,home:hash(view(a,players[0].id)),tick:a.world.tick}))
}
