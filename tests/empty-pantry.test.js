import test from 'node:test'
import assert from 'node:assert/strict'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {dist} from '../src/terrain.js'
import {handoffMessage} from '../src/handoff.js'
import {hungryScent,emptySearch} from '../src/search.js'
import {recruitOrder} from '../src/recruit.js'
import {tick,pack,restore} from './relay-yard.js'
import {play} from './empty-pantry.js'

const first=s=>s.ants.find(a=>!a.rival&&a.number===1)
const second=s=>s.ants.find(a=>!a.rival&&a.number===2)
const start=pack(play(42,'trail','teach',138).w)
function advance(w,to){
  while(w.tick<to*30){
    assert.ok(!site(w).sim.over)
    tick(w)
  }
  return site(w).sim
}

test('a hungry sister follows a local scent, discovers Peach and pays for the entire trip',()=>{
  let w=restore(start)
  advance(w,175)
  w=restore(pack(w))
  const s=advance(w,181),a=second(s)
  assert.equal(s.firstTrip.blocked,'no sugar left')
  assert.equal(a.task,'scout')
  assert.equal(a.reason,emptySearch)
  assert.equal(s.sugar,0)
  assert.equal(s.foods[0].seen,false)
  assert.ok(dist(a,s.foods[0])>=180)
  assert.match(handoffMessage(s,a,{}),/checking a sweet scent/)
  assert.doesNotMatch(handoffMessage(s,a,{}),/Peach/i)
  const reload=restore(pack(w))
  advance(w,184)
  assert.equal(a.source,0)
  assert.equal(s.foods[0].seen,true)
  assert.ok(dist(a,s.foods[0])<180)
  assert.match(handoffMessage(s,a,{}),/trying Peach/)
  advance(w,187)
  assert.equal(a.load,'sugar')
  assert.match(handoffMessage(s,a,{}),/bringing sugar back/)
  advance(w,196)
  assert.equal(a.task,'deposit')
  assert.equal(s.sugar,0)
  advance(w,197)
  assert.equal(s.sugar,2)
  assert.equal(s.hungry,0)
  assert.match(handoffMessage(s,a,{}),/stored 2 sugar from the peach/)
  advance(w,331)
  assert.equal(s.stats.lost,0)
  assert.equal(s.issued,3)
  assert.deepEqual(advance(reload,331).stats,s.stats)
  assert.deepEqual(second(site(reload).sim).career,a.career)
})

test('stopping far away with Plum cannot silence a hungry scout at the gate',()=>{
  for(const mode of ['gate','classic'])for(const job of ['idle','hold','continue']){
    let w=restore(start)
    const s=site(w).sim,a=first(s)
    recruitOrder(s,mode)
    command(advance(w,144),{type:'exit'})
    command(advance(w,154),{type:'move',x:690,y:1170})
    advance(w,162)
    const f=s.foods[3]
    assert.ok(dist(a,f)<530)
    command(s,job==='idle'?{type:'move',x:316,y:1174}:{type:'move',x:f.x,y:f.y,scentId:3})
    advance(w,166)
    assert.equal(a.load,job==='idle'?null:'sugar')
    if(job!=='continue'){
      if(job==='hold')command(s,{type:'cancel'})
      command(s,{type:'move',x:330,y:1210})
      command(advance(w,169),{type:'cancel'})
    }
    advance(w,179)
    w=restore(pack(w))
    const next=advance(w,180),courier=first(next),b=second(next)
    if(mode==='gate')assert.deepEqual(next.recruit.reports,{})
    assert.equal(next.foods[0].seen,false)
    if(job!=='continue'){
      assert.equal(courier.task,'idle')
      assert.ok(dist(b,courier)>800)
      advance(w,181)
      if(mode==='gate')assert.equal(b.reason,emptySearch)
      advance(w,213)
      assert.equal(b.career.firstTrip.patch,mode==='gate'?'peach':'plum')
    }else{
      assert.equal(courier.task,'home')
      assert.ok(dist(b,courier)<180)
      advance(w,181)
      assert.notEqual(b.reason,emptySearch)
      advance(w,187)
      assert.equal(next.sugar,2)
      assert.equal(courier.career.delivered,2)
    }
    advance(w,300)
    assert.equal(next.stats.lost,0)
  }
})

test('a last-minute trip keeps the lesson only if stored before emergence',()=>{
  const early=play(42,'trail','save-lesson',220).result
  const late=play(42,'trail','just-late',220).result
  assert.equal(early.sugarAt,2)
  assert.equal(early.first,'moth')
  assert.equal(early.blocked,undefined)
  assert.equal(late.sugarAt,0)
  assert.equal(late.blocked,'no sugar left')
  assert.equal(late.first,'peach')
  assert.equal(late.lead,undefined)
})

test('a player Focus or dedicated role outranks an emergency search',()=>{
  for(const role of ['general','nurse','guard','carrier']){
    const w=restore(start),s=advance(w,180),a=second(s)
    if(role==='general')command(s,{type:'assign',id:1})
    else command(s,{type:'role',id:a.id,role})
    advance(w,181)
    assert.equal(a.role,role)
    if(role==='general'){
      assert.equal(s.focus,1)
      assert.equal(a.source,1)
    }
    assert.notEqual(a.reason,emptySearch)
  }
})

test('an alarm, exhaustion, distance or being underground breaks the sweet lead',()=>{
  const s=advance(restore(start),180),a=second(s),f=s.foods[0]
  assert.deepEqual(hungryScent(s,a).point,{x:f.x,y:f.y})
  for(const change of [{alarm:s.time+10},{amount:0},{x:a.x+530,y:a.y}]){
    const food={...f,...change}
    assert.equal(hungryScent({...s,foods:[food]},a),undefined)
  }
  assert.equal(hungryScent(s,{...a,inside:true}),undefined)
  assert.equal(hungryScent(s,{...a,x:a.x+130}),undefined)
})

test('a sister returning from the nursery can change her mind at the exit',()=>{
  const result=play(42,'trail','dig',390).result
  assert.equal(result.first,'moth')
  assert.ok(result.lead>result.took&&result.lead<220)
  assert.equal(result.lost,0)
  assert.equal(result.over,false)
})
