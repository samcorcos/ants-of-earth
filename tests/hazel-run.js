// One real hauler, then a second decision after her first deposit.
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {patchPlan,patchRoutes} from '../src/patch-routes.js'
import {firstForecast} from '../src/first-patch.js'
import {startShaft} from '../src/entrances.js'

function until(s,done){
  const deadline=s.tick+100*30
  while(!done()&&s.tick<deadline)step(s)
  assert.ok(done(),'timed out at '+s.time)
}

export function first(seed,start,rim,dig=false){
  let s=createGame(seed,'park')
  if(dig){
    command(s,{type:'dig'})
    until(s,()=>s.rooms===1)
    command(s,{type:'exit'})
    until(s,()=>!s.ants[0].inside)
  }
  until(s,()=>s.tick===start*30)
  const f=s.foods[0],p=patchPlan(s,s.player),plan=rim?p.bridge:p.direct
  const estimate=firstForecast(s,f,plan,true,true)
  const expected=rim?p.first.bridge:p.first.direct
  assert.equal(estimate.duration(plan),expected)
  assert.ok(estimate.detail.includes('~'+expected+'s'))
  command(s,{type:'trail',id:f.id,points:plan.waypoints})
  command(s,{type:'repeat',id:f.id})
  until(s,()=>s.tick===start*30+196)
  s=JSON.parse(JSON.stringify(s))
  until(s,()=>s.ants[0].haul?.loads===1)
  assert.ok(Math.abs(s.time-start-expected)<.6)
  return s
}

export function next(start,order,build=false){
  const s=structuredClone(start),a=s.ants[0]
  if(order==='auto'){
    command(s,{type:'releaseHaul',id:a.id})
    command(s,{type:'trail',id:0,points:null})
    command(s,{type:'assign',id:0})
  }else if(order!=='keep'){
    command(s,{type:'trail',id:0,points:order==='direct'?[]:patchRoutes(s.seed).way})
  }
  until(s,()=>a.task==='forage')
  const out=a.reason
  until(s,()=>a.load)
  const back=a.reason
  until(s,()=>s.stats.delivered===2)
  const seconds=s.time-start.time
  if(!build)return {seconds,out,back}
  assert.equal(startShaft(s),'')
  assert.equal(s.sugar,6)
  command(s,{type:'shaft'})
  until(s,()=>a.task==='shaft')
  until(s,()=>a.task!=='shaft')
  return {seconds,finished:s.time,open:!!s.shaft,sugar:s.sugar}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const i of [1391,1446,1502,1611]){
    const seed=1800000000+i
    for(const age of [0,55,60]){
      const direct=first(seed,age,false),rim=first(seed,age,true)
      console.log(i,age,'first',direct.time-age,rim.time-age)
      if(age===60)continue
      for(const order of ['keep','auto','direct']){
        console.log(i,age,order,JSON.stringify(next(rim,order)))
      }
    }
  }
  for(const [i,age] of [[1391,63],[1446,61],[1502,59]]){
    const s=first(1800000000+i,age,false,true)
    for(const order of ['keep','auto','rim']){
      console.log(i,age,order,JSON.stringify(next(s,order,true)))
    }
  }
}
