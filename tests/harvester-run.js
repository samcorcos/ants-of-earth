// Earn a populated seed colony first. Compare the same colony through heat
// under fixed demand. Never fabricate grain, supplies, worker count or heat.
import {mature} from '../src/mature.js'
import {campaign,site,advance,order,workers} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {lineageOrder} from '../src/lineage.js'
import {writeFileSync} from 'node:fs'

function watch(w,seconds){
  const s=site(w).sim
  let low=s.sugar,empty=0,held=0
  for(let i=0;i<seconds*30&&!s.over;i++){
    step(s);recordHistory(s);advance(w,1/30)
    if(i%30)continue
    low=Math.min(low,s.sugar)
    if(!s.sugar)empty++
    held+=s.ants.filter(a=>a.holding&&a.task==='idle').length
  }
  return {low,empty,held}
}
const [out,...args]=process.argv.slice(2)
const cool=args.includes('--cool')
for(const seed of args.filter(x=>x!=='--cool').map(Number)){
  const original=campaign(mature(seed).s,'seed'),s=site(original).sim
  command(s,{type:'assign',id:-1})
  if(s.reserve!==32)order(original,'reserve','home')
  // First full heat after the established start.
  if(!cool)watch(original,(210-Math.round(s.time)%960+960)%960)
  if(s.over)throw new Error('Colony lost before heat')
  const {sim,...home}=site(original)
  writeFileSync(out+'-'+seed+'.json',JSON.stringify({s,realm:{...original,nodes:[home,...original.nodes.slice(1)]},muted:true,scents:true}))
  for(const focus of [-1,...s.foods.filter(f=>f.amount&&f.seen&&f.kind==='sugar').slice(0,3).map(f=>f.id)]){
    for(const pace of [false,true]){
      const w=structuredClone(original),c=site(w).sim,old=c.stats.delivered
      if(pace)lineageOrder(c,'grain-pace')
      if(focus>=0)command(c,{type:'assign',id:focus})
      const result=watch(w,460)
      console.log(JSON.stringify({seed,focus,pace,at:Math.round(s.time),...result,sugar:c.sugar,protein:c.protein,reserve:c.lineage.economy.reserve,
        saved:Math.round((c.pulse?.saved||0)/75*10)/10,crew:workers(c),loads:c.stats.delivered-old}))
    }
  }
}
