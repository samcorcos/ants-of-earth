// Pass the earned seven-nest seed 73 pledge save and a destination for the
// browser checkpoint. No edits to workers, stores, terrain or climate.
import {visit,order,site,advance} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {readiness} from '../src/migration.js'
import {recordHistory} from '../src/history.js'
import {sharedPair,harvestOrder} from '../src/harvest.js'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const d=JSON.parse(readFileSync(process.argv[2])),w=d.realm
site(w).sim=d.s
assert.equal(visit(w,'creek'),true)
function tick(w){
  const s=site(w).sim
  step(s)
  recordHistory(s)
  advance(w,1/30)
}
const n=site(w),s=n.sim,a=site(w,'desert')
command(s,{type:'dig'})
for(let i=0;i<30*600&&!sharedPair(s);i++){
  tick(w)
  if(i%30)continue
  if(!s.incoming&&!s.ants.some(b=>b.origin)&&!readiness(a,n,1)){
    console.log(i/30,order({...w,active:a.id},'move1',n.id))
    command(s,{type:'auto'})
  }
  const f=s.foods.find(f=>f.seen&&f.kind==='sugar'&&f.amount>=2)
  if(f&&s.focus!==f.id&&s.ants.some(b=>b.origin))command(s,{type:'assign',id:f.id})
}
const {host,guest,f}=sharedPair(s)
console.log(f.name,f.id+1,host.fruitRun,guest.fruitRun)
const nodes=w.nodes.map(b=>b===n?{...b,sim:undefined}:b)
writeFileSync(process.argv[3],JSON.stringify({...d,s,realm:{...w,nodes}}))

for(const reserve of [false,true]){
  const branch=structuredClone(w),b=site(branch).sim
  if(reserve)console.log(harvestOrder(branch,'invite'))
  command(b,{type:'dig'})
  for(let i=0;i<30*180;i++)tick(branch)
  console.log({reserve,guests:b.ants.filter(a=>a.origin).length,eggs:b.brood.length,sugar:b.sugar,
    donorSugar:site(branch,'desert').sim.sugar,log:branch.log.filter(e=>e.time>=w.time&&e.id==='creek').map(e=>e.text)})
}
