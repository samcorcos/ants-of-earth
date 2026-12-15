// From an earned saved network, compare stationary, locally selected and
// deliberately maladapted queen lines. No free supplies or artificial deaths.
// node tests/queen-comparison.js /tmp/empire/results/73-pledge.json 4
import {readFileSync,writeFileSync} from 'node:fs'
import {advance,site,workers} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {successors,queenOrder} from '../src/queens.js'
import {cost} from '../src/lineage.js'

const [path,limit='2',save,policies='unchanged,local,mismatch']=process.argv.slice(2)
const input=readFileSync(path)
for(const policy of policies.split(',')){
  if(!['local','frugal','unchanged','mismatch'].includes(policy))throw new Error('Unknown queen policy')
  const {s,realm:w}=JSON.parse(input)
  site(w).sim=s
  const start=w.tick
  const scores=new Map(w.nodes.map(n=>[n.id,{hungry:0,min:workers(n.sim),old:n.sim.stats.lost}]))
  const quarter=900*30
  if(['local','frugal'].includes(policy))for(const n of w.nodes)queenOrder({...w,active:n.id},policy)
  for(let i=1;i<=Number(limit)*3600*30;i++){
    const active=site(w).sim
    step(active,1/30)
    advance(w,1/30)
    recordHistory(active)
    if(!site(w).sim||site(w).sim.over)break
    if(i%30)continue
    for(const n of w.nodes){
      const score=scores.get(n.id),sim=n.sim
      if(n.owner!=='us'){score.min=0;continue}
      if(!sim.sugar)score.hungry++
      score.min=Math.min(score.min,workers(sim))
      if(policy==='mismatch'&&sim.stats.fed-(sim.replacedAt||0)>=10&&workers(sim)>=4&&
        sim.sugar>=16&&sim.protein>=4&&!sim.climate?.closed){
        const option=successors(sim).sort((a,b)=>b.upkeep-a.upkeep)[0]
        queenOrder({...w,active:n.id},String(option.i))
      }
    }
    if(i%quarter===0){
      const summary=w.nodes.map(n=>{
        const b=scores.get(n.id),s=n.sim,l=s.lineage
        return {name:n.id,live:n.owner==='us',min:b.min,empty:b.hungry,lost:s.stats.lost-b.old,
          fed:s.stats.fed,queens:l.replacements||0,upkeep:cost(l.genes.climate,n.id),recognition:l.recognition,
          sugar:s.sugar,loads:s.stats.delivered,sires:l.family?.sires,search:l.search||'classic'}
      })
      console.log(JSON.stringify({policy,seed:w.seed,elapsed:(w.tick-start)/30,summary}))
      if(save&&i===quarter){
        const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
        writeFileSync(save+'-'+policy+'.json',JSON.stringify({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true}))
      }
    }
  }
}
