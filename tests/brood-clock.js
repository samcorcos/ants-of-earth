// node tests/brood-clock.js /tmp/rose73-71400.json garden /tmp/grub 3600
import {readFileSync,writeFileSync} from 'node:fs'
import {site,order,advance,workers,visit} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {searchOrder} from '../src/search.js'
import {broodAlert} from '../src/brood-relief.js'
const [file,id,prefix,limit='600']=process.argv.slice(2)
const data=JSON.parse(readFileSync(file))
const w=data.realm||data.w
if(data.s)site(w).sim=data.s
function run(w){
  for(let i=0;i<30;i++){
    const s=site(w).sim
    step(s);advance(w,1/30);recordHistory(s)
  }
}
function save(w,path){
  const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
  writeFileSync(path+'.json',JSON.stringify({realm:{...w,nodes},s:site(w).sim,scents:true,muted:true}))
}
const target=site(w,id)
for(let t=0;t<600&&!broodAlert(w,target,false);t++)run(w)
const warning=broodAlert(w,target,true)
console.log(file,Math.round(w.time),warning)
if(!warning)process.exit(0)
save(w,prefix+'-before')
for(const plan of ['wait','dispatch','fan','both','inspect','fan-home']){
  const b=structuredClone(w),n=site(b,id),s=n.sim,start=s.stats.fed
  if(['dispatch','both'].includes(plan)){
    const from=warning.actions.match(/feedBrood:\w+:(\w+)/)?.[1]
    if(!from)continue
    console.log(order(b,'feedBrood',id,from))
  }
  if(plan==='inspect')visit(b,id)
  if(['fan','both','fan-home'].includes(plan)){
    visit(b,id)
    searchOrder(s,'fan')
    if(plan==='fan-home')visit(b,w.active)
  }
  let elapsed=0,empty=0,first=null,low=workers(s)
  for(;elapsed<Number(limit)&&n.owner==='us';elapsed++){
    run(b)
    if(!s.protein&&s.larvae)empty++
    if(first===null&&s.stats.fed>start)first=elapsed+1
    low=Math.min(low,workers(s))
  }
  console.log(JSON.stringify({plan,elapsed,empty,first,low,owner:n.owner,fed:s.stats.fed-start,workers:workers(s)}))
  save(b,prefix+'-'+plan)
}
