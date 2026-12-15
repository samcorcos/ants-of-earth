import {readFileSync} from 'node:fs'
import {advance,site,visit,order,workers} from '../src/campaign.js'
import {introduction,scentWarning} from '../src/estrangement.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {familiar} from '../src/scent.js'
const [path,limit,...choices]=process.argv.slice(2)
for(const choice of choices){
  const {realm:w,s}=JSON.parse(readFileSync(path))
  site(w).sim=s
  const a=site(w,'creek'),b=site(w,'desert')
  const start=w.tick, actions=[]
  let noticed,arrival,empty=0,low=0,crew=0
  for(let i=1;i<Number(limit)*30;i++){
    const current=site(w).sim
    step(current,1/30);recordHistory(current);advance(w,1/30)
    if(i%30)continue
    if(!noticed&&scentWarning(w)){
      noticed=Math.round(w.time)
      if(choice==='adopt'||choice==='dig')actions.push(introduction(w,w.encounters[0]))
      if(choice==='dig'){
        visit(w,b.id)
        actions.push(order(w,'plan',b.id))
      }
      if(choice==='split'){
        visit(w,a.id)
        actions.push(order(w,'split',b.id))
      }
    }
    if(b.sim.sugar<7)low++
    if(!b.sim.sugar)empty++
    if(familiar(a,b))arrival??=Math.round(w.time)
    crew=workers(b.sim)
    if(b.sim.over||a.sim.over)break
  }
  console.log(JSON.stringify({choice,elapsed:(w.tick-start)/30,noticed,arrival,empty,low,crew,status:b.owner,stock:b.sim.sugar,rooms:b.sim.rooms,
    missed:w.encounters?.find(r=>r.to===b.id)?.missed,actions}))
}
