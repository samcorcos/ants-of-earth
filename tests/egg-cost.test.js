import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,step} from '../src/sim.js'
import {layClutch} from '../src/founding.js'
import {sugarLabel,sugarHTML} from '../src/sugar.js'

function nest(stock,spaces){
  const s=createGame(42)
  s.lay=100
  s.sugar=stock
  s.capacity=4+spaces // worker, two brood and the ordinary egg
  s.founding={eggs:0}
  s.firstClutch={protein:true,fed:true,sugar:true}
  return s
}

test('only extra eggs actually laid spend sugar, capped by food, space and both receipts',()=>{
  for(const [stock,spaces,missing,extra] of [
    [0,2,null,0],[1,2,null,0],[2,2,null,1],[3,2,null,2],
    [7,0,null,0],[7,1,null,1],[7,5,null,2],
    [7,2,'protein',0],[7,2,'fed',0],[7,2,'sugar',1]
  ]){
    const s=nest(stock,spaces)
    if(missing)s.firstClutch[missing]=false
    step(s)
    assert.equal(s.sugar,stock-extra)
    assert.equal(s.founding.eggs,stock?1+extra:0)
    assert.equal(s.firstClutch.batch,stock?1+extra:undefined)
    if(!extra){
      assert.equal(sugarLabel(s),'SUGAR')
      assert.doesNotMatch(sugarHTML(s),/Recent sugar use/)
      continue
    }
    assert.ok(sugarLabel(s).includes(extra===1?'Egg −1':'Eggs −2'))
    assert.ok(sugarHTML(s).includes(extra===1?'extra egg −1':'extra eggs −2'))
    // A later ordinary egg cannot repeat the batch or its charge.
    const copy=structuredClone(s)
    copy.lay=100
    copy.capacity+=3
    step(copy)
    assert.equal(copy.sugar,s.sugar)
    assert.equal(copy.founding.eggs,s.founding.eggs+1)
    assert.equal(sugarLabel(copy),'SUGAR')
    assert.doesNotMatch(sugarHTML(copy),/Recent sugar use/)
  }
})

test('the HUD groups coincident egg, chamber and food costs. The pantry keeps the breakdown',()=>{
  const s=nest(6,2)
  s.energy=75
  Object.assign(s.ants[0],{task:'dig',progress:.9999,inside:true})
  step(s)
  assert.equal(s.sugar,2)
  assert.match(sugarLabel(s),/Eggs \+ more −4/)
  assert.match(sugarHTML(s),/worker meals −1 · digging −1 · extra eggs −2/)
})

test('egg charges expire at 12 seconds in the HUD and 60 in the pantry',()=>{
  const s=nest(3,2)
  s.time=100
  assert.equal(layClutch(s,2),3)
  s.time=111.99
  assert.match(sugarLabel(s),/Eggs −2/)
  s.time=112
  assert.equal(sugarLabel(s),'SUGAR')
  s.time=159.99
  assert.match(sugarHTML(s),/extra eggs −2/)
  s.time=160
  assert.doesNotMatch(sugarHTML(s),/Recent sugar use/)
})
