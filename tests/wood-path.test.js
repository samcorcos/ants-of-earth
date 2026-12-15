import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,command,step} from '../src/sim.js'
import {traits,createLineage} from '../src/lineage.js'
import {stake,watchOrder,watchStatus} from '../src/mesquite.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {stepPath} from '../src/wood-path.js'

function nest(path,earned){
  const s=createGame(42)
  s.lineage=createLineage('guard')
  if(earned){
    s.pathId=path
    s.pathEarned=true
  }
  return s
}

function watch(earned){
  const s=nest('stem',earned)
  prepareHabitat(s,'desert')
  const w={nodes:[{id:'desert',owner:'us',defense:1,sim:s}]}
  w.finale={watch:stake(w)}
  command(s,{type:'role',id:s.player,role:'guard'})
  watchOrder(s,'1')
  for(let i=0;i<90*30;i++){
    step(s)
    traits(s,1/30)
    tickHabitat(s)
  }
  return {s,result:watchStatus(w)}
}

test('a single trained Guard at the wild stem can deter the pair at extra cost',()=>{
  const plain=watch(false),keeper=watch(true)
  assert.equal(plain.result.repelled,0)
  assert.equal(keeper.result.repelled,2)
  assert.ok(keeper.result.ready)
  assert.equal(keeper.s.mesquite.rose.guards,1)
  assert.equal(keeper.s.mesquite.rose.lost,0)
  assert.equal(keeper.s.sugar,plain.s.sugar-1)
})

function convoy(earned){
  const s=nest('traveling',earned)
  s.lineage.economy.policy='shelter'
  const a=worker(s),g=worker(s)
  s.foods[0].seen=true
  command(s,{type:'role',id:g.id,role:'guard'})
  command(s,{type:'food',id:0})
  command(s,{type:'switch',id:a.id})
  command(s,{type:'food',id:0})
  for(let i=0;i<17*30;i++){
    step(s)
    traits(s,1/30)
  }
  return s
}

test('one traveling Guard can shelter two actual deliveries, paying energy while close',()=>{
  const plain=convoy(false),trained=convoy(true)
  assert.equal(plain.stats.delivered,2)
  assert.equal(trained.stats.delivered,2)
  assert.equal(plain.lineage.economy.escorts,1)
  assert.equal(trained.lineage.economy.escorts,2)
  assert.equal(trained.sugar,plain.sugar)
  assert.ok(trained.energy>plain.energy)
})

test('a broken escort or a visiting Guard cannot establish the practice',()=>{
  for(const visiting of [true,false]){
    const s=nest('traveling',false)
    s.habitat='house'
    s.pathId='traveling'
    const w={species:'guard',time:50,nodes:[{id:'house',owner:'us',sim:s}]}
    const p={id:'traveling',started:0}
    const a=s.ants[0],g=worker(s)
    Object.assign(a,{load:'sugar',source:0,x:1500})
    Object.assign(g,{x:1480,role:'guard',task:'escort',escortId:a.id,visiting,origin:'Oak Hollow'})
    g.career.homeSeed=100
    traits(s,1/30)
    assert.equal(!!a.tripRecord.escort,!visiting)
    a.load=null
    traits(s,1/30)
    stepPath(w,p)
    assert.equal(p.completed,undefined)
  }
})

test('changing practices clears unfinished evidence, even on a load still in transit',()=>{
  const s=nest('traveling',false)
  s.habitat='house'
  s.pathId='traveling'
  s.pathStarted=30
  const w={species:'guard',time:50,nodes:[{id:'house',owner:'us',sim:s}]}
  const p={id:'traveling',started:50}
  const a=s.ants[0],g=worker(s)
  Object.assign(a,{load:'sugar',source:0,x:1500})
  Object.assign(g,{x:1480,role:'guard',task:'escort',escortId:a.id,origin:'Oak Hollow'})
  g.career.homeSeed=100
  traits(s,1/30)
  assert.equal(a.tripRecord.escort.started,30)
  s.pathStarted=50
  a.load=null
  a.career.delivered++
  traits(s,1/30)
  assert.equal(s.woodProof,undefined)
  s.woodProof={id:'traveling',started:30}
  stepPath(w,p)
  assert.equal(p.completed,undefined)
})
