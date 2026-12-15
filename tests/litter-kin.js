// Compare forest policies on the original +7,200s kin save from
// tests/kin-horizon.js. This calls habitat policy directly for a controlled
// counterfactual. A player cannot issue orders to independent kin.
import {readFileSync} from 'node:fs'
import {site,advance,workers} from '../src/campaign.js'
import {ecologyOrder} from '../src/ecology.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import assert from 'node:assert/strict'

const [, ,input,policy='ordinary']=process.argv
const {s:yard,realm:w}=JSON.parse(readFileSync(input))
site(w).sim=yard
const n=site(w,'forest'),s=n.sim,e=s.ecology,base={...s.stats},loss=e.loss
assert.ok(n.owner==='kin'&&!e.policy)
assert.ok(['ordinary','vent','sealed'].includes(policy))
if(policy!=='ordinary')ecologyOrder(s,'policy')
if(policy==='sealed')ecologyOrder(s,'policy')
const start=w.tick
let empty=0,dry=0,cleared=0,shelter
for(let frame=0;frame<1320*30&&!s.over&&n.owner==='kin';frame++){
  const active=site(w).sim
  step(active)
  recordHistory(active)
  advance(w,1/30)
  if(frame%30!==29)continue
  if(s.larvae&&!s.protein)empty++
  if(!s.sugar)dry++
  if(e.age%150===105&&e.vented===10)cleared++
  if(s.climateShelter)shelter??=7200+(w.tick-start)/30
}
console.log({policy,end:7200+(w.tick-start)/30,owner:n.owner,workers:workers(s),sugar:s.sugar,protein:s.protein,
  meals:s.stats.fed-base.fed,loss:e.loss-loss,dead:s.stats.lost-base.lost,empty,dry,cleared,shelter})
