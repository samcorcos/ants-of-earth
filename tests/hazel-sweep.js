// Optional longer trial. Exercise every 23rd site, the changed steady-sun
// winners, ambiguous crossings, and the canal and highway controls.
import assert from 'node:assert/strict'
import {windows} from '../src/cover.js'
import {createGame,step,command} from '../src/sim.js'
import {patchPlan} from '../src/patch-routes.js'
import {firstForecast} from '../src/first-patch.js'

const extra=new Set([1268,1326,1339,1391,1428,1443,1446,1490,1492,1498,1502,1602,1611,1747,2066,
  1269,1270,1321,1392,1436,1496,1550,1746,1897,1950,2011,2121])
let trials=0,losses=0,inexact=0,worst=0
for(const [index,p] of windows().entries()){
  if(index%23!==0&&!extra.has(p.seed-1800000000))continue
  const s=createGame(p.seed,'park')
  for(const age of [0,26,54,78]){
    while(s.tick<age*30)step(s)
    for(const repeat of [false,true])for(const bend of [false,true]){
      const r=structuredClone(s),f=r.foods[0],a=r.ants[0],choice=patchPlan(r,a.id)
      const plan=bend?choice.bridge:choice.direct
      const eta=firstForecast(r,f,plan,true,repeat).duration(plan)
      command(r,{type:'trail',id:0,points:plan.waypoints})
      command(r,{type:repeat?'repeat':'food',id:0})
      while(!r.stats.delivered&&r.tick<s.tick+90*30)step(r)
      trials++
      const seconds=(r.tick-s.tick)/30
      const note={seed:p.seed,age,repeat,bend,eta,seconds,reason:a.reason}
      if(!r.stats.delivered){
        console.log('lost',note)
        losses++
        continue
      }
      worst=Math.max(worst,Math.abs(seconds-eta))
      if(Math.abs(seconds-eta)>.51){
        console.log('inexact',note)
        inexact++
      }
    }
  }
}
console.log({trials,losses,inexact,worst})
assert.equal(losses+inexact,0)
