import test from 'node:test'
import assert from 'node:assert/strict'
import {roseStep} from '../src/rose.js'

function run(aphids,defendAt=Infinity){
  const s={ecology:{age:0,rose:{aphids,growth:0,cues:0,lost:0,repelled:0,visits:0,rest:0}}}
  const stem={amount:2}
  const notes=[]
  let approach,arrival
  const e=s.ecology
  for(let i=1;i<105;i++){
    e.age=i;e.guarded=i>=defendAt
    roseStep(s,i,stem,(_,text)=>notes.push(text))
    if(e.rose.beetle){
      approach??=i
      if(e.rose.beetle.distance===0)arrival??=i
    }
  }
  return {e,approach,arrival,stem,notes}
}
test('predators respond to prey density and travel to the rose instead of firing on a timer',()=>{
  const bare=run(0),sparse=run(1),rich=run(6)
  assert.equal(bare.approach,undefined)
  assert.equal(bare.e.rose.visits,0)
  assert.ok(sparse.approach>rich.approach)
  assert.ok(rich.arrival>rich.approach)
  assert.ok(sparse.e.rose.lost<rich.e.rose.lost)
})
test('a worker responding after discovery saves more aphids and honeydew than a late response',()=>{
  const alarm=run(6).approach
  const early=run(6,alarm+8),late=run(6,alarm+34)
  assert.equal(early.e.rose.repelled,1)
  assert.equal(early.e.rose.lost,0)
  assert.ok(late.e.rose.lost>=2)
  assert.equal(late.e.rose.repelled,1)
  assert.ok(early.stem.amount>late.stem.amount)
})
