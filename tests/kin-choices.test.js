import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,order,cost,blocked,visit,launch} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {kinFlightStep,kinWarning} from '../src/kin-flight.js'
import {kinHTML} from '../src/kin-trade.js'
import {inherit,kinMate,lineageOrder,lineageHTML} from '../src/lineage.js'

function grown(seed){
  const s=createGame(seed)
  for(let i=0;i<5;i++)worker(s)
  Object.assign(s,{rooms:1,sugar:30,protein:8})
  s.stats.fed=5
  return s
}
function home(mode='open'){
  const w=campaign(grown(42),'seed')
  const a=site(w),n=site(w,'garden'),target=site(w,'creek')
  const s=grown(73)
  Object.assign(n,{owner:'us',sim:s})
  site(w,'house').owner='red'
  s.habitat=n.id
  s.lineage=inherit(a.sim.lineage,n.id,'sun',73)
  lineageOrder(s,mode)
  order(w,'split',n.id)
  kinFlightStep(w,n,cost,assert.fail,(_w,text,id)=>{
    assert.equal(id,n.id)
    assert.match(text,/departure in 45s/)
  })
  assert.equal(n.intent.to,target.id)
  return {w,a,n,target}
}
const label=(act,text)=>text
const offer=({w,a,n})=>kinHTML(w,a,n,label,cost)

test('the next independent mate uses the same forecast as the corridor choice without rolling a daughter',()=>{
  for(const mode of ['open','close']){
    const {w,n,target}=home(mode)
    const frozen=structuredClone(w)
    const html=lineageHTML(n.sim,[target])
    assert.match(html,/Open · Canopy walkers/)
    assert.match(html,/Isolated · Local · cooler/)
    const {fit,index}=kinMate(n.sim,target.id)
    assert.ok(html.includes('<strong>'+(mode==='open'?'Open':'Isolated')+' · '+fit.name+'</strong>'))
    const warning=kinWarning(w,target)
    assert.ok(warning.detail.includes(fit.name))
    assert.ok(offer({w,n,a:site(w)}).includes(fit.name))
    assert.deepEqual(w,frozen)
    w.time=n.intent.at
    let chosen
    kinFlightStep(w,n,cost,(_w,_a,b,i)=>{chosen=i;assert.equal(b,target)},()=>{})
    assert.equal(chosen,index)
  }
})

test('an alert recommends a race only when a living managed nest could start one',()=>{
  const {w,target}=home()
  const alert=()=>kinWarning(w,target)
  assert.match(alert().detail,/None of your nests/)
  assert.match(alert().actions,/inspectSite:garden/)
  assert.doesNotMatch(alert().actions,/Compare flights/)
  const house=site(w,'house')
  Object.assign(house,{owner:'us',sim:grown(88)})
  assert.equal(blocked({...w,active:house.id},target),'')
  assert.match(alert().detail,/from Pantry Lane/)
  assert.match(alert().actions,/inspectSite:creek/)
  assert.match(alert().actions,/Flight via Pantry Lane/)
  w.active='house'
  assert.match(alert().actions,/Compare flights/)
  w.active='home'
  house.sim.sugar=0
  assert.match(alert().detail,/None of your nests/)
  house.sim.sugar=30
  house.ready=100
  assert.match(alert().detail,/None of your nests/)
  house.ready=0
  house.sim.over=true
  assert.match(alert().detail,/None of your nests/)
})

test('the queen warning survives traffic and cannot promise a late or unaffordable reunion',()=>{
  const world=home('close')
  const {w,a,n}=world
  assert.match(offer(world),/Reunite now/)
  a.sim.sugar=11
  assert.doesNotMatch(offer(world),/Reunite now/)
  a.sim.sugar=12
  n.intent.at=w.time+24
  assert.doesNotMatch(offer(world),/Reunite now/)
  n.intent.at=w.time+25
  assert.match(offer(world),/Reunite now/)
  assert.match(order(w,'reunite',n.id),/Reunion party/)
  assert.match(offer(world),/Reunion due before departure/)
  n.intent.at=w.time+24
  assert.match(offer(world),/Reunion due after departure/)
  const busy=home()
  order(busy.w,'exchange',busy.n.id)
  assert.match(offer(busy),/Queen for Willow Creek/)
  assert.match(offer(busy),/Exchange on the trail/)
  assert.doesNotMatch(offer(busy),/Reunite now/)
})

test('launching a competing queen clears reunion advice while the atlas is still paused',()=>{
  const {w,n,target}=home()
  const house=site(w,'house')
  Object.assign(house,{owner:'us',sim:grown(88)})
  house.sim.lineage=inherit(site(w).sim.lineage,house.id,'sun',88)
  house.sim.habitat=house.id
  assert.ok(visit(w,house.id))
  assert.match(launch(w,target.id,0),/Queen in flight/)
  assert.equal(kinWarning(w,target),undefined)
  assert.doesNotMatch(offer({w,n,a:house}),/Queen for Willow Creek|Reunite now/)
})

test('the border plum can still beat kin when four workers cannot launch a regular flight',()=>{
  const {w,a,n,target}=home()
  const house=site(w,'house')
  house.owner='wild'
  target.owner='red'
  kinFlightStep(w,n,cost,assert.fail,()=>{})
  assert.equal(n.intent.to,house.id)
  a.sim.ants=a.sim.ants.filter(b=>b.rival||b.number<=4)
  assert.match(blocked(w,house),/six workers/)
  assert.match(kinWarning(w,house).detail,/None of your nests/)
  a.sim.border={food:17,view:{marks:3},ours:{strength:3}}
  assert.match(kinWarning(w,house).detail,/border plum shortcut/)
  assert.match(launch(w,house.id,2,true),/Queen in flight/)
  assert.equal(kinWarning(w,house),undefined)
})
