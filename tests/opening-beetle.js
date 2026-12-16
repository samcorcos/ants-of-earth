// Run after node tests/opening-brood-run.js DIR. These saves have identical
// stores and a full nursery. The only discovered stocked patch is Beetle 3.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {advance,site,workers} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {ordersHTML} from '../src/orders.js'
import {load} from '../src/save.js'

const now=s=>Math.round(s.time*1000)/1000
function hunt(plan,dig,rejoin=false){
  const {s,realm:w}=load(readFileSync(join(process.argv[2],plan+'-300.json')))
  site(w).sim=s
  const f=s.foods[2]
  assert.ok(f.seen&&f.heavy&&f.amount===4)
  assert.deepEqual([s.sugar,s.protein,s.rooms,s.stats.delivered],[21,7,0,20])
  assert.equal(workers(s)+s.brood.length,s.capacity)
  const report={plan,dig,rejoin,crew:workers(s),deliveries:[],samples:{}}
  if(dig)command(s,{type:'dig',queue:true})
  assert.ok(ordersHTML(s,key=>key,undefined,w).includes('focus:2'))
  command(s,{type:'assign',id:2})
  for(let tick=1;tick<=90*30;tick++){
    const before=s.ants.filter(a=>!a.rival&&a.source===2&&a.load==='protein').map(a=>[a,a.career.delivered])
    step(s)
    recordHistory(s)
    advance(w,1/30)
    if(s.rooms&&!report.dug){
      report.dug=now(s)
      if(rejoin)command(s,{type:'auto'})
    }
    if(s.events.some(e=>e.time>300&&e.text.startsWith('Partner lost')))report.lostPair??=now(s)
    const pair=s.ants.filter(a=>!a.rival&&a.source===2&&a.load==='protein'&&a.pairedAt!=null)
    if(pair.length)report.lift??=[now(s),pair.map(a=>a.number)]
    for(const [a,count] of before)if(a.career.delivered>count)report.deliveries.push([now(s),a.number])
    if([30,45,60,90].includes(tick/30))report.samples[tick/30]={rooms:s.rooms,sugar:s.sugar,protein:s.protein,left:f.amount}
  }
  console.log(JSON.stringify(report))
  return report
}

const early=hunt('switch',true),late=hunt('late',true)
const rejoin=hunt('late',true,true),wait=hunt('sugar',true)
const three=hunt('switch',false),two=hunt('late',false)
assert.equal(early.dug,late.dug)
assert.deepEqual(early.lift[1],[2,3])
assert.ok(early.lift[0]<early.dug)
assert.ok(early.deliveries[0][0]<rejoin.deliveries[0][0])
assert.ok(rejoin.deliveries[0][0]<late.deliveries[0][0])
assert.equal(wait.deliveries.length,0)
for(const trial of [early,late,rejoin,three,two]){
  assert.equal(trial.lostPair,undefined)
  assert.equal(trial.deliveries.length,4)
}
