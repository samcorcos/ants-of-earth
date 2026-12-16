import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,command} from '../src/sim.js'

function until(s,done,seconds=60){
  for(let n=0;n<seconds*30&&!done();n++)step(s)
  assert.ok(done(),s.time+' · '+s.message)
}
function repeating(){
  const s=createGame(42),a=s.ants[0],f=s.foods[0]
  command(s,{type:'move',x:f.x,y:f.y,scentId:0,repeat:true})
  until(s,()=>a.haul?.loads>=1)
  return {s,a}
}

test('a dig that cannot start keeps the repeat route',()=>{
  const {s,a}=repeating()
  s.rooms=4
  command(s,{type:'dig'})
  assert.equal(s.message,'All chambers excavated')
  assert.ok(a.haul,'repeat kept')
  until(s,()=>a.haul.loads>=2)
})

test('a sugar carrier can still queue a dig with an empty pantry',()=>{
  const {s,a}=repeating()
  until(s,()=>a.load==='sugar')
  s.sugar=0
  command(s,{type:'dig'})
  assert.equal(s.message,'After delivery · dig')
  assert.equal(a.afterDrop?.type,'dig')
})

test('an accepted dig still replaces the repeat',()=>{
  const {s,a}=repeating()
  command(s,{type:'dig'})
  assert.equal(a.haul,undefined)
})

test('shadowing a rival from underground keeps the repeat route',()=>{
  const {s,a}=repeating()
  until(s,()=>a.inside&&a.haul)
  command(s,{type:'shadow',id:s.ants.find(b=>b.rival)?.id??0})
  assert.equal(s.message,'Go outside to shadow a rival')
  assert.ok(a.haul,'repeat kept')
})
