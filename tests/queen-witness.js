// Trace the first transition in a real, earned network. Compare to the
// initial emergency and the closest later evidence of changed consumption.
// node tests/queen-witness.js /tmp/empire/results/73-pledge.json forest
import {readFileSync,writeFileSync} from 'node:fs'
import {advance,site,workers} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {queenOrder} from '../src/queens.js'
import {climateLoad} from '../src/lineage.js'
import {frameCost} from '../src/descent.js'
const [path,id='forest',prefix]=process.argv.slice(2)
const data=JSON.parse(readFileSync(path))
const w=data.realm
site(w).sim=data.s
const n=site(w,id)
for(const target of w.nodes)queenOrder({...w,active:target.id},'local')
const save=suffix=>prefix&&writeFileSync(prefix+'-'+suffix+'.json',JSON.stringify({
  ...data,s:site(w).sim,realm:{...w,nodes:w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)}
}))
let last='',switched=false
for(let i=1;i<=7200*30;i++){
  const active=site(w).sim
  step(active,1/30);advance(w,1/30);recordHistory(active)
  if(i%30)continue
  if(n.owner!=='us'||!n.sim||n.sim.over)break
  const s=n.sim,l=s.lineage
  const crew=s.ants.filter(a=>!a.rival&&!a.visiting)
  const signature=crew.map(a=>a.number+'g'+(a.career?.inherited?.generation??l.generation)).join(',')
  const key=[s.sugar===0,l.generation,signature].join('/')
  if(last===key)continue
  console.log(Math.round(w.time),n.id,l.generation,s.sugar,signature,climateLoad(s,workers(s)).toFixed(2),frameCost(s.ants).toFixed(2))
  if(l.replacements&&!switched){save('accession');switched=true}
  if(l.replacements&&crew.some(a=>!a.career.inherited)&&crew.some(a=>a.career.inherited))save('mixed')
  last=key
}
