import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step,worker} from '../src/sim.js'
import {eggWindow} from '../src/brood.js'
import {nestTargets} from '../src/nest.js'

function setup(){
  const s=createGame()
  s.protein=1
  const a=s.ants.find(b=>b.id===s.player)
  function until(done){
    while(!done()){
      assert.ok(s.time<90)
      step(s)
    }
  }
  const doJob=type=>command(s,{type,queue:true})
  return {s,a,until,doJob}
}

test('desktop dig on the way to the nursery preserves feeding and checks stores again',()=>{
  for(const supplied of [true,false]){
    const {s,a,until,doJob}=setup()
    doJob('feed')
    until(()=>a.task==='tunnel')
    doJob('dig')
    assert.equal(a.job,'feed')
    assert.equal(eggWindow(s).dig,'After feeding')
    assert.match(nestTargets(s,1280,720).find(t=>t.type==='dig').title,/queued/)
    if(!supplied)s.sugar=0
    until(()=>s.stats.fed===1)
    assert.equal(a.nextJob,undefined)
    assert.equal(s.protein,0)
    if(supplied)until(()=>s.rooms===1)
    else assert.equal(a.task,'idle')
  }
})
test('queued meal leaves dig progress intact and Stop cancels both',()=>{
  for(const stop of [true,false]){
    const {s,a,until,doJob}=setup()
    doJob('dig')
    until(()=>a.progress>.66)
    doJob('feed')
    assert.equal(a.nextJob,'feed')
    assert.ok(a.progress>.66)
    if(stop){
      doJob('cancel')
      until(()=>s.time>60)
      assert.equal(s.stats.fed,0)
      assert.equal(s.rooms,0)
    }else{
      until(()=>s.stats.fed===1)
      assert.equal(s.rooms,1)
    }
    assert.equal(a.nextJob,undefined)
  }
})
test('following another sister drops the next job without switching its owner or changing focus',()=>{
  const {s,a,until,doJob}=setup()
  doJob('feed')
  until(()=>a.task==='feed')
  doJob('dig')
  assert.equal(a.nextJob,'dig')
  const b=worker(s)
  const focus=s.focus
  command(s,{type:'follow',id:b.id})
  assert.equal(a.auto,true)
  assert.equal(a.nextJob,undefined)
  assert.equal(b.nextJob,undefined)
  until(()=>a.career.fed===1)
  assert.equal(s.player,b.id)
  assert.equal(s.focus,focus)
  assert.equal(a.job,'feed')
})
