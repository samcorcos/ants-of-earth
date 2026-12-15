// node tests/red-strategy-run.js [seed] [--save /tmp/flank.json]
// Play an earned campaign to the first changed approach, then compare
// four responses starting with the identical approaching Red party.
import {writeFileSync} from 'node:fs'
import {mature} from '../src/mature.js'
import {campaign,site,advance,order,launch} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {groupOrder} from '../src/groups.js'
import {distressQueue,respond} from '../src/distress.js'
import assert from 'node:assert/strict'

const seed=Number(process.argv[2])||42
const w=campaign(mature(seed).s),s=site(w).sim,start=w.time
function run(world,seconds){
  for(let i=0;i<seconds*30;i++){
    step(site(world).sim)
    advance(world,1/30)
  }
}
order(w,'reserve','home')
let first
for(let sec=0;sec<2000&&!s.over;sec++){
  if(sec===150)command(s,{type:'move',x:1400,y:1530})
  if(sec===170){
    groupOrder(s,'size-4')
    console.log(groupOrder(s,'rally'),s.group?.anchor)
  }
  run(w,1)
  if(!first&&w.trips.some(t=>t.kind==='red')){
    first=true
    const late=structuredClone(w),flight=late.trips.find(t=>t.kind==='red')
    run(late,10)
    console.log('+10s after Red took off',launch(late,flight.to,0))
    run(late,42)
    console.log('Race winner',site(late,flight.to).owner)
  }
  if(w.trips.find(t=>t.flank))break
}
const notice=distressQueue(w).find(a=>a.kind==='raid')
assert.ok(notice?.status.includes('NW flank'))
console.log(seed,Math.round(w.time-start)+'s',notice.status)
const save=process.argv.indexOf('--save')
if(save!==-1){
  const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
  writeFileSync(process.argv[save+1],JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true}))
}
for(const tactic of ['repeat','stay','post','gate']){
  const world=JSON.parse(JSON.stringify(w)),state=site(world).sim
  // Repeat is the historical baseline. Only the departure bearing changes.
  if(tactic==='repeat')world.trips.find(t=>t.flank).side='SE'
  if(tactic==='post')console.log(respond(world,'post','home'))
  run(world,26)
  if(tactic==='gate'){
    groupOrder(state,'dismiss')
    console.log(groupOrder(state,'gate'))
  }
  run(world,20)
  console.log(tactic,world.log.findLast(e=>/scattered Red|Guards repelled Red|Red took/.test(e.text))?.text,
    'sugar',state.sugar,'workers lost',state.stats.lost)
}
