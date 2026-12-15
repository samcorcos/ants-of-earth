import {createLineage} from '../src/lineage.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker,command} from '../src/sim.js'
import {prepareHabitat,ecologyOrder,tickHabitat} from '../src/ecology.js'
import {caretakerStep} from '../src/caretaker.js'
import {dist} from '../src/terrain.js'
import {litterPrompt,vent} from '../src/litter.js'

function run(s,seconds){
  for(let i=0;i<seconds*30;i++){
    step(s)
    tickHabitat(s)
  }
}
function bloom(){
  const s=createGame()
  s.sugar=9
  s.protein=2
  prepareHabitat(s,'forest')
  run(s,50)
  return s
}
test('a single worker must reach the leaf, pull for ten seconds and keep the clearing open',()=>{
  const s=bloom(),a=s.ants[0]
  command(s,{type:'litter'})
  run(s,2)
  assert.equal(s.ecology.vented,undefined)
  run(s,5)
  assert.ok(s.ecology.vented>3&&s.ecology.vented<4)
  const stem=s.ecology.leaf,effort=s.ecology.vented
  assert.ok(dist(stem,vent)>50)
  command(s,{type:'cancel'})
  run(s,5)
  assert.equal(s.ecology.vented,effort)
  assert.deepEqual(s.ecology.leaf,stem)
  assert.equal(s.ecology.pull,undefined)
  const copy=JSON.parse(JSON.stringify(s))
  for(const yard of [s,copy]){
    command(yard,{type:'litter'})
    run(yard,8)
    assert.equal(yard.ecology.vented,10)
    assert.ok(dist(yard.ecology.leaf,vent)>170)
    assert.equal(yard.protein,2)
    assert.equal(yard.ecology.practice,undefined)
    assert.match(litterPrompt(yard,yard.ants[0]),/Teach/)
    run(yard,35)
    assert.equal(yard.protein,3)
    assert.ok(yard.ecology.success)
  }
  assert.deepEqual(s.ecology,copy.ecology)
  assert.equal(a.auto,false)
})
test('interrupted or late effort cannot save the stores and a new bloom resets the leaf',()=>{
  const s=bloom()
  run(s,46)
  command(s,{type:'litter'})
  run(s,9)
  assert.equal(s.ecology.loss,1)
  assert.ok(s.ecology.vented<7)
  assert.equal(s.ecology.pull,undefined)
  assert.equal(s.ecology.hauling,undefined)
  run(s,45)
  assert.equal(s.ecology.vented,0)
  assert.equal(s.ecology.leaf,undefined)
})
test('only a demonstrated shift allows solo work and a hungry worker stays free',()=>{
  const s=bloom()
  command(s,{type:'litter'})
  run(s,16)
  command(s,{type:'litter'})
  assert.ok(s.ecology.practice&&s.ants[0].auto)
  // Hold the next pupa back to exercise understaffing during another bloom.
  s.brood=[];s.capacity=1
  run(s,123)
  for(const [sugar,practice,expected] of [[6,true,0],[4,true,null],[6,false,null]]){
    const copy=structuredClone(s)
    const a=copy.ants[0]
    Object.assign(a,{auto:true,task:'idle',inside:false,wait:5,load:null})
    copy.sugar=sugar
    copy.ecology.practice=practice
    run(copy,1)
    assert.equal(copy.ecology.staff,expected)
    assert.equal(copy.ecology.vented,0)
  }
})
test('kin react to observed spoilage after growing. Delegated and explicit orders prevail',()=>{
  for(const mode of ['young','short','spoiled','delegated','sealed','no loss']){
    const s=bloom()
    worker(s)
    if(mode!=='young')worker(s)
    const w={active:'home',time:5000}
    const n={id:'forest',name:'Grove',sim:s,owner:mode==='delegated'?'us':'kin',delegated:true}
    if(mode==='sealed'){ecologyOrder(s,'policy');ecologyOrder(s,'policy')}
    if(mode==='short')s.sugar=5
    if(mode!=='no loss')s.ecology.loss=3
    caretakerStep(w,n,()=>{})
    assert.equal(s.ecology.policy,mode==='spoiled',mode)
  }
})

test('a clearing can protect any pantry without forcing more prey into full stores',()=>{
  const s=bloom()
  command(s,{type:'litter'})
  run(s,54)
  assert.equal(s.ecology.vented,10)
  for(const [start,expected] of [[0,1],[5,6],[6,6],[876,876]]){
    const game=structuredClone(s)
    game.protein=start
    run(game,1)
    assert.equal(game.protein,expected)
    assert.ok(game.ecology.success)
    assert.equal(game.ecology.loss,0)
    assert.match(game.ecology.salvage,start>=6?/escaped/:/stored/)
  }
})

test('a leafcutter can divert a clipping to a bed, never eat a vent reward directly',()=>{
  const s=bloom()
  command(s,{type:'litter'})
  run(s,54)
  for(const garden of [0,11,12]){
    const game=structuredClone(s)
    game.lineage=createLineage('fungus')
    game.lineage.economy.garden=garden
    run(game,1)
    assert.equal(game.protein,2)
    assert.equal(game.lineage.economy.garden,Math.min(12,garden+1))
    assert.match(game.ecology.salvage,garden===12?/full/:/bed/)
    assert.ok(game.ecology.success)
  }
})
