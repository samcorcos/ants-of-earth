import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,command,step,worker} from '../src/sim.js'
import {sampleTrails,recruitHTML,recruitOrder,recruitSense} from '../src/recruit.js'
import {checkpoint,run} from './recruit-fixture.js'

test('the default and restored map strategy leave no recruitment state',()=>{
  const s=createGame()
  const saved=structuredClone(s)
  sampleTrails(s)
  assert.equal(recruitSense(s,s.ants[0]),undefined)
  recruitOrder(s,'old')
  sampleTrails(s)
  assert.ok(s.recruit)
  recruitOrder(s,'classic')
  assert.deepEqual(s,saved)
})

test('repeated passages strengthen the local line, then it decays by half every 30s',()=>{
  const s=createGame(),f=s.foods[0],a=s.ants[0]
  f.seen=true
  recruitOrder(s,'old')
  Object.assign(a,{load:'sugar',moving:true,source:0,auto:true,x:1700,y:890})
  const b=worker(s)
  sampleTrails(s)
  assert.equal(recruitSense(s,b).get(0).score,0)
  Object.assign(b,{x:1700,y:885})
  const fresh=recruitSense(s,b).get(0).score
  assert.ok(fresh>0)
  s.time+=.4
  s.tick+=12
  sampleTrails(s)
  const strong=recruitSense(s,b).get(0).score
  assert.ok(strong>fresh)
  a.moving=false
  s.time+=30
  const faded=recruitSense(s,b).get(0).score
  assert.ok(Math.abs(faded-strong/2)<1e-8)
  s.time+=91
  s.tick=3630
  sampleTrails(s)
  assert.equal(recruitSense(s,b).get(0).score,0)
  assert.equal(Object.keys(s.recruit.cells).length,0)
})

test('a worker must return to share the news of a depleted patch',()=>{
  const s=createGame(),f=s.foods[0],a=s.ants[0]
  f.seen=true
  recruitOrder(s,'old')
  const b=worker(s)
  Object.assign(a,{x:f.x,y:f.y,auto:true})
  sampleTrails(s)
  assert.equal(recruitSense(s,a).get(0).amount,f.amount)
  assert.equal(recruitSense(s,b).get(0).amount,1)
  Object.assign(a,s.home)
  sampleTrails(s)
  assert.equal(recruitSense(s,b).get(0).amount,f.amount)
  const previous=f.amount
  s.time++
  f.amount=0
  Object.assign(a,{x:f.x,y:f.y})
  sampleTrails(s)
  assert.equal(recruitSense(s,b).get(0).amount,previous)
  Object.assign(a,s.home)
  sampleTrails(s)
  assert.equal(recruitSense(s,b).get(0).amount,0)
  f.fell=++s.time
  f.amount=20
  assert.equal(recruitSense(s,b).get(0).amount,1)
})

test('an empty-handed scout shares a visit at the gate without giving a newborn personal memories',()=>{
  // Both sites are visible on the colony map. The old plum report expires
  // before Worker 02 emerges. Only the scout's return time varies.
  for(const back of [169,178]){
    const s=createGame(42),scout=s.ants[0]
    recruitOrder(s,'old')
    command(s,{type:'move',x:315,y:1173})
    run(s,10)
    command(s,{type:'home'})
    run(s,149)
    command(s,{type:'move',x:1460,y:1060})
    run(s,back-159)
    command(s,{type:'home'})
    run(s,179-back)
    assert.equal(s.stats.delivered,0)
    assert.deepEqual(s.recruit.cells,{})
    assert.equal(s.recruit.memory[scout.id][0].amount,11)
    assert.equal(s.recruit.reports[0]?.amount,back===169?11:undefined)
    for(const mode of ['old','discovery']){
      const copy=JSON.parse(JSON.stringify(s))
      recruitOrder(copy,mode)
      run(copy,2)
      const sister=copy.ants.find(a=>!a.rival&&a.number===2)
      const probePlum=mode==='discovery'&&back===169
      assert.equal(sister.source,probePlum?3:0)
      assert.equal(sister.reason,back===178?'Checking an untested patch · Peach':
        probePlum?'Checking an untested patch · Plum':'Following a nest report · Peach')
      assert.deepEqual(copy.recruit.memory[sister.id],{})
    }
    if(back===169){
      command(s,{type:'auto'})
      assert.equal(recruitSense(s,scout).get(0).why,'Remembering my visit · Peach')
    }
  }
})

test('a real first sister reverses the best choice if distant food disappears',t=>{
  for(const dry of [false,true]){
    const base=checkpoint(dry)
    assert.equal(base.stats.delivered,1)
    const loads=[]
    for(const mode of ['old','discovery']){
      const s=structuredClone(base)
      recruitOrder(s,mode)
      assert.match(recruitHTML(s),/Peach 1 · fresh/)
      run(s,3)
      const b=s.ants.find(a=>!a.rival&&a.number===2)
      assert.equal(b.source,mode==='old'?0:3)
      assert.match(b.reason,mode==='old'?/fresh scent/:/untested patch/)
      const copy=JSON.parse(JSON.stringify(s))
      run(s,38)
      run(copy,38)
      assert.deepEqual(JSON.parse(JSON.stringify(s)),copy)
      loads.push(s.stats.delivered-1)
    }
    t.diagnostic((dry?'Depleted':'Stocked')+' · Old trail vs Discovery after 41s · '+loads.join(' vs '))
    assert.deepEqual(loads,dry?[0,1]:[2,1])
  }
})

test('a changed preference leaves a current trip intact but a takeover changes it immediately',t=>{
  const base=checkpoint(true)
  run(base,4)
  const times=[]
  for(const takeControl of [false,true]){
    const s=structuredClone(base)
    const b=s.ants.find(a=>!a.rival&&a.number===2)
    if(takeControl){
      command(s,{type:'switch',id:b.id})
      command(s,{type:'food',id:3})
      assert.ok(!b.auto&&s.ants[0].auto)
      assert.equal(b.source,3)
    }else{
      recruitOrder(s,'discovery')
      assert.equal(b.source,0)
    }
    while(!b.career.delivered&&s.time<250)step(s)
    assert.ok(b.career.delivered)
    times.push(+(s.time-base.time).toFixed(1))
  }
  t.diagnostic('Seconds after intervention, strategy only vs manual switch · '+times.join(' vs '))
  assert.ok(times[1]<times[0])
})

test('focus, sibling roles and manual commands take priority over a scent preference',()=>{
  const s=checkpoint()
  recruitOrder(s,'discovery')
  command(s,{type:'assign',id:0})
  run(s,3)
  const b=s.ants.find(a=>!a.rival&&a.number===2)
  assert.equal(b.source,0)
  assert.equal(recruitSense(s,b),undefined)
  command(s,{type:'role',id:b.id,role:'scout'})
  step(s)
  assert.equal(b.task,'scout')
  command(s,{type:'switch',id:b.id})
  command(s,{type:'move',x:820,y:1180})
  run(s,1)
  assert.equal(b.task,'move')
  assert.equal(b.auto,false)
})

test('the player can compare a stale report with the live patch list before the hatch',()=>{
  const s=checkpoint(true)
  assert.match(recruitHTML(s),/Workers reported 10 left .* The patch is now empty. Try Discovery/)
  const sister=worker(s)
  assert.equal(recruitSense(s,sister).get(0).amount,10)
})
