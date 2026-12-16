import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createGame,command,step} from '../src/sim.js'
import {createLineage,traits} from '../src/lineage.js'
import {dist} from '../src/terrain.js'
import {startRoad} from '../src/living-road.js'

const mark={x:1220,y:850}
function setup(loop=false){
  const s=createGame(42)
  s.lineage=createLineage('trail')
  s.foods[0].seen=true
  s.sugar=25
  s.pathId='trunk'
  s.pathStarted=0
  s.pathEarned=false
  startRoad({start:0,attempt:1},[{sim:s}])
  command(s,{type:'trail',id:0,points:loop?[mark,s.home]:[mark]})
  command(s,{type:'repeat',id:0})
  const a=s.ants.find(a=>s.player===a.id)
  let nearest=Infinity
  const until=predicate=>{
    for(let j=0;j<30*85&&!predicate();j++){
      step(s)
      traits(s,1/30)
      if(a.load)nearest=Math.min(nearest,dist(a,mark))
    }
    assert.ok(predicate(),a.reason)
  }
  return {s,a,until,near:()=>nearest}
}
for(const [name,redirect] of [['none',[]],['first',[1]],['second',[2]],['both',[1,2]]]){
  test('Repeat returns, loaded bends replaced on '+name,()=>{
    const {s,a,until}=setup()
    for(const n of [1,2]){
      until(()=>!!a.load)
      assert.ok(a.path.some(p=>dist(p,mark)<1))
      if(redirect.includes(n))command(s,{type:'bend',x:1460,y:1280})
      until(()=>a.career.delivered===n)
      assert.ok(a.haul,'one-load detour retains Repeat')
    }
    assert.equal(s.stats.delivered,2)
    assert.equal(s.lineage.economy.runs,2-redirect.length)
    assert.equal(s.lineage.economy.bonus,redirect.length?0:1)
    assert.equal(!!s.trailPractice?.story,!redirect.length)
  })
}
for(const distance of [16,15,3,0]){
  test('H on the last straight segment at '+distance+' units keeps the marked return',()=>{
    const {s,a,until,near}=setup()
    until(()=>!!a.load&&dist(a,s.home)<=distance)
    assert.ok(near()<1,'actually walked the promised bend')
    if(distance)assert.deepEqual(a.path,[s.home])
    command(s,{type:'home'})
    until(()=>a.career.delivered===1)
    assert.equal(s.stats.delivered,1)
    assert.equal(s.lineage.economy.runs,1)
    assert.equal(s.road.patches[0]?.number,1)
  })
}
test('H near the entrance while a real bend still lies ahead loses trail credit',()=>{
  const {s,a,until,near}=setup(true)
  until(()=>!!a.load&&dist(a,s.home)<=3)
  assert.ok(a.path.some(p=>dist(p,mark)<1))
  assert.ok(near()>150)
  command(s,{type:'home'})
  until(()=>a.career.delivered===1)
  assert.equal(s.stats.delivered,1)
  assert.equal(s.lineage.economy.runs,0)
  assert.equal(s.road.patches[0],undefined)
})
