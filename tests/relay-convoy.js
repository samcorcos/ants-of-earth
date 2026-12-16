// node tests/relay-convoy.js [Oak-860.json]
// Buy the same entrance defenses and send the same queen, leaving three
// sugar. Can Oak pack its first shipment when the daughter lands?
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {site,workers,order,launch} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {satelliteOrder} from '../src/satellite.js'
import {opening,restore,tick} from './relay-yard.js'
import {dist} from '../src/terrain.js'

const raw=process.argv[2]?readFileSync(process.argv[2]):opening(860)
function send(choice,number=1){
  const w=restore(raw),s=site(w).sim,start=w.tick,now=()=>+((w.tick-start)/30).toFixed(2)
  const garden=site(w,'garden'),a=s.ants.find(b=>!b.rival&&b.number===number)
  const previous=a.role,losses=s.stats.lost
  for(let i=0;i<3;i++)assert.match(order(w,'defend','home'),/posted a defense/)
  assert.match(launch(w,'garden',0),/Queen/)
  assert.equal(s.sugar,3)
  const mark=choice==='short'?{x:1690,y:1072}:{x:1750,y:1062}
  command(s,{type:'trail',id:17,points:[mark]})
  if(choice==='focus')command(s,{type:'assign',id:17})
  if(!['ordinary','focus'].includes(choice))assert.match(satelliteOrder(s,'17-at-1'),/#04 picks fruit · #03 hauls/)
  if(choice==='guard')command(s,{type:'role',id:a.id,role:'guard'})
  if(choice==='hold')command(s,{type:'move',x:1718,y:1116})
  const row={choice,number},r=s.satellite
  let dry=0,near=0
  for(let i=0;i<95*30;i++){
    if(i===39*30){
      if(choice==='hold'&&!a.auto)command(s,{type:'auto'})
      if(choice==='guard')command(s,{type:'role',id:a.id,role:previous})
    }
    // Use the first affordable departure, not a favorable handpicked time.
    if(garden.owner==='us'&&!row.sent&&s.sugar>=7){
      const before=s.sugar
      assert.match(order(w,'supply','garden'),/Six sugar traveling/)
      row.sent=now()
      row.cost=before-s.sugar
    }
    tick(w)
    if(!s.sugar)dry++
    if(s.satellite&&r.loads.length&&!a.inside&&a.task!=='flee'&&dist(a,mark)<110)near++
    if(row.sent&&!row.arrived&&!w.trips.some(t=>t.kind==='supply'&&t.to==='garden')){
      row.arrived=now()
      row.supplied=garden.sim.sugar
    }
    if(i===65*30-1)row.gardenAt65=garden.sim.sugar
  }
  Object.assign(row,{near:+(near/30).toFixed(2),dry:+(dry/30).toFixed(2),stolen:r?.stolen,
    sugar:s.sugar,redSugar:s.rival.sugar,workers:workers(s),losses:s.stats.lost-losses})
  console.log(JSON.stringify(row))
  assert.ok(row.sent<row.arrived&&row.supplied>=6)
  assert.equal(row.cost,6)
  return row
}
const ordinary=send('ordinary'),focus=send('focus'),leave=send('leave'),hold=send('hold'),short=send('short')
const [leader,scout,escort]=[1,2,6].map(n=>send('guard',n))
assert.ok(ordinary.arrived<short.arrived&&short.arrived<hold.arrived&&hold.arrived<leader.arrived)
assert.ok(ordinary.gardenAt65>hold.gardenAt65)
assert.ok(!ordinary.dry&&focus.dry>0&&leader.dry>0&&escort.dry>0)
assert.ok(leave.stolen&&!hold.stolen&&!short.stolen)
assert.ok([leader,scout,escort].every(r=>r.near<hold.near&&r.stolen))
