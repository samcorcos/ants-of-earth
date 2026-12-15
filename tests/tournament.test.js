import assert from 'node:assert/strict'
import {test} from 'node:test'
import {command,createGame,step} from '../src/sim.js'

function advance(s,seconds,until){
  for(let t=0;t<seconds*30&&!until?.();t++)step(s)
  if(until)assert.ok(until())
}
function inbound(){
  const s=createGame(39637),a=s.ants[0]
  const {x,y}=s.foods[1]
  command(s,{type:'move',x,y})
  advance(s,20,()=>s.foods[1].seen)
  command(s,{type:'food',id:1})
  advance(s,20,()=>!!a.load)
  assert.equal(a.task,'home')
  assert.equal(a.load,'protein')
  assert.ok(!a.inside&&a.path.length)
  return {s,a}
}

test('a surface dig order survives the return route, a save, and unloading',()=>{
  const {s,a}=inbound(),path=a.path
  command(s,{type:'auto'})
  command(s,{type:'dig'})
  command(s,{type:'dig'})
  assert.equal(a.auto,false)
  assert.equal(a.path,path)
  assert.equal(a.afterDrop.type,'dig')
  const loaded=JSON.parse(JSON.stringify(s))
  advance(loaded,65,()=>loaded.rooms===1)
  assert.equal(loaded.stats.delivered,1)
  assert.equal(loaded.protein,1)
  assert.equal(loaded.ants[0].afterDrop,null)
})

test('feeding after pickup uses the protein that is still in transit',()=>{
  const {s,a}=inbound()
  assert.equal(s.protein,0)
  command(s,{type:'dig'})
  command(s,{type:'feed'})
  assert.equal(a.afterDrop.type,'feed')
  advance(s,30,()=>s.stats.fed===1)
  assert.equal(s.stats.delivered,1)
  assert.equal(s.protein,0)
  assert.equal(s.rooms,0)
})

test('manual steering, retreat and explicit cancellation replace the pending chamber job',()=>{
  for(const order of [{type:'move',x:650,y:800},{type:'drive',dx:1,dy:0},{type:'cancel'},{type:'retreat'}]){
    const {s,a}=inbound()
    command(s,{type:'dig'})
    command(s,order)
    assert.equal(a.afterDrop,null)
    command(s,{type:'drop'})
    advance(s,60)
    assert.equal(s.stats.delivered,1)
    assert.equal(s.rooms,0)
  }
})

test('an ambush cannot leave an unrelated future delivery with an old excavation order',()=>{
  const {s,a}=inbound()
  command(s,{type:'dig'})
  Object.assign(s.ants[1],{x:a.x,y:a.y,task:'idle',auto:false})
  advance(s,2,()=>a.task==='flee')
  assert.equal(a.afterDrop,null)
  assert.equal(a.load,null)
  assert.equal(s.stats.delivered,0)
})
