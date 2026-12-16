import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign} from '../src/campaign.js'
import {command,createGame,step,worker} from '../src/sim.js'
import {fieldCard,openingChoice,openingHTML,openingOrder} from '../src/opening.js'

function run(s,seconds){
  for(let i=0;i<seconds*30;i++)step(s)
}
function earned(){
  const s=createGame(42)
  campaign(s)
  command(s,{type:'move',...s.foods[0]})
  run(s,5)
  command(s,{type:'food',id:0})
  run(s,206)
  const {a}=openingChoice(s)
  assert.equal(a.number,2)
  assert.ok(a.auto&&a.career.delivered)
  return s
}
function choose(s,role){
  const {a,fruit}=openingChoice(s)
  openingOrder(s,role+'-'+a.id+'-'+fruit.id,command)
  assert.equal(a.role,role)
  assert.equal(s.focus,-1)
  return a
}

test('one earned handoff produces different pantry and exploration outcomes',()=>{
  const scout=earned(),haul=structuredClone(scout)
  const a=choose(scout,'scout'),b=choose(haul,'carrier')
  for(const s of [scout,haul]){
    run(s,119)
    assert.equal(s.opening.active,true)
    run(s,1)
    assert.equal(s.opening.active,false)
    assert.equal(s.opening.reason,'Shift complete')
    assert.match(openingHTML(s),/Field report/)
    assert.equal(s.player,0)
    assert.equal(s.focus,-1)
  }
  assert.equal(a.role,'general')
  assert.equal(b.role,'general')
  assert.ok(scout.opening.finds>haul.opening.finds)
  assert.ok(haul.opening.loads>scout.opening.loads)
  assert.ok(haul.sugar>scout.sugar)
})

test('a later manual command or new role takes precedence over a shift',()=>{
  const s=earned()
  const a=choose(s,'scout')
  run(s,30)
  const saved=JSON.parse(JSON.stringify(s))
  command(s,{type:'role',id:a.id,role:'nurse'})
  step(s)
  assert.equal(a.role,'nurse')
  assert.equal(s.opening.active,false)
  command(saved,{type:'switch',id:a.id})
  step(saved)
  assert.equal(saved.ants.find(b=>b.id===a.id).auto,false)
  assert.equal(saved.opening.active,false)
})

test('quiet shifts remain in Orders and finish from game time alone',()=>{
  const s=earned()
  openingOrder(s,'hide',command)
  assert.match(openingHTML(s),/Scout/)
  choose(s,'carrier')
  openingOrder(s,'hide',command)
  run(s,40)
  const restored=JSON.parse(JSON.stringify(s))
  run(restored,80)
  assert.equal(restored.opening.hidden,true)
  assert.equal(restored.opening.active,false)
  assert.ok(restored.opening.loads>=1)
  assert.match(openingHTML(restored),/deliver/)
})

test('a stale click cannot reassign a worker or override an explicit focus',()=>{
  const s=earned()
  const {a,fruit}=openingChoice(s)
  command(s,{type:'assign',id:fruit.id})
  openingOrder(s,'scout-'+a.id+'-'+fruit.id,command)
  assert.equal(s.opening,undefined)
  assert.equal(a.role,'general')
  assert.equal(s.focus,fruit.id)
})

import {relocate,settle} from '../src/migration.js'
import {depart} from '../src/budding.js'
import {groupOrder} from '../src/groups.js'
import {ageWorkers} from '../src/cohorts.js'

function transfer(){
  const s=createGame()
  campaign(s,'guard')
  worker(s)
  worker(s)
  s.foods[0].seen=true
  return {s,a:choose(s,'scout')}
}

test('migration exports the standing duty, not a temporary scout assignment',()=>{
  const {s,a}=transfer()
  const from={sim:s,owner:'us',id:'home',name:'Oak Hollow'}
  const to={sim:createGame(77),owner:'us',id:'creek',name:'Willow Creek'}
  const trip=relocate(from,to,1)
  assert.equal(s.opening.active,false)
  assert.equal(trip.party[0].number,a.number)
  assert.equal(trip.party[0].role,'general')
  settle(from,to,{...trip,duration:40})
  assert.equal(to.sim.ants.at(-1).role,'general')
})

test('founding and group service retain the prior permanent duty',()=>{
  const {s,a}=transfer()
  const bud=depart(s,'Oak Hollow')
  assert.ok(bud.party.includes(a))
  assert.equal(a.role,'general')
  assert.equal(s.opening.active,false)
  const guard=transfer()
  groupOrder(guard.s,'follow')
  assert.equal(guard.s.opening.active,false)
  assert.equal(guard.a.role,'guard')
  groupOrder(guard.s,'dismiss')
  assert.equal(guard.a.role,'general')
})

test('a temporary assignment cannot create a permanent specialty vacancy',()=>{
  const {s,a}=transfer()
  a.career.life=0
  ageWorkers(s,()=>{},()=>{})
  assert.equal(s.opening.active,false)
  assert.ok(!s.vacancies?.includes('scout'))
})

test('confirming a short job as her permanent role survives expiry',()=>{
  const {s,a}=transfer()
  command(s,{type:'role',id:a.id,role:'scout'})
  assert.equal(s.opening.active,false)
  run(s,121)
  assert.equal(a.role,'scout')
})

test('a paired lift delays the choice, and the pantry warning shows her time commitment',()=>{
  const s=earned()
  const a=openingChoice(s).a
  Object.assign(a,{task:'waiting',load:null,source:2})
  assert.match(openingHTML(s),/partner at the beetle/)
  Object.assign(a,{task:'idle',source:-1})
  s.sugar=1
  assert.match(openingHTML(s),/s trip.+Stores may run out/)
  s.sugar=0
  assert.doesNotMatch(openingHTML(s),/data-act="opening:scout-/)
})

test('a chance to trace Red preserves the scout’s results, even before passing',()=>{
  const s=earned()
  const a=choose(s,'scout')
  run(s,120)
  s.track={trails:[],offer:{worker:1,cargo:'protein',born:s.time,mark:{x:a.x,y:a.y}}}
  const prior=JSON.stringify(s)
  const card=fieldCard(s)
  assert.match(card,/Red protein trail/)
  assert.match(card,/Field report · Worker 02/)
  assert.ok(card.includes(s.opening.finds+' new patch'))
  assert.equal(JSON.stringify(s),prior)
  openingOrder(s,'track-dismiss',command)
  assert.match(fieldCard(s),/Shift complete.*Sugar/)
  assert.doesNotMatch(fieldCard(s),/Red protein trail/)
  openingOrder(s,'hide',command)
  assert.equal(fieldCard(s),'')
  assert.match(openingHTML(s),/Field report/)
})
