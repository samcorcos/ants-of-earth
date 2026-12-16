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
  assert.equal(a.role,'guard')
  return a.number
}
// A newly qualified branch can still have only three Generalists. Check
// the actual order before attributing any outcome to a Guard on duty.
function post(w,s,size){
  const request=()=>w.won?lineageOrder(s,'wood-watch-'+size):endingOrder(w,'watch-'+size)
  const before=s.mesquite.posts
  let reply=request()
  while(reply.startsWith('Assign another Guard')){
    assert.equal(s.mesquite.posts,before)
    console.log('Declined',size,reply,'· assigning worker',assign(s))
    reply=request()
  }
  assert.match(reply,/sent to the mesquite/)
  assert.equal(s.mesquite.posts,size)
  console.log(reply)
}
function summary(w,plan){
  const s=target(w),m=s.mesquite,r=m.rose
  console.log(w.seed,Math.round(w.time),plan,w.finale.status,m.held,m.loads,r.aphids,r.repelled,r.lost,s.sugar,s.stats.lost)
}
for(const policy of ['patrol','shelter','couriers','jam']){
  const w=structuredClone(base)
  if(policy!=='patrol'){
    for(const id of ['home','house','garden']){
      visit(w,id)
      const s=site(w).sim
      lineageOrder(s,'shelter')
      if(policy==='jam'&&id==='house'&&s.foods[0].seen&&s.foods[0].amount){
        command(s,{type:'assign',id:0})
        assert.equal(s.focus,0)
      }
    }
  }
  endingOrder(w,'escort')
  assert.equal(w.finale?.status,'running')
  if(policy==='couriers'){
    const before=w.trips.length
    for(const [id,a,b] of [['home','house','garden'],['house','garden','creek'],['garden','house','creek']]){
      visit(w,id)
      for(const to of [a,b]){
        const old=w.trips.length,reply=order(w,'supply',to)
        if(w.trips.length===old)console.log('Declined',id,to,reply)
      }
    }
    console.log('Convoys dispatched',w.trips.length-before,'of 6')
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
  assert.equal(w.finale?.status,'running')
  if(plan==='pair')post(w,s,2)
  if(['one','mixed'].includes(plan))post(w,s,1)
  const harvest=['mixed','pick'].includes(plan)
  if(harvest)endingOrder(w,'watch-harvest')
  assert.equal(!!s.mesquite.thin,harvest)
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
    if(plan==='pair')post(w,s,2)
    assert.equal(s.mesquite.posts,{release:0,one:1,pair:2}[plan])
    const observed=play(w,1020)
    summary(w,plan)
    console.log('Seconds with Red seen by the stem',observed)
    outcomes[plan]=s.stats.lost
  }
  assert.ok(outcomes.pair<outcomes.release)
}
