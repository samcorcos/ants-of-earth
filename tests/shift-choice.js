// node tests/shift-choice.js [--fixture | --survey]
// Use Show everything to choose a Scout before Worker 02 emerges. No edits
// to the workers, food, nursing, rival, time or reserve during any branch.
import {pathToFileURL} from 'node:url'
import {campaign,site,workers} from '../src/campaign.js'
import {command,createGame} from '../src/sim.js'
import {openingChoice,openingHTML,openingOrder} from '../src/opening.js'
import {repeatBlock} from '../src/haul.js'
import {run,snapshot} from './scout-agreement.js'

function click(s,f){
  command(s,f.seen?{type:'repeat',id:f.id}:{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
}

export function earnShift(seed=77,yard='lean',species='trail'){
  const s=createGame(seed,yard),w=campaign(s,species),a=s.ants[0]
  click(s,s.foods[0])
  let phase=0
  for(let t=0;t<=280&&!s.over;t++){
    if(!phase&&a.career.delivered===1&&a.task==='deposit'){
      command(s,{type:'dig',queue:true})
      phase++
    }
    if(phase===1&&a.career.dug===1){
      click(s,s.foods[1])
      phase++
    }
    if(phase===2&&a.source===1&&a.load==='protein'&&a.task==='home'){
      command(s,{type:'role',id:a.id,role:'scout'})
      phase++
    }
    if(phase===3&&t>=180){
      const choice=openingChoice(s)
      if(choice?.a.number===2){
        openingOrder(s,'carrier-'+choice.a.id+'-'+choice.fruit.id,command)
        phase++
      }
    }
    const o=s.opening
    if(phase===4&&o.active&&t-o.start>=45-1e-6){
      const b=s.ants.find(b=>b.id===o.id)
      if(b?.load==='sugar'&&b.source===o.fruit&&openingHTML(s).includes('opening:extend-'))return w
    }
    run(w,1)
  }
}

export function choose(s,policy){
  const o=s.opening
  const key=o.id+'-'+o.fruit
  if(policy==='extend')return openingOrder(s,'extend-'+key,command)
  if(policy==='handoff')return openingOrder(s,'swap-'+key+'-'+s.player,command)
  if(policy==='both')command(s,{type:'repeat',id:o.fruit})
}

function compare(w,policy){
  const s=site(w).sim,scout=s.ants.find(a=>a.id===s.player),o=s.opening
  const b=s.ants.find(a=>a.id===o.id),fruit=s.foods[o.fruit],fed=s.stats.fed
  if(['handoff','both'].includes(policy)&&!openingHTML(s).includes('opening:swap-'))
    return {policy,blocked:repeatBlock(s,scout,fruit)||scout.task}
  const message=choose(s,policy)
  if((policy==='extend'&&!b.haul)||(['handoff','both'].includes(policy)&&!scout.haul))
    throw Error(message||'No route started')
  let firstMeal=null,empty=0
  for(let t=Math.round(s.time);t<600&&!s.over;t++){
    run(w,1)
    if(s.stats.fed>fed)firstMeal??=t+1
    if(!s.sugar)empty++
  }
  return {policy,sugar:s.sugar,protein:s.protein,workers:workers(s),firstMeal,
    fed:s.stats.fed-fed,finds:scout.career.finds,delivered:s.stats.delivered,lost:s.stats.lost,empty}
}

function survey(){
  const yards=[[77,'lean','trail'],[314159,'lean','seed'],[42,'lean','guard'],[73,'lean','fungus'],
    [314159,'oak','guard'],[77,'oak','fungus'],[42,'oak','trail'],[42,'crossing','seed']]
  for(const [seed,yard,species] of process.argv.includes('--survey')?yards:yards.slice(0,1)){
    const w=earnShift(seed,yard,species)
    const s=w&&site(w).sim
    console.log(JSON.stringify({seed,yard,species,choice:s?Math.round(s.time):null,
      sugar:s?.sugar,larvae:s?.larvae,loads:s?.foods[s.opening.fruit].amount}))
    if(w)console.table(['short','extend','handoff','both'].map(policy=>compare(structuredClone(w),policy)))
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.includes('--fixture'))process.stdout.write(snapshot(earnShift()))
  else survey()
}
