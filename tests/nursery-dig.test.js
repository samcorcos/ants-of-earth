import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,command} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {load,dump} from '../src/save.js'
import {eggWindow} from '../src/brood.js'
import {chamberGoal} from '../src/early-nursery.js'
import {routeReport} from '../src/haul.js'
import {nestTargets} from '../src/nest.js'

const queue=s=>command(s,{type:'dig',queue:true})
const meal=s=>command(s,{type:'feed',queue:true,resume:true})
const ant=s=>s.ants[0]
function until(s,yes,seconds=90){
  for(let i=0;i<seconds*30&&!yes(ant(s));i++)step(s)
  assert.ok(yes(ant(s)),s.time+' · '+ant(s).task+' · '+yes)
}
function fresh(){
  const s=createGame(42),f=s.foods[1]
  campaign(s,'trail')
  command(s,{type:'move',scentId:f.id,x:f.x,y:f.y,repeat:true})
  until(s,a=>a.load==='protein')
  meal(s)
  return s
}
function restore(s){
  const realm=campaign(s,'trail')
  delete site(realm).sim
  return load(dump({s,realm})).s
}

test('the worker can add the first dig on her way to feed, return to the moth and empty it',()=>{
  for(const at of ['home','deposit','tunnel','feed']){
    const start=fresh()
    until(start,a=>a.task===at&&(at!=='tunnel'||a.job==='feed')&&(!['deposit','feed'].includes(at)||a.progress>.4))
    const before=ant(start).progress
    queue(start)
    assert.equal(ant(start).progress,before)
    assert.equal(eggWindow(start).dig,'After feeding')
    assert.match(routeReport(start),/Dig queued/)
    assert.equal(chamberGoal(start,ant(start))[2],'dig')
    assert.match(nestTargets(start,1366,768).find(t=>t.type==='dig').title,/Skip dig/)
    const s=restore(start)
    assert.equal(ant(s).haul.digOnce,true)
    until(s,a=>a.task==='dig'&&a.progress>.2)
    assert.equal(ant(s).career.fed,1)
    assert.equal(s.stats.delivered,1)
    assert.equal(s.rooms,0)
    const progress=ant(s).progress,sugar=s.sugar
    queue(s)
    assert.equal(ant(s).progress,progress)
    assert.equal(ant(s).haul.source,1)
    until(s,()=>s.rooms===1)
    assert.equal(s.sugar,sugar-1)
    assert.ok(s.time<40)
    until(s,()=>s.stats.delivered===3)
    assert.equal(s.foods[1].amount,0)
    assert.equal(s.protein,2)
    assert.equal(s.rooms,1)
    assert.equal(ant(s).career.dug,1)
    assert.equal(ant(s).career.fed,1)
    assert.equal(ant(s).haul.loads,3)
  }
})
test('the nursery stop and first dig can be skipped independently and nothing is prepaid',()=>{
  for(const skip of ['meal','dig','both','starved','already dug','stop']){
    const s=fresh(),a=ant(s)
    queue(s)
    if(skip==='meal'||skip==='both')meal(s)
    if(skip==='dig'||skip==='both')queue(s)
    if(skip==='stop'){
      command(s,{type:'cancel'})
      assert.equal(a.haul,undefined)
      until(s,()=>s.time>=55)
      assert.equal(a.career.fed+a.career.dug,0)
      continue
    }
    const feed=skip!=='meal'&&skip!=='both'
    if(feed)until(s,b=>b.task==='feed')
    if(skip==='starved')s.sugar=0
    if(skip==='already dug')s.rooms=1
    until(s,b=>b.career.delivered===2)
    assert.equal(a.career.fed,+feed)
    assert.equal(a.career.dug,+(skip==='meal'))
    assert.equal(a.haul.loads,2)
    assert.equal(a.haul.digOnce,undefined)
    assert.equal(a.haul.feedOnce,undefined)
  }
})
