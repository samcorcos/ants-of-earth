// On a three-nest save, compare taking Willow Creek to leaving it to kin.
import {readFileSync,writeFileSync} from 'node:fs'
import {advance,launch,order,site,visit,workers} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {cost} from '../src/lineage.js'
const [file,prefix,limit='2400',pair]=process.argv.slice(2)
const {realm:w,s}=JSON.parse(readFileSync(file))
site(w).sim=s
function run(w,t){
  for(let i=0;i<t*30;i++){
    const s=site(w).sim
    step(s);recordHistory(s);advance(w,1/30)
  }
}
function save(w,path){
  const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
  writeFileSync(path+'.json',JSON.stringify({realm:{...w,nodes},s:site(w).sim,scents:true,muted:true}))
}
visit(w,'house')
console.log(order(w,'split','garden'))
for(let i=0;i<=300&&!site(w,'garden').intent;i++)run(w,1)
console.log(site(w,'garden').intent,w.time)
if(!site(w,'garden').intent)throw Error('No independent branch prepared a flight')
save(w,prefix+'-before')
for(const plan of pair?['kin','back','release','race']:['kin','race','dry']){
  const b=structuredClone(w)
  if(!['kin','back'].includes(plan))console.log(launch(b,'creek',plan==='dry'?0:1))
  for(let i=0;!site(b,'creek').sim&&i<120;i++)run(b,1)
  const creek=site(b,'creek')
  if(!creek.sim)throw Error('Willow Creek not settled')
  if(plan==='back'){
    console.log(order(b,'steward','creek'))
    visit(b,'home')
    if(creek.owner!=='us')throw Error('Switch failed')
  }
  if(plan==='release'){
    console.log(order(b,'split','creek'))
    if(creek.owner!=='kin')throw Error('Release failed')
  }
  save(b,prefix+'-'+plan+'-landing')
  for(let t=0;t<+limit;t+=60){
    run(b,60)
    const n=site(b,'creek'),s=n.sim
    if(!s)continue
    if(t===60||t%600===540||n.owner==='wild'){
      console.log(JSON.stringify({plan,elapsed:t+60,owner:n.owner,parent:n.parent,upkeep:cost(s.lineage.genes.climate,n.id),workers:workers(s),sugar:s.sugar,protein:s.protein,deliveries:s.stats.delivered,lost:s.stats.lost,territory:b.nodes.filter(a=>a.owner===n.owner).map(a=>a.id)}))
      if(n.owner==='wild')break
    }
  }
  save(b,prefix+'-'+plan)
}
