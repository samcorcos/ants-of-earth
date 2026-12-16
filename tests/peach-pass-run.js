import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {command} from '../src/sim.js'
import {blocked,site} from '../src/campaign.js'
import {dump,load} from '../src/save.js'
import {firstTripHTML,chooseTrip} from '../src/first-trip.js'
import {patchPlan} from '../src/patch-routes.js'
import {opened} from './east-peach-run.js'
import {play} from './shoreline-run.js'

export function restore(w){
  const nodes=w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)
  const x=dump({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true})
  const {s,realm}=load(x)
  site(realm).sim=s
  return realm
}

const time=s=>+s.time.toFixed(2)
const sister=(s,n)=>s.ants.find(a=>!a.rival&&a.number===n)
// Save only after a real load makes the option visible in Brood.
// Leave time to read it. Missing the handoff is an outcome too.
export function begin(before,path,order,wait=2){
  const w=structuredClone(before),s=site(w).sim,a=sister(s,1)
  const plan=patchPlan(s,a.id)
  command(s,{type:'trail',id:0,points:path==='east'?null:path==='direct'?[]:plan.bridge.waypoints})
  command(s,{type:'repeat',id:0})
  if(order==='focus')command(s,{type:'assign',id:0})
  assert.ok(play(w,45,()=>a.haul?.loads===1))
  const offer=time(s)
  const canTeach=firstTripHTML(s).includes('errand:0:repeat')
  play(w,wait)
  const chosen=time(s)
  if(order==='pass'&&firstTripHTML(s).includes('errand:0:repeat'))chooseTrip(s,0,true)
  return {w,offer,canTeach,chosen,passed:!!s.firstTrip?.repeat}
}

export function observe(w,end=630){
  const s=site(w).sim,first=sister(s,1),r={meals:[],born:[],stocks:{},gates:[]}
  let fed=s.stats.fed,issued=1,trip=0
  assert.ok(play(w,end,()=>{
    const t=time(s)
    if(s.issued>issued)r.born.push([t,issued=s.issued])
    const second=sister(s,2)
    if(second?.haul?.source===0)r.takes??=t
    if(second?.load&&second.source===0&&second.career.delivered===trip&&trip<2){
      r.gates.push([t,second.crumbs[0]?.x,second.path.at(-1)?.x])
      trip++
    }
    if(s.stats.fed>fed){
      r.meals.push([t,first.career.fed,second?.career.fed])
      fed=s.stats.fed
    }
    if(!s.foods[0].amount)r.gone??=t
    if(!r.flight&&w.unlocked&&!blocked(w,site(w,'garden')))r.flight=[t,s.sugar,s.protein]
    if(s.tick%900===0||s.tick===end*30)r.stocks[t]=[s.sugar,s.protein,s.issued,s.stats.delivered]
    return s.tick>=end*30
  }))
  return r
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [name='north',policy='trunk',routes='east',plans='focus,free,pass',wait=2,pause=0]=process.argv.slice(2)
  const before=opened(name,policy)
  play(before,Number(pause))
  for(const path of routes.split(','))for(const order of plans.split(',')){
    const {w,...start}=begin(before,path,order,Number(wait))
    console.log(name,policy,JSON.stringify({path,order,...start,...observe(restore(w))}))
  }
}
