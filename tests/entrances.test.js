import {test} from 'node:test'
import assert from 'node:assert/strict'
import {campaign,advance} from '../src/campaign.js'
import {createGame,command,step} from '../src/sim.js'
import {startShaft,finishShaft,gate} from '../src/entrances.js'
import {shaftPath,pantryPath} from '../src/tunnels.js'
import {dist,passable} from '../src/terrain.js'
import {nestTargets,nestClick} from '../src/nest.js'

function colony(mode='oak',seed=42) {
  const s=createGame(seed,mode)
  Object.assign(s,{rooms:1,capacity:7,sugar:12})
  return s
}
function until(s,done,seconds=60) {
  for(let i=0;i<seconds*30&&!done();i++)step(s)
  assert.ok(done(),'timed out during '+s.ants[0].task)
}

test('the second entrance requires a chamber and spends resources exactly once',()=>{
  const s=createGame(42)
  assert.match(startShaft(s),/chamber/)
  s.rooms=1
  assert.match(startShaft(s),/sugar/)
  assert.equal(finishShaft(s),false)
  s.sugar=8
  assert.equal(startShaft(s),'')
  assert.equal(finishShaft(s),true)
  assert.equal(finishShaft(s),false)
  assert.equal(s.sugar,2)
  assert.ok(startShaft(s))
  assert.deepEqual(shaftPath.slice(0,pantryPath.length),pantryPath)
})

test('east gates are passable, clear of food, and never divert a rival',()=>{
  for(const mode of ['oak','lean','crossing'])for(const seed of [42,846,1132,1566]){
    const s=colony(mode,seed)
    finishShaft(s)
    assert.deepEqual(passable(s,s.shaft),s.shaft)
    assert.ok(s.foods.every(f=>dist(s.shaft,f)>100))
    assert.equal(gate(s,s.ants[0],s.shaft),s.shaft)
    assert.equal(gate(s,s.ants[0],s.foods[1]),s.home)
    assert.equal(gate(s,{rival:true},s.shaft),s.rival)
  }
})

test('new labels and both mouths remain clickable without displacing existing rooms',()=>{
  for(const [w,h] of [[1440,900],[1280,720],[1024,768],[800,600],[600,768],[390,844]]){
    const s=colony()
    s.rooms=0
    assert.ok(!nestTargets(s,w,h).some(t=>t.type==='shaft'))
    for(const rooms of [1,2,3,4]){
      s.rooms=rooms
      for(const state of ['shaft','east']){
        if(state==='east')finishShaft(s)
        const targets=nestTargets(s,w,h)
        assert.ok(targets.some(p=>p.type===state))
        for(const p of targets){
          assert.equal(nestClick(s,p.x,p.y,w,h)?.type,p.labelAction||p.type,[w,h,rooms,state,p.type].join(' '))
          if(p.type===state||p.type==='exit')assert.equal(nestClick(s,p.cx,p.cy,w,h)?.type,p.type)
        }
      }
      delete s.shaft
      s.sugar=12
    }
  }
})

test('a canceled shaft costs nothing and a restored dig opens one passage from pantry to daylight',()=>{
  let s=colony()
  command(s,{type:'shaft'})
  until(s,()=>s.ants[0].progress>.1)
  command(s,{type:'cancel'})
  assert.equal(s.sugar,12)
  assert.ok(!s.shaft)
  command(s,{type:'shaft'})
  until(s,()=>s.ants[0].progress>.5)
  s=JSON.parse(JSON.stringify(s))
  const a=s.ants[0]
  command(s,{type:'shaft'})
  until(s,()=>!!s.shaft,20)
  assert.equal(s.sugar,6)
  assert.equal(s.rooms,1)
  command(s,{type:'east'})
  until(s,()=>!a.inside)
  assert.equal(dist(a,s.shaft),0)
  command(s,{type:'enter'})
  until(s,()=>a.inside&&a.task==='idle')
  assert.deepEqual(a.walked,pantryPath)
  command(s,{type:'exit'})
  until(s,()=>!a.inside)
  assert.equal(dist(a,s.home),0)
})

test('an eastern food trip uses the shortcut in both directions unless the player sets a trail',()=>{
  function trip(open,planned=false){
    const s=colony(),a=s.ants[0],f=s.foods[0]
    if(open)finishShaft(s)
    command(s,{type:'home'})
    until(s,()=>a.inside&&a.task==='idle')
    f.seen=true
    if(planned)command(s,{type:'trail',id:f.id,points:[]})
    command(s,{type:'food',id:f.id})
    const door=open&&!planned?s.shaft:s.home
    until(s,()=>!a.inside)
    assert.equal(dist(a,door),0)
    until(s,()=>a.inside&&a.load)
    assert.ok(dist(a,door)<=15)
    until(s,()=>s.stats.delivered===1)
    return s.time
  }
  assert.ok(trip(true)+1<trip(false))
  assert.ok(trip(true,true)>trip(true))
})

test('a second entrance exposes larger losses and requires a second guard against a raid',()=>{
  function raid(open,defense){
    const s=colony()
    if(open)finishShaft(s)
    s.sugar=20
    const w=campaign(s),red=w.nodes.find(n=>n.id==='garden')
    red.owner='red'
    w.nodes.find(n=>n.id==='home').defense=defense
    w.trips.push({kind:'theft',from:'garden',to:'home',start:-45,duration:45,progress:0})
    advance(w,1/30)
    return s.sugar
  }
  assert.equal(raid(false,0),12)
  assert.equal(raid(true,0),8)
  assert.equal(raid(false,1),20)
  assert.equal(raid(true,1),8)
  assert.equal(raid(true,2),20)
})
