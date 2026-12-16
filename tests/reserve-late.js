// At the same six-worker decision as --standing, try a fixed 12-sugar
// target. Resume Auto when the first 30 minutes end, or keep that target.
// The two touches required to select 12 use the same paused tick.
import assert from 'node:assert/strict'
import {step} from '../src/sim.js'
import {order,workers} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'

function continueYard(s,controller,stop){
  const decide=controller(s,'auto')
  let empty=0,field=0,prior=s.stats.delivered
  while(s.tick<stop*30&&!s.over){
    if(s.tick%30===0){
      decide(s.tick/30)
      if(!s.sugar)empty++
      for(const a of s.ants)if(!a.rival&&!a.inside)field++
    }
    step(s)
    recordHistory(s)
  }
  return {sugar:s.sugar,protein:s.protein,empty,field,delivered:s.stats.delivered,
    gained:s.stats.delivered-prior,workers:workers(s),lost:s.stats.lost,
    alive:!s.over,summer:!!s.history.won,known:s.foods.filter(f=>f.seen&&f.kind==='sugar').reduce((sum,f)=>sum+f.amount,0)}
}
export function reserveLate(start,controller){
  const control=structuredClone(start),fixed=structuredClone(start)
  const at=s=>({active:'home',nodes:[{id:'home',sim:s}]})
  order(at(fixed),'reserve')
  order(at(fixed),'reserve')
  assert.equal(fixed.reserve,12)
  const advance=(s,end)=>continueYard(s,controller,end)
  const first={auto:advance(control,1800),fixed:advance(fixed,1800)}
  const resume=structuredClone(fixed)
  order(at(resume),'autoReserve')
  assert.equal(resume.reserve,undefined)
  return {mode:start.mode,seed:start.seed,at:start.tick/30,first,
    auto:advance(control,2700),fixed:advance(fixed,2700),resume:advance(resume,2700)}
}
