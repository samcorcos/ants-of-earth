import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker} from '../src/sim.js'
import {recruitOrder} from '../src/recruit.js'
import {dist} from '../src/terrain.js'

function spare(mode,physical,loc='gate',heard=30){
  const s=createGame(77,'lean')
  s.time=50;s.tick=1500;s.sugar=12;s.reserve=12;s.protein=6;s.larvae=0;s.brood=[];s.pupae=0
  const a=s.ants[0];a.auto=true
  for(let i=0;i<5;i++)worker(s).auto=false
  const fruit=s.foods.filter(f=>f.kind==='sugar'&&dist(s.home,f)>530)
  const far=fruit[0],other=fruit.find(f=>dist(far,f)>530)
  far.seen=other.seen=true;far.amount=physical;other.amount=30
  recruitOrder(s,mode)
  if(mode!=='classic'){
    const memory=s.recruit.memory[a.id]={}
    for(const f of [far,other]){
      const amount=f===far?heard:30
      if(loc==='patch')memory[f.id]={amount,time:0}
      s.recruit.reports[f.id]={amount:mode==='gate'?Math.min(3,amount):amount,time:0}
    }
  }
  if(loc==='patch')Object.assign(a,{x:far.x,y:far.y})
  step(s)
  return a.task
}

// With six residents, a scout leaves when known fruit is at or below
// 48. Draining one of two distant 30-unit patches crosses that line.
test('a spare General cannot learn a remote harvest by deciding whether to scout',()=>{
  for(const mode of ['old','discovery','gate']){
    for(const heard of [30,0])
      assert.equal(spare(mode,30,'gate',heard),spare(mode,0,'gate',heard),mode)
    assert.notEqual(spare(mode,30,'patch'),spare(mode,0,'patch'),mode)
  }
  assert.notEqual(spare('classic',30),spare('classic',0))
})

test('after a report reaches the gate, workers can decide to scout',()=>{
  for(const mode of ['old','discovery']){
    assert.notEqual(spare(mode,0,'gate',30),'scout')
    assert.equal(spare(mode,0,'gate',0),'scout')
  }
})
