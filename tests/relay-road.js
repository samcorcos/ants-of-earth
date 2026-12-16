// node tests/rose-spillover.js --save /tmp/crossing.json
// node tests/relay-road.js /tmp/crossing.json
// Activate one Road ledger as a receipt control. No finale or qualification.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {load} from '../src/save.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {satelliteOrder} from '../src/satellite.js'
import {startRoad} from '../src/living-road.js'
import {run} from './scout-agreement.js'

const raw=readFileSync(process.argv[2])
for(const stop of [false,true]){
  const {s,realm:w}=load(raw),n=site(w)
  n.sim=s
  const start=w.tick,time=()=>+((w.tick-start)/30).toFixed(2)
  const row={tick:start,stop,timeline:[]}
  startRoad({start:w.time,attempt:1},[n])
  command(s,{type:'trail',id:17,points:[{x:1240,y:1020}]})
  command(s,{type:'repeat',id:17})
  run(w,3)
  row.assignment=satelliteOrder(s,'17')
  const r=s.satellite
  assert.equal(r?.source,17)
  const picker=s.ants.find(b=>b.id===r.outer),porter=s.ants.find(b=>b.id===r.inner)
  for(let i=3*30;i<58*30;i++){
    if(i===34*30){
      assert.ok(porter.load&&!r.loads.length)
      if(stop)satelliteOrder(s,'stop')
    }
    const before=s.ants.filter(b=>!b.rival).map(b=>[b,b.load,b.source,b.career.delivered])
    run(w,1/30)
    for(const [b,from,source,delivered] of before){
      if(!from&&b.load&&b.source===17){
        const cache=s.satellite===r&&b===porter
        row.timeline.push([time(),b.number,cache?'take at cache':'pick at patch'])
        assert.equal(b.tripRecord.pickup!=null,!cache)
      }
      if(from&&!b.load&&source===17){
        const stored=b.career.delivered>delivered
        row.timeline.push([time(),b.number,stored?'pay':b===picker?'leave at cache':'loss'])
      }
    }
    const leader=s.road.patches[17]
    if(!row.lead&&leader?.leader)row.lead=[time(),leader.number]
    if(!row.shared&&s.road.shared)row.shared=[time(),s.road.shared]
  }
  Object.assign(row,{passed:r.passed,sugar:s.sugar,plum:s.foods[17].amount})
  console.log(JSON.stringify(row))
  assert.ok(row.lead)
  assert.equal(!!row.shared,stop)
  if(stop)assert.equal(row.shared[1],'Plum #18 · #1 then #'+picker.number)
}
