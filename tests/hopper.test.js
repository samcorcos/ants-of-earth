import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,command,worker} from '../src/sim.js'
import {prepareHabitat,tickHabitat,ecologyOrder} from '../src/ecology.js'
import {preyFall} from '../src/windfall.js'
import {beach} from '../src/locality.js'
import {prompt} from '../src/hopper.js'

function coast(){
  const s=createGame()
  s.sugar=12
  prepareHabitat(s,'coast')
  return s
}
function run(s,seconds){
  for(let i=0;i<seconds*30;i++){
    step(s)
    tickHabitat(s)
  }
}
const flush=s=>command(s,{type:'flush'})

test('a live jump survives save and reload, and protein has to reach storage',()=>{
  const s=coast()
  const n=s.foods.length
  flush(s)
  run(s,3)
  assert.ok(s.ecology.hopper.flight<1.1)
  assert.equal(s.foods.length,n)
  const copy=JSON.parse(JSON.stringify(s))
  for(const yard of [s,copy]){
    flush(yard)
    run(yard,3)
    assert.equal(yard.foods.length,n+1)
    assert.equal(yard.foods[n].amount,1)
    assert.equal(yard.ants[0].load,'protein')
    assert.equal(yard.protein,0)
    assert.equal(yard.ecology.harvest,0)
    run(yard,20)
    assert.equal(yard.protein,1)
    assert.equal(yard.ecology.harvest,1)
    run(yard,60)
    assert.equal(yard.foods[n].amount,0)
    assert.equal(yard.ecology.success,false)
    assert.equal(yard.foods[n].disperse,undefined)
    for(let now=3600;now<7200;now+=600){
      yard.time=now
      preyFall(yard)
    }
    assert.equal(yard.foods[n].amount,0)
  }
})

test('one chase at a time, letting go leaves the next worker in control',()=>{
  const s=coast()
  flush(s)
  run(s,3)
  flush(s)
  const b=worker(s)
  command(s,{type:'switch',id:b.id})
  run(s,9)
  assert.ok(s.ecology.hopper.gone)
  assert.equal(s.foods.some(f=>f.hopper),false)
  assert.equal(s.player,b.id)
  assert.equal(b.auto,false)
  assert.equal(prompt(s,b),undefined)
  run(s,139)
  assert.ok(prompt(s,b))
})

test('approach changes landing and the same tide rewards a wall or an inland jump',()=>{
  for(const plan of ['shore','sea','wall']){
    const s=coast()
    if(plan==='sea')command(s,{type:'move',x:1380,y:1530})
    run(s,70)
    if(plan==='wall')ecologyOrder(s,'wall')
    flush(s)
    run(s,3)
    assert.equal(beach(s.ecology.hopper.to),plan!=='sea')
    flush(s)
    run(s,4)
    if(plan==='shore'){
      assert.match(s.ecology.hopper.gone,/surf/)
      assert.ok(!s.foods.some(f=>f.hopper))
    }else{
      assert.equal(s.ants[0].load,'protein')
      assert.equal(s.ecology.hopper.caught,true)
    }
  }
})
