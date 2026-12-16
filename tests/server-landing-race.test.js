import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,createRegion,migrate,register,snapshot} from '../server/region.js'

const save=w=>migrate(JSON.parse(JSON.stringify(w)))
const at=(w,t)=>advance(w,t-w.tick)
function qualify(w){
  const p=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  return p
}
function arrive(to,tick,seed=42,early=false){
  const w=createRegion(seed)
  let p
  if(early)p=qualify(w)
  at(w,tick)
  assert.equal(w.grounds,undefined)
  p??=qualify(w)
  apply(w,p,{type:'found',to})
  return w
}
const patch=(w,to)=>snapshot(w,w.players[32],'home').grounds.find(f=>f.sites.includes(to))
function collect(w,to,delay,takeSeed=false){
  const f=patch(w,to),i=f.sites.indexOf(to)
  const move=({x,y})=>apply(w,w.players[32],{type:'forage',action:'move',ground:f.id,to,x,y})
  advance(w,delay)
  if(!takeSeed&&f.steps[i]){
    move(f.steps[i])
    at(w,patch(w,to).workers[i].leg.end)
  }
  move(f.crops[takeSeed?1+i%2:0])
  const cold=save(w)
  at(w,56)
  at(cold,56)
  assert.deepEqual(save(w),save(cold))
  return patch(w,to).workers[i].earned
}

test('first contact wakes real workers once, even after an unattended harvest',()=>{
  for(const tick of [14,15,16,24]){
    const start=Math.max(15,tick)
    const w=arrive(9,tick)
    const early=arrive(9,tick,42,true)
    at(w,start)
    at(early,start)
    const rival=patch(w,9).workers[0]
    assert.equal(rival.leg.start,start)
    assert.equal(rival.leg.end,start+5)
    assert.equal(rival.route,undefined)
    assert.equal(w.nodes[0].guard,6)
    assert.deepEqual(patch(early,9),patch(w,9))
    assert.deepEqual(Object.keys(w.grounds),['1'])
    assert.equal(collect(save(w),9,0),3)
    assert.equal(collect(save(w),9,2),0)
  }
})

test('a second arrival cannot force a dormant guard off an existing border between harvests',()=>{
  const w=arrive(2,0)
  at(w,81)
  assert.ok(w.nodes[0].guard>5)
  assert.equal(patch(w,2).workers[0],null)
  const before=save(w)
  apply(w,qualify(w),{type:'found',to:9})
  assert.equal(w.nodes[0].guard,before.nodes[0].guard)
  assert.equal(patch(w,2).workers[0],null)
  for(const world of [w,before]){
    at(world,90)
    assert.equal(patch(world,2).workers[0].leg.start,90)
  }
})

test('terrain and tie order can favor the seed over racing a visible competitor',()=>{
  for(const [site,reward] of [[9,3],[15,5],[38,0],[51,5],[98,0]]){
    const w=arrive(site,16)
    assert.equal(collect(save(w),site,0),reward)
    assert.equal(collect(save(w),site,3),0)
    assert.equal(collect(save(w),site,3,true),1)
  }
  assert.equal(collect(arrive(9,16,42),9,1),3)
  assert.equal(collect(arrive(9,16,44),9,1),0)
})
