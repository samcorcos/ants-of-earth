import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command} from '../src/sim.js'
import {scoutGoal} from '../src/opening.js'
import {lessonData,swapAndServe,toTime} from './meal-school.js'

test('only a usable sweet badge can suggest changing the next trip while 01 carries sugar',()=>{
  const d=lessonData(swapAndServe(42)),{s}=d,a=s.ants[0]
  toTime(d,()=>a.load==='sugar'&&!a.inside&&scoutGoal(s,a)?.[2].startsWith('opening:early-'))
  const f=s.foods[17],load=a.load
  assert.equal(f.seen,false)
  assert.ok(Math.hypot(a.x-f.x,a.y-f.y)<530)
  const quiet=scoutGoal(s,a),shown=scoutGoal(s,a,()=>true)
  assert.deepEqual(scoutGoal(s,a,()=>false),quiet)
  assert.match(quiet[1],/stores this load first/)
  assert.match(shown[1],/Click a sweet scent.*next trip/)
  assert.equal(shown[2],quiet[2])
  for(const [,text] of [quiet,shown]){
    assert.ok(text.length<=140)
    assert.match(text,/give up the fruit run/)
    assert.doesNotMatch(text,/Plum|Pantry Lane/)
  }
  command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true,queue:true})
  assert.equal(a.afterDrop.scentId,f.id)
  assert.equal(a.load,load)
  assert.equal(scoutGoal(s,a,()=>true),undefined)
})
