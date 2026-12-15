// Wait for a real, reduced shipment between two descendants. No edited traits.
// node tests/estrangement.js /tmp/empire/results/73-pledge.json /tmp/kin73 10
import {readFileSync,writeFileSync} from 'node:fs'
import {advance,site,visit,order,workers} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {queenOrder} from '../src/queens.js'
import {cost} from '../src/lineage.js'
import {freeSpaces} from '../src/migration.js'

const [path,prefix,limit='10',policy='local']=process.argv.slice(2)
const data=JSON.parse(readFileSync(path))
const w=data.realm
site(w).sim=data.s
const start=w.tick
const own=()=>w.nodes.filter(n=>n.owner==='us')
const save=suffix=>writeFileSync(prefix+'-'+suffix+'.json',JSON.stringify({
  ...data,s:site(w).sim,realm:{...w,nodes:w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)}
}))
const summary=n=>{
  const s=n.sim,l=s.lineage
  return {id:n.id,workers:workers(s),open:freeSpaces(s),stock:s.sugar,gen:l.generation,upkeep:cost(l.genes.climate,n.id),scent:l.recognition}
}
if(policy==='local'){
  for(const n of own()){
    visit(w,n.id)
    queenOrder(w,'local')
  }
  visit(w,'home')
}
if(policy==='relay')for(const n of own()){
  if(n.id==='creek')continue
  visit(w,n.id)
  queenOrder(w,'local')
}
let trouble,counts=0,latest
for(let i=1;i<=Number(limit)*3600*30;i++){
  const active=site(w).sim
  step(active,1/30);recordHistory(active);advance(w,1/30)
  if(site(w).sim.over)break
  if(i%30!==0)continue
  for(const n of own()){
    const r=n.refusal
    if(!r||w.time-r.time>=1-1e-6)continue
    counts++
    if(!trouble){
      trouble=r
      save('first')
      console.log(JSON.stringify({at:Math.round(w.time),lost:r,to:n.id,first:summary(site(w,r.from)),second:summary(site(w,r.to))}))
    }
  }
  if(i%27000===0){
    console.log(JSON.stringify({elapsed:(w.tick-start)/30,counts,stock:own().map(n=>n.sim.sugar),scent:own().map(n=>n.sim.lineage.recognition)}))
  }
  if(!latest&&w.trips.some(t=>t.barrier)){
    latest=true
    save('before')
  }
}
save('end')
