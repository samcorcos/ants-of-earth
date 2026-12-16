import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,cost,order,site} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {inherit} from '../src/lineage.js'
import {kinFlightStep,kinWarning} from '../src/kin-flight.js'
import {kinHTML} from '../src/kin-trade.js'
import {redPlan} from '../src/red-flight.js'
import {redRegionHTML,settleRed,contestRed} from '../src/red-region.js'

function grown(seed){
  const s=createGame(seed)
  for(let i=0;i<5;i++)worker(s)
  Object.assign(s,{rooms:1,sugar:22,protein:8})
  s.stats.fed=5
  return s
}

function simultaneous(){
  const w=campaign(grown(42)),a=site(w),n=site(w,'house'),target=site(w,'creek'),red=site(w,'garden')
  w.lessons={network:true}
  Object.assign(n,{owner:'us',sim:grown(17)})
  n.sim.habitat=n.id
  n.sim.lineage=inherit(a.sim.lineage,n.id,'sun',73)
  order(w,'split',n.id)
  Object.assign(red,{owner:'red',stores:10,defense:5})
  const s=settleRed(w,red)
  while(s.ants.length<6)worker(s,true)
  redPlan(red,target)
  kinFlightStep(w,n,cost,assert.fail,()=>{})
  assert.equal(n.intent.to,target.id)
  return {w,a,n,target,red,alert:()=>kinWarning(w,target),offer:()=>kinHTML(w,a,n,(_id,text)=>text,cost)}
}

test('kin and Atlas name the same Red preparation without leaking the takeoff clock or a private route',()=>{
  const {w,a,red,target,alert,offer}=simultaneous()
  assert.match(redRegionHTML(red),/Stockpiling for a queen to Willow Creek/)
  const warning=alert(),menu=offer()
  assert.match(warning.status,/Red preparing/)
  for(const text of [warning.detail,menu])assert.match(text,/Red at Rose Garden.*before takeoff/)
  assert.match(warning.actions,/inspectSite:house/)
  assert.match(warning.actions,/inspectSite:garden/)
  assert.doesNotMatch(warning.actions,/inspectSite:creek/)
  Object.assign(red.redNest.rival.flight,{cache:{x:2000,y:600},due:13})
  red.redNest.rival.protein=0
  const snapshot=structuredClone(w)
  assert.deepEqual(alert(),warning)
  assert.equal(offer(),menu)
  assert.deepEqual(w,snapshot)
  delete red.redNest.rival.flight
  redPlan(a,target)
  assert.doesNotMatch(alert().status+alert().detail+offer(),/Red/)
})

test('withdraw the race cue on loss of territory, loss of access, another destination or actual launch',()=>{
  const {w,a,red,target,alert,offer}=simultaneous()
  const absent=()=>{
    const warning=alert()
    assert.doesNotMatch(warning.status+warning.detail+offer(),/Red/)
    assert.doesNotMatch(warning.actions,/inspectSite:garden/)
  }
  w.lessons.network=false
  absent()
  const far=site(w,'desert')
  far.owner='red'
  Object.defineProperty(far,'redNest',{get:()=>assert.fail('private outpost'),configurable:true})
  absent()
  delete far.redNest
  far.owner='wild'
  w.lessons.network=true
  redPlan(red,a)
  absent()
  redPlan(red,target)
  red.owner='wild'
  absent()
  red.owner='red'
  assert.match(alert().status,/Red preparing/)
  w.trips.push({kind:'red',from:red.id,to:target.id,duration:65,start:w.time,progress:0})
  assert.equal(alert(),undefined)
  assert.doesNotMatch(offer(),/Queen for Willow Creek|Red/)
})

test('a contest that fails to take the site still stops preparation immediately',()=>{
  const {w,red,alert,offer}=simultaneous()
  assert.match(alert().actions,/inspectSite:garden/)
  contestRed(red,false,3,w)
  assert.equal(red.owner,'red')
  assert.doesNotMatch(redRegionHTML(red),/Stockpiling/)
  assert.match(redRegionHTML(red),/Flights, raids and repairs halted/)
  assert.doesNotMatch(alert().detail+alert().status+offer(),/Red/)
  assert.doesNotMatch(alert().actions,/inspectSite:garden/)
})
