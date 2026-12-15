import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,step,surface} from '../src/sim.js'
import {recordHistory} from '../src/history.js'

const advance=(s,ticks=6)=>{
  for(let i=0;i<ticks;i++){
    step(s)
    recordHistory(s)
  }
}
function approach(id,amount){
  const s=createGame(42),a=s.ants[0],f=s.foods[id]
  Object.assign(f,{...s.home,amount,seen:false})
  a.auto=true
  a.role='scout'
  s.opening={active:true,id:a.id,role:'scout',start:0,foundBefore:0,loadsBefore:0}
  surface(s,a,{x:s.home.x+150,y:s.home.y},'scout','Checking a patch')
  advance(s)
  return s
}

test('a depleted site ends the search leg without earning a scout find or proposing a paired lift',()=>{
  const empty=approach(2,0),full=approach(2,3)
  const a=empty.ants[0],b=full.ants[0]
  assert.equal(a.task,'idle')
  assert.deepEqual([a.task,a.x,a.y,a.path],[b.task,b.x,b.y,b.path])
  assert.equal(empty.foods[2].seen,true)
  assert.equal(a.career.finds,0)
  assert.equal(empty.opening.finds,0)
  assert.equal(empty.opening.beetle,undefined)
  assert.equal(empty.history.firsts.find,undefined)
  assert.equal(empty.message,'Beetle site empty · no protein left')
  assert.equal(b.career.finds,1)
  assert.equal(full.opening.finds,1)
  assert.equal(full.opening.beetle,2)
  assert.match(full.history.firsts.find.text,/Beetle discovered/)
})

test('remember an empty fruit site once through a save, then credit a fresh crop',()=>{
  const s=JSON.parse(JSON.stringify(approach(0,0)))
  assert.match(s.message,/site empty · no sugar left/)
  advance(s)
  assert.equal(s.events.filter(e=>e.text.includes('site empty')).length,1)
  assert.equal(s.ants[0].career.finds,0)
  Object.assign(s.foods[0],{amount:3,seen:false})
  advance(s,12)
  assert.equal(s.ants[0].career.finds,1)
  assert.equal(s.opening.finds,1)
  assert.match(s.history.firsts.find.text,/discovered/)
})
