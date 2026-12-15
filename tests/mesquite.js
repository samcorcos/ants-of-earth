// node tests/campaign-run.js guard --seed 42 --qualified --save /tmp/watch.json
// node tests/mesquite.js /tmp/watch.json [--drought]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advance,order,site,visit} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {endingOrder} from '../src/endings.js'
import {lineageOrder} from '../src/lineage.js'
const data=JSON.parse(readFileSync(process.argv[2])),base=data.realm
site(base).sim=data.s
const target=w=>site(w,'desert').sim
function play(w,seconds){
  let sightings=0
  const patch=target(w)
  for(let i=0;i<seconds*30;i++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
    const m=patch.mesquite
    if(i%30===29&&m?.report?.rival&&m.report.at===m.age)sightings++
  }
  return sightings
}
function assign(s){
  const a=s.ants.find(a=>!a.rival&&a.role==='general'&&!a.load)
  assert.ok(a)
  command(s,{type:'role',id:a.id,role:'guard'})
}
function summary(w,plan){
  const s=target(w),m=s.mesquite,r=m.rose
  console.log(w.seed,Math.round(w.time),plan,w.finale.status,m.held,m.loads,r.aphids,r.repelled,r.lost,s.sugar,s.stats.lost)
}
for(const policy of ['patrol','shelter','couriers']){
  const w=structuredClone(base)
  if(policy!=='patrol'){
    for(const id of ['home','house','garden']){
      visit(w,id)
      lineageOrder(site(w).sim,'shelter')
    }
  }
  endingOrder(w,'escort')
  if(policy==='couriers'){
    for(const [id,a,b] of [['home','house','garden'],['house','garden','creek'],['garden','house','creek']]){
      visit(w,id)
      order(w,'supply',a)
      order(w,'supply',b)
    }
  }
  play(w,120)
  console.log(policy,w.finale.status,w.finale.reason||w.finale.record)
}
let winner
console.log('Seed time plan outcome held loads aphids repelled eaten sugar workers-lost')
for(const plan of ['none','pick','one','pair','mixed']){
  const w=structuredClone(base)
  visit(w,'desert')
  const s=target(w)
  endingOrder(w,'guard')
  if(plan==='pair'){
    assign(s)
    endingOrder(w,'watch-2')
  }
  if(['one','mixed'].includes(plan))endingOrder(w,'watch-1')
  if(['mixed','pick'].includes(plan))endingOrder(w,'watch-harvest')
  play(w,120)
  summary(w,plan)
  if(plan==='none')assert.ok(!w.won)
  if(plan==='mixed')winner=w
}
assert.ok(winner.won)
if(process.argv.includes('--drought')){
  const now=Math.round(winner.time)
  play(winner,4500-now)
  summary(winner,'onset')
  const outcomes={}
  for(const plan of ['release','one','pair']){
    const w=structuredClone(winner),s=target(w)
    if(plan==='release')lineageOrder(s,'wood-watch-0')
    if(plan==='pair'){
      assign(s)
      lineageOrder(s,'wood-watch-2')
    }
    const observed=play(w,1020)
    summary(w,plan)
    console.log('Seconds with Red seen by the stem',observed)
    outcomes[plan]=s.stats.lost
  }
  assert.ok(outcomes.pair<outcomes.release)
}
