import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,step} from '../src/sim.js'
import {preyFall} from '../src/windfall.js'
import {sampleTrails,recruitOrder,recruitSense} from '../src/recruit.js'
import {point} from '../src/terrain.js'

// Use the late pulse from hatch-report.test.js. A worker saw two moths,
// then moved away before another harvest. Compare her next job without
// giving the nest a fresh report.
function pair(mode){
  const s=createGame(5),a=worker(s),t=6600
  Object.assign(s,{time:t,tick:t*30,larvae:0,pupae:0,brood:[],sugar:32,protein:2})
  Object.assign(s.rival,{sugar:32,protein:12})
  for(const b of s.ants)b.career.born=t
  for(const f of s.foods)f.amount=0
  s.foods[10].amount=8
  preyFall(s)
  const f=s.foods[15]
  assert.equal(f.amount,2)
  assert.equal(f.clutch.host,10)
  f.seen=true
  recruitOrder(s,mode)
  Object.assign(a,point(f),{role:'carrier',auto:true,task:'idle',wait:0,inside:false})
  sampleTrails(s)
  assert.equal(s.recruit.memory[a.id][f.id].amount,2)
  return {s,id:a.id}
}

function choose(start,d,count,visit=true){
  const {s,id}=structuredClone(start),a=s.ants.find(b=>b.id===id),f=s.foods[15]
  s.time+=4
  s.tick+=120
  a.x+=d
  f.amount=count
  if(visit)sampleTrails(s)
  const hint=recruitSense(s,a).get(f.id)
  step(s)
  return {s,a,decision:[hint,a.task,a.source,a.reason]}
}

for(const mode of ['gate','old','discovery']){
  test(mode+' uses the same inspection range for gathering and sparing the last moth',()=>{
    const start=pair(mode),radius=mode==='gate'?180:96
    for(const d of [95,97,130,179,181]){
      const one=choose(start,d,1),two=choose(start,d,2)
      assert.equal(two.a.task,'forage')
      assert.equal(two.a.source,15)
      if(d<radius){
        assert.equal(one.decision[0].amount,1)
        assert.notEqual(one.a.task,'forage')
        // Between sampling ticks a worker close enough can already inspect.
        assert.notEqual(choose(start,d,1,false).a.task,'forage')
      }else{
        assert.deepEqual(one.decision,two.decision,'Dispatch leaked a private count at '+d)
      }
    }
    const {a,s}=choose(start,radius+1,1)
    for(let i=0;i<300&&a.task==='forage';i++)step(s)
    assert.equal(a.task,'home')
    assert.match(a.reason,/Leaving the last Moth/)
    assert.equal(s.foods[15].amount,1)
    assert.equal(s.recruit.memory[a.id][15].amount,1)
  })
}
