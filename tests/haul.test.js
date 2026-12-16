import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,step,command} from '../src/sim.js'
import {routeReport} from '../src/haul.js'
import {available} from '../src/migration.js'
import {muster} from '../src/foray.js'
import {groupOrder} from '../src/groups.js'
import {satelliteOrder} from '../src/satellite.js'
import {colonyHTML} from '../src/roles.js'

function until(s,done,seconds=65){
  for(let tick=0;tick<seconds*30&&!done();tick++)step(s)
  assert.ok(done(),String(done)+' at '+s.time+' · '+s.message)
}
const reload=s=>JSON.parse(JSON.stringify(s))
function pair(){
  const s=createGame(42),a=s.ants[0],b=worker(s)
  s.foods[0].seen=true
  command(s,{type:'repeat',id:0})
  command(s,{type:'switch',id:b.id})
  return {s,a,b}
}

test('a newly discovered peach repeats through a loaded save, counting deposits only',()=>{
  const s=createGame(42),a=s.ants[0],f=s.foods[0]
  command(s,{type:'repeat',id:0})
  assert.ok(!a.haul)
  command(s,{type:'move',x:f.x,y:f.y})
  until(s,()=>f.seen)
  command(s,{type:'repeat',id:0})
  until(s,()=>a.task==='deposit')
  assert.equal(a.haul.loads,0)
  for(const state of [s,reload(s)]){
    const carrier=state.ants[0]
    command(state,{type:'drop'})
    until(state,()=>carrier.haul?.loads===2)
    assert.equal(state.sugar,8)
    assert.equal(state.stats.delivered,2)
    assert.equal(state.foods[0].amount,f.max-2)
    assert.match(routeReport(state),/2 loads stored/)
  }
})

test('a temporary route neither replaces the standing job nor recruits other foragers',()=>{
  const s=createGame(42),a=s.ants[0]
  s.protein=1
  s.foods[0].seen=s.foods[1].seen=true
  s.foods[0].amount=2
  command(s,{type:'role',id:a.id,role:'nurse'})
  command(s,{type:'repeat',id:0})
  command(s,{type:'assign',id:1})
  assert.equal(s.focus,1)
  const roster=colonyHTML(s,x=>x,x=>x)
  assert.match(roster,/Repeat/)
  assert.match(roster,/0 can nurse/)
  until(s,()=>!a.haul)
  assert.equal(a.role,'nurse')
  assert.equal(s.stats.fed,0)
  assert.equal(s.lastHaul.loads,2)
  assert.equal(s.lastHaul.reason,'Patch empty')
  until(s,()=>s.stats.fed===1)
  assert.equal(a.career.delivered,2)
})

test('a new role supersedes Repeat without discarding the load on its way home',()=>{
  const {s,a}=pair()
  s.protein=1
  until(s,()=>a.load)
  command(s,{type:'role',id:a.id,role:'nurse'})
  assert.ok(!a.haul)
  assert.equal(s.lastHaul.reason,'Role changed')
  until(s,()=>s.stats.fed===1)
  assert.equal(a.career.delivered,1)
  assert.equal(a.career.fed,1)
})

test('following preserves Repeat, taking over and remote release both end it',()=>{
  const {s,a,b}=pair()
  const copy=reload(s)
  command(copy,{type:'releaseHaul',id:a.id})
  assert.equal(copy.player,b.id)
  assert.equal(copy.ants[0].haul,undefined)
  command(s,{type:'follow',id:a.id})
  until(s,()=>a.haul.loads===1)
  command(s,{type:'switch',id:a.id})
  assert.ok(!a.auto&&!a.haul)
  assert.equal(s.lastHaul.loads,1)
})

test('losing the controlled worker passes the camera to a live route without freezing it',()=>{
  const {s,a,b}=pair()
  s.sugar=0
  s.hungry=119.999
  step(s)
  assert.ok(!s.ants.includes(b))
  assert.equal(s.player,a.id)
  assert.equal(a.auto,true)
  until(s,()=>a.haul.loads>=2)
  assert.equal(s.stats.lost,1)
})

test('free worker searches respect Repeat during an unloaded outbound trip',()=>{
  const {s,a}=pair()
  assert.ok(!available(s).includes(a))
  command(s,{type:'help'})
  assert.equal(a.task,'forage')
  assert.match(groupOrder(s,'follow'),/Need a free/)
  const spare=worker(s)
  s.foods[0].taught=true
  assert.match(satelliteOrder(s,0),/Need two free/)
  spare.auto=false
  worker(s).auto=false
  s.sugar=6
  assert.equal(muster({sim:s,defense:0}).party.length,0)
  until(s,()=>a.haul.loads===2)
})

test('blocked patches do not replace a good route, and an alarm stops the next departure',()=>{
  const {s,a}=pair()
  s.foods[1].seen=s.foods[2].seen=true
  s.foods[1].alarm=90
  for(const id of [1,2]){
    command(s,{type:'follow',id:a.id})
    command(s,{type:'repeat',id})
    assert.equal(a.haul.source,0)
  }
  until(s,()=>a.load)
  s.foods[0].alarm=s.time+60
  until(s,()=>!a.haul)
  assert.equal(a.career.delivered,1)
  assert.equal(s.lastHaul.reason,'Alarm on the trail')
})

test('a tie on a return trip loses the cargo, never awarding a completed run',()=>{
  const {s,a}=pair()
  until(s,()=>a.load)
  const rival=s.ants.find(b=>b.rival)
  Object.assign(rival,{x:a.x,y:a.y,task:'idle',auto:false,inside:false})
  until(s,()=>a.task==='flee',1)
  assert.ok(!a.haul&&!a.load)
  assert.equal(s.lastHaul.loads,0)
  assert.equal(s.stats.delivered,0)
})

test('backtracking to the entrance starts a new lesson, even after two rejected beetles',()=>{
  const s=createGame(42),a=s.ants[0],moth=s.foods[1],beetle=s.foods[2]
  function follow(f){
    if(f.seen&&f.heavy)return command(s,{type:'food',id:f.id})
    command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
  }
  for(let i=0;i<2;i++){
    follow(beetle)
    until(s,()=>a.task==='waiting')
    command(s,{type:'move',x:s.home.x,y:s.home.y})
    until(s,()=>a.task==='idle')
    assert.equal(a.crumbs.length,1)
  }
  // Preserve the actual detour after the last return to the entrance.
  for(let i=0;i<32;i++){
    command(s,{type:'drive',dx:-1,dy:-1})
    step(s)
  }
  const turn={x:a.x,y:a.y}
  follow(moth)
  until(s,()=>a.load==='protein')
  assert.ok(moth.line.some(p=>Math.hypot(p.x-turn.x,p.y-turn.y)<.01))
  assert.ok(moth.line.every(p=>p.y<=s.home.y+1))
  until(s,()=>a.haul?.loads===1)
  until(s,()=>a.task==='forage')
  assert.ok(a.path.every(p=>p.y<=s.home.y+1))
})

test('ending repeat changes the explanation of the remaining trip on the way out',()=>{
  for(const underground of [false,true]){
    const s=createGame(42),a=s.ants[0],moth=s.foods[1]
    command(s,{type:'move',x:moth.x,y:moth.y,scentId:moth.id,repeat:true})
    until(s,()=>a.haul?.loads===1)
    until(s,()=>underground?a.outbound?.job==='forage':a.task==='forage')
    const job=underground?a.outbound:a
    assert.match(job.reason,/Repeating the Moth run/)
    command(s,{type:'switch',id:a.id})
    assert.ok(!a.haul&&!a.auto)
    assert.match(job.reason,/Finishing the Moth trip/)
    until(s,()=>a.load==='protein')
    until(s,()=>s.stats.delivered===2)
    for(let i=0;i<600;i++)step(s)
    assert.equal(s.stats.delivered,2)
  }
})
