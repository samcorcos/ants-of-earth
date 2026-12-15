// Earn the midgame option in the first two nests using ordinary commands.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mature} from './mature.js'
import {advance,campaign,launch,order,ours,site,visit} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {lineageOrder} from '../src/lineage.js'
import {describePath} from '../src/fungus-path.js'
import {choosePath} from '../src/paths.js'

export function train(save,branch,verbose=false){
  const w=campaign(structuredClone(save.s),'fungus')
  choosePath(w,branch)
  const p=w.path
  assert.equal(p.id,branch)
  const paired=branch==='terrace'
  const staff=paired?2:1
  const home=site(w)
  const target=site(w,'house')
  console.log(branch,launch(w,'house',0))
  let current=''
  for(let t=0;t<1050&&!p.completed;t++){
    if(t%5===0){
      const n=paired?(target.owner==='us'&&t%10===0?target:home):!home.sim.lineage.economy.starter?home:target
      if(n.owner==='us'){
        visit(w,n.id)
        const s=n.sim,e=s.lineage.economy
        const crew=s.ants.filter(a=>!a.rival&&!a.visiting)
        if(crew.length>=2&&s.reserve!==32)order(w,'reserve',n.id)
        if(crew.length>staff&&crew.filter(a=>a.role==='nurse').length<staff){
          const trainee=crew.find(a=>a.role==='general'&&a.id!==s.player)
          if(trainee)command(s,{type:'role',id:trainee.id,role:'nurse'})
        }
        if(paired){
          if(!(n.id==='home'?e.intact:e.terrace)&&!e.deep&&e.garden>=3)lineageOrder(s,'bed-start')
        }else{
          const worker=crew.find(a=>a.id===s.player)
          if(e.clippings?.ready||e.starter){
            if(!worker.auto)command(s,{type:'auto'})
          }else if(!worker.load&&(!['forage','tunnel','home'].includes(worker.task)||worker.auto)){
            const fruit=s.foods.filter(f=>f.kind==='sugar'&&f.name!=='Honeydew'&&f.amount&&f.seen&&f.id!==e.clippings?.source)
            const d=f=>Math.hypot(s.home.x-f.x,s.home.y-f.y)
            const patch=fruit.sort((a,b)=>d(a)-d(b))[0]
            if(patch)command(s,{type:'food',id:patch.id})
            else if(!worker.auto)command(s,{type:'auto'})
          }
        }
      }
    }
    for(let j=0;j<30;j++){
      const s=site(w).sim
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
    const hint=describePath(w,p)
    if(verbose&&hint!==current)console.log(t,current=hint)
  }
  assert.ok(p.completed,'Expected '+branch+' to be earned')
  console.log(branch,Math.round(p.completed-p.started),...ours(w).map(n=>n.sim.lineage.economy[paired?'terrace':'starter']))
  return w
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const save=mature(42)
  for(const branch of ['terrace','cuttings'])train(save,branch,true)
}
