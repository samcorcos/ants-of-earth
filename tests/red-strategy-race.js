// node tests/red-strategy-race.js [--save /tmp/red-flight.json]
// Win the first race by leaving ten seconds after Red. At the next
// opportunity compare a prepared launch, a reactive one and holding back.
import {mature} from '../src/mature.js'
import {campaign,site,advance,launch,order,blocked} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

function run(w,seconds){
  for(let i=0;i<seconds*30;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}
function wait(w,until){
  for(let i=0;i<500&&!until();i++)run(w,1)
  assert.ok(until())
}
const flight=w=>w.trips.find(t=>t.kind==='red')
for(const seed of [42,73,1234,12,13,15]){
  const w=campaign(mature(seed).s),start=w.time
  order(w,'reserve','home')
  wait(w,()=>flight(w))
  run(w,10)
  assert.match(launch(w,'garden',0),/flight/)
  run(w,42)
  assert.equal(site(w,'garden').owner,'us')
  assert.ok(site(w).sim.rival.raceUntil)
  const early=structuredClone(w)
  wait(early,()=>!blocked(early,site(early,'house')))
  assert.match(launch(early,'house',0),/flight/)
  run(early,40)
  assert.equal(site(early,'house').owner,'us')
  wait(w,()=>flight(w))
  const next=flight(w)
  const save=process.argv.indexOf('--save')
  if(seed===73&&save!==-1){
    const s=site(w).sim,nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
    writeFileSync(process.argv[save+1],JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true}))
  }
  const stock=site(w).sim.rival.sugar
  const held=structuredClone(w)
  run(held,52)
  run(w,10)
  assert.match(launch(w,'house',0),/flight/)
  run(w,42)
  assert.equal(site(w,'house').owner,next.fast?'red':'us')
  console.log(seed,'+'+Math.round(next.start-start)+'s',next.duration+'s flight',
    stock+' left at Red','early',site(early,'house').owner,
    'late',site(w,'house').owner,'sugar late/held',site(w).sim.sugar,site(held).sim.sugar)
}
