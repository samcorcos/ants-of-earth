import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker,command} from '../src/sim.js'
import {initRival,rivalSense,rivalObserve,rivalNote,rivalRepelled} from '../src/rival.js'

function run(s,seconds){
  for(let i=0;i<seconds*30;i++)step(s)
}

function checkpoint(witnesses){
  // A Red worker has reached the edge of a fruit. Two hungry haulers at
  // home will wake after she reports. An eastern alternative costs more.
  const s=createGame(42)
  const [scout,first]=s.ants.filter(a=>a.rival),second=worker(s,true)
  for(const f of s.foods)f.known=false
  Object.assign(s.foods[0],{x:2100,y:760,amount:10})
  Object.assign(s.foods[3],{x:2980,y:1490,amount:10,known:true})
  Object.assign(scout,{x:2100,y:760,wait:.5})
  first.wait=second.wait=13
  s.rival.sugar=10
  s.rival.protein=7
  const team=[s.ants[0],worker(s)]
  team.forEach((a,i)=>Object.assign(a,{x:i<witnesses?1980:1110,y:750+i*15,auto:false}))
  return s
}

test('a scouting report has to come home, even when a rival is already visible',()=>{
  const s=checkpoint(1)
  run(s,1)
  const [scout,hauler]=s.ants.filter(a=>a.rival)
  assert.ok(scout.visible&&s.foods[0].known)
  assert.equal(scout.reports[0].amount,10)
  assert.equal(s.rival.intel.board[0],undefined)
  assert.equal(rivalSense(s,hauler).has(0),false)
  run(s,10)
  assert.equal(rivalSense(s,hauler).get(0).race,true)
})

test('guarding a cache reverses Red recruitment and leaves fruit on the ground',()=>{
  const quiet=checkpoint(0),lone=checkpoint(1),guarded=checkpoint(2)
  for(const s of [quiet,lone,guarded])run(s,26)
  assert.deepEqual([quiet,lone,guarded].map(s=>s.foods[0].amount),[9,8,10])
  assert.deepEqual([quiet,lone,guarded].map(s=>s.foods[3].amount),[10,10,9])
  assert.equal(lone.rival.intel.pairs,1)
  assert.match(rivalNote(lone),/Escort/)
  assert.equal(rivalNote(quiet),'')
  assert.equal(guarded.rival.intel.pairs,0)
})

test('unseen depletion, distant traffic and player commands cannot redirect a departing Red worker',()=>{
  const s=checkpoint(1)
  run(s,11)
  const changed=structuredClone(s)
  Object.assign(changed.foods[0],{amount:0,known:false,alarm:999,taught:true})
  changed.focus=3
  const extra=changed.ants.filter(a=>!a.rival)[1]
  Object.assign(extra,{x:2090,y:740,role:'guard',auto:false})
  for(const state of [s,changed]){
    run(state,4)
    const outbound=state.ants.filter(a=>a.rival&&a.task==='forage')
    assert.deepEqual(outbound.map(a=>a.source),[0,0])
    assert.equal(outbound[0].reports[0].amount,10)
  }
  run(changed,11)
  assert.equal(changed.ants.find(a=>a.id===2).reports[0].amount,0)
})

test('a guard warning expires and losing twice delays a retry longer than one loss',()=>{
  const s=checkpoint(2),[scout,hauler]=s.ants.filter(a=>a.rival)
  run(s,11)
  assert.equal(rivalSense(s,hauler).get(0).guarded,true)
  s.time+=101
  assert.equal(rivalSense(s,hauler).get(0).guarded,false)
  Object.assign(scout,{task:'forage',source:0,inside:false,x:2110,y:780})
  rivalObserve(s)
  const old=scout.reports[0].amount
  for(const a of s.ants)if(!a.rival)a.x=1010
  s.time+=110
  rivalRepelled(s,scout)
  assert.equal(rivalSense(s,scout).has(0),false)
  s.time+=36
  assert.equal(rivalSense(s,scout).get(0).amount,old)
  rivalRepelled(s,scout)
  s.time+=36
  assert.equal(rivalSense(s,scout).has(0),false)
  s.time+=85
  assert.equal(rivalSense(s,scout).get(0).amount,old)
})

test('traveling raiders cannot teach the local nest and a restored scout follows the same path',()=>{
  const s=checkpoint(1)
  const visitor=worker(s,true)
  Object.assign(visitor,{x:2100,y:760,visiting:true,auto:false})
  initRival(s)
  rivalObserve(s)
  assert.equal(visitor.reports,undefined)
  s.ants.pop()
  run(s,2)
  const copy=JSON.parse(JSON.stringify(s))
  for(const state of [s,copy])run(state,25)
  assert.deepEqual(JSON.parse(JSON.stringify(s)),copy)
})

test('a racing pair recovers from depletion or an ambush before repeatedly committing',()=>{
  for(const response of ['empty','last','guards']){
    const s=checkpoint(1)
    run(s,16)
    const crew=s.ants.filter(a=>a.rival&&a.task==='forage')
    assert.equal(crew.length,2)
    if(response==='guards'){
      worker(s)
      for(const a of s.ants)if(!a.rival)Object.assign(a,{x:2115,y:760,auto:false})
    }else s.foods[0].amount=response==='last'?1:0
    run(s,5)
    if(response==='guards'){
      assert.ok(crew.every(a=>a.task==='flee'))
      assert.equal(s.foods[0].amount,10)
    }else{
      assert.equal(crew.filter(a=>a.load).length,response==='last'?1:0)
    }
    run(s,60)
    const info=s.rival.intel
    assert.equal(info.pairs,1)
    assert.ok(s.rival.stats.delivered>=2)
    assert.ok(s.foods[3].amount<10)
    if(response==='guards')assert.ok(info.board[0].avoid>s.time)
    else assert.equal(info.board[0].amount,0)
  }
})

test('losing a carrier far from a cache does not refresh the last food count',()=>{
  const s=checkpoint(1)
  run(s,16)
  const [a,b]=s.ants.filter(a=>a.rival&&a.task==='forage')
  const last=a.reports[0].at
  b.reports[0]={at:s.time,amount:0}
  s.time+=2
  rivalRepelled(s,a)
  assert.equal(a.reports[0].at,last)
  for(const v of [b,a]){
    v.inside=true
    rivalSense(s,v)
  }
  assert.equal(s.rival.intel.board[0].amount,0)
  assert.ok(s.rival.intel.board[0].avoid>s.time)
})

test('a visible scout warns in time to call a nearby sister and deter a paired return',()=>{
  const s=checkpoint(1)
  const ally=s.ants.find(a=>!a.rival&&a.id!==s.player)
  Object.assign(ally,{x:1880,y:760,auto:true,wait:30})
  run(s,.2)
  assert.match(rivalNote(s),/Call help/)
  const defended=structuredClone(s)
  command(defended,{type:'help'})
  for(const state of [s,defended])run(state,2)
  assert.match(rivalNote(defended),/saw backup/)
  for(const state of [s,defended])run(state,24)
  assert.equal(s.foods[0].amount,8)
  assert.equal(s.rival.intel.pairs,1)
  assert.equal(defended.foods[0].amount,10)
  assert.equal(defended.rival.intel.pairs,0)
  assert.equal(defended.foods[3].amount,9)
})
