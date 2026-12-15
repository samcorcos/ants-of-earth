// node tests/migrant-choice.js /tmp/cohort73-mixed.json /tmp/send-73
import {readFileSync,writeFileSync} from 'node:fs'
import {order,advance,site,visit} from '../src/campaign.js'
import {available,readiness} from '../src/migration.js'
import {step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {ageInfo} from '../src/cohorts.js'
import assert from 'node:assert/strict'

const [path,prefix]=process.argv.slice(2)
const input=JSON.parse(readFileSync(path))
const w=input.realm
site(w).sim=input.s
const save=(world,suffix)=>writeFileSync(prefix+suffix+'.json',JSON.stringify({
  ...input,s:site(world).sim,realm:{...world,nodes:world.nodes.map(n=>n.id===world.active?{...n,sim:undefined}:n)}
}))
function run(world,seconds){
  for(let i=0;i<seconds*30;i++){
    const s=site(world).sim
    step(s);advance(world,1/30);recordHistory(s)
  }
}
const destination=site(w,'creek'),source=site(w,'forest')
visit(w,'creek')
command(destination.sim,{type:'dig'})
for(let i=0;i<120&&readiness(source,destination,1);i++)run(w,1)
visit(w,'forest')
console.log(w.time,readiness(source,destination,1))
assert.equal(readiness(source,destination,1),'')
save(w,'-before')
const candidates=available(source.sim)
console.log(candidates.map(a=>[a.id,a.number,a.career.frame?.size,Math.floor(ageInfo(source.sim,a).left)]))
for(const pick of candidates){
  const branch=structuredClone(w),s=site(branch).sim
  console.log(order(branch,'chooseMigrant','creek',pick.id))
  const key=s.seed+'/'+pick.id
  run(branch,41)
  const d=site(branch,'creek').sim
  const migrant=d.ants.find(a=>a.career?.originKey===key)
  assert.ok(migrant)
  save(branch,'-arrival-'+pick.number)
  const start=migrant.career.delivered
  const initial=s.stats.delivered
  let lost=0,empty=0
  for(let i=0;i<900;i++){
    run(branch,1)
    if(!lost&&!d.ants.includes(migrant))lost=i+1
    if(!d.sugar)empty++
  }
  console.log({from:pick.number,to:migrant.number,lost,loads:migrant.career.delivered-start,
    donorLoads:s.stats.delivered-initial,store:d.sugar,empty,crew:d.ants.filter(a=>!a.rival).length})
}
