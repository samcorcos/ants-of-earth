// Prepare a normal campaign save at the earned decision. Turning points
// are disposable, so reloading is tested separately from the menu trial.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync,mkdirSync} from 'node:fs'
import {advance,site,visit,order,launch} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {queenOrder,successors} from '../src/queens.js'
import {invitations} from '../src/kin-males.js'
import {founders,cost} from '../src/lineage.js'
import {run,restore,snapshot} from './cultivar-run.js'

const folder=process.argv[2]
mkdirSync(folder,{recursive:true})
const original=restore(gunzipSync(readFileSync(new URL('../src/turns/rose.json.gz',import.meta.url))).toString())
assert.ok(visit(original,'creek'))
run(original,208)
assert.equal(site(original,'garden').owner,'wild')
order(original,'split','forest')
const decision=snapshot(original,'decision',folder)
for(const name of ['keep','valley','sierra','canopy']){
  const w=restore(decision),n=site(w),s=n.sim
  const sire=invitations(w,n,successors(s)[2]).find(o=>o.donor.id==='forest')
  const choice={valley:'2',sierra:sire.i,canopy:'1'}[name]
  if(choice)assert.match(queenOrder(w,choice),/generation 3/)
  const predicted=founders(s,'garden')[2].upkeep
  assert.match(launch(w,'garden',2),/Queen in flight/)
  const target=site(w,'garden')
  for(let tick=0;tick<36*30&&target.owner==='wild';tick++)run(w,1/30)
  assert.ok(visit(w,'garden'))
  const nest=target.sim,a=nest.ants[0],f=nest.foods[1]
  // Same savory scent and one pickup in each branch.
  command(nest,{type:'move',x:f.x,y:f.y,scentId:f.id})
  let selected=false,pickup
  for(let tick=0;tick<30*40&&!a.career.delivered;tick++){
    if(f.seen&&!selected&&!a.load){
      command(nest,{type:'food',id:f.id})
      selected=true
    }
    step(nest)
    recordHistory(nest)
    advance(w,1/30)
    if(a.load)pickup??=nest.time
  }
  assert.equal(a.career.delivered,1)
  console.log(name,{predicted,sampled:cost(nest.lineage.genes.climate,'garden'),
    size:a.career.frame.size,pickup:pickup.toFixed(2),stored:nest.time.toFixed(2)})
}
