// Keep the carrier moving. Both decisions happen while she is still out.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {campaign,site} from '../src/campaign.js'
import {createGame,command} from '../src/sim.js'
import {dump,load} from '../src/save.js'
import {patchPlan} from '../src/patch-routes.js'
import {firstForecast,shaftChoice} from '../src/first-patch.js'
import {play} from './shoreline-run.js'
import {lineageOrder} from '../src/lineage.js'

export const sites={north:[1800001391,63],south:[1800001446,61],canal:[1800001502,59]}
function until(w,ok){
  assert.ok(play(w,120,ok),'Timed out at '+w.time)
}
function pack(w){
  const nodes=w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)
  return dump({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true})
}
function unpack(w){
  const {s,realm}=load(pack(w))
  site(realm).sim=s
  return realm
}

export function approach(name,policy='mesh',delay=0){
  const [seed,age]=sites[name]
  const s=createGame(seed,'park'),w=campaign(s),a=s.ants[0]
  if(policy!=='trunk')lineageOrder(s,policy)
  assert.equal(s.lineage.economy.policy,policy)
  command(s,{type:'dig'})
  until(w,()=>s.rooms===1)
  command(s,{type:'exit'})
  until(w,()=>w.tick===(age+delay)*30)
  command(s,{type:'trail',id:0,points:[]})
  command(s,{type:'repeat',id:0})
  until(w,()=>a.load&&a.x<1450)
  return w
}

export function build(before,order,follow=false){
  const w=unpack(before),s=site(w).sim,a=s.ants[0],f=s.foods[0]
  const start=s.time,original=structuredClone(a.path)
  const p=patchPlan(s,a.id),plan=order==='rim'?p.bridge:p.direct
  const forecast=firstForecast(s,f,plan,false,false)
  const eta=forecast.duration(plan)
  assert.equal(shaftChoice(s,a)?.[0],'Choose the next trail')
  assert.equal(eta,order==='rim'?p.next.bridge:p.next.direct)
  assert.equal(p.first,undefined)
  if(order==='free'){
    command(s,{type:'releaseHaul',id:a.id})
    command(s,{type:'trail',id:0,points:null})
    command(s,{type:'assign',id:0})
  }else command(s,{type:'trail',id:0,points:plan.waypoints})
  assert.deepEqual(a.path,original)
  until(w,()=>s.stats.delivered===1)
  const first=s.time
  until(w,()=>a.load&&a.x<1450)
  const queued=s.time,cue=shaftChoice(s,a)?.[0]
  if(order==='defer')command(s,{type:'releaseHaul',id:a.id})
  else{
    command(s,{type:'shaft'})
    assert.equal(a.afterDrop?.type,'shaft')
    assert.equal(shaftChoice(s,a)?.[0],'East shaft queued')
  }
  until(w,()=>s.stats.delivered===2)
  const second=s.time
  if(order!=='free')assert.ok(Math.abs(second-start-eta)<.6,[order,second-start,eta].join(' '))
  if(order!=='defer'){
    until(w,()=>a.task==='shaft')
    until(w,()=>a.task!=='shaft')
  }
  const result={order,eta,cue,bonus:s.lineage.economy.bonus,start,first,queued,second,finished:s.time,opened:!!s.shaft,sugar:s.sugar,
    note:p.next.hint,tip:forecast.tip}
  if(!follow)return result

  // Same standing choices and no more intervention in any branch.
  command(s,{type:'trail',id:0,points:null})
  command(s,{type:'assign',id:0})
  if(!a.auto)command(s,{type:'auto'})
  let hungry=0,away
  const census=[]
  const arrived=play(w,210,()=>{
    if(s.tick>=300*30)return true
    if(!s.sugar)hungry++
    if(!a.inside&&a.task==='forage')away??=Math.round(a.x)
    if(s.tick%900===0&&s.tick>=180*30)census.push([s.tick/30,s.stats.delivered,s.sugar])
    return false
  })
  assert.ok(arrived)
  census.push([300,s.stats.delivered,s.sugar])
  return {...result,away,empty:hungry/30,census}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const pick=process.argv.indexOf('--fixture')
  const policy=process.argv.includes('--trunk')?'trunk':'mesh'
  if(pick>=0)process.stdout.write(pack(approach(process.argv[pick+1],policy)))
  else for(const name of Object.keys(sites)){
    if(process.argv.includes('--site')&&process.argv[process.argv.indexOf('--site')+1]!==name)continue
    const start=approach(name,policy)
    for(const order of ['direct','rim','free','defer']){
      const result=build(start,order,process.argv.includes('--follow'))
      console.log(name,JSON.stringify(result))
    }
  }
}
