import {fieldLayout,fieldLimit} from '../server/field.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,createRegion,register,snapshot} from '../server/region.js'

const copy=w=>JSON.parse(JSON.stringify(w))
function opening(){
  const w=createRegion(42)
  for(const p of w.players)p.ai=false
  for(const to of [4,3,7]){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
  }
  return w
}

test('one long settlement uses the new owner and the actual relief cost after a three-party contest',()=>{
  for(const defend of [false,true]){
    const w=opening(),[a,b,c]=w.players.slice(-3)
    if(defend){
      for(const step of [4,5,6])apply(w,b,{type:'scout',to:3,step})
      apply(w,b,{type:'teach',to:3})
    }
    advance(w,60)
    for(let i=0;i<2;i++)apply(w,a,{type:'claim',from:4,to:3})
    apply(w,c,{type:'claim',from:7,to:3})
    let split=copy(w)
    advance(w,300)
    while(split.tick<w.tick){
      if(split.tick>=75&&split.tick%15===14){
        const next=split.players.slice(-3).map(p=>snapshot(split,p,'home').me.food.nextStock)
        advance(split,1)
        assert.deepEqual(split.players.slice(-3).map(p=>p.stock),next)
        split=copy(split)
      }else advance(split,1)
    }
    assert.equal(w.nodes[2].owner,defend?b.id:c.id)
    if(defend)assert.equal(w.nodes[2].detour.uses,1)
    assert.deepEqual(copy(w),copy(split))
  }
})

test('the projected nurse charge and one-shot replay agree after the siege ends',()=>{
  const w=opening(),[a,b]=w.players.slice(-3)
  advance(w,120)
  apply(w,a,{type:'duty',action:'start',to:4})
  apply(w,b,{type:'claim',from:3,to:4})
  const split=copy(w)
  advance(split,11)
  const forecast=snapshot(split,split.players[a.id-1],'home').me.food
  assert.equal(forecast.nursing,5)
  advance(split,4)
  assert.equal(split.players[a.id-1].stock,forecast.nextStock)
  advance(w,300)
  while(split.tick<w.tick)advance(split,15)
  assert.deepEqual(copy(w),copy(split))
  assert.equal(a.duty.calls,1)
})

test('harvest capacity counts each away worker once and forgets returned workers across all three ground types',()=>{
  const w=opening(),owner=w.players.at(-3)
  function found(to){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  }
  const ridge=w.nodes.find(n=>n.name==='Vancouver Ridge').id
  const fig=found(5),shore=found(ridge)
  advance(w,73)
  apply(w,fig,{type:'forage',to:5,action:'move',x:140,y:85})
  apply(w,shore,{type:'forage',to:ridge,action:'move',x:135,y:345})
  apply(w,owner,{type:'forage',to:4,ground:3,action:'move',x:712,y:205})
  apply(w,owner,{type:'carrier',to:4,action:'leave',road:'root'})
  apply(w,owner,{type:'carrier',to:4,action:'return',road:'root'})
  const long=copy(w)
  const positions=fieldLayout(w)
  while(w.tick<105){
    advance(w,1)
    const sites=[4,5,ridge].map(id=>w.nodes[id-1])
    assert.deepEqual(w.nodes.map(n=>fieldLimit(w,n,positions)),w.nodes.map(n=>fieldLimit(w,n)))
    if(w.tick===75)assert.deepEqual(sites.map(n=>n.guard),[10,11,11])
    if(w.tick===105)assert.deepEqual(sites.map(n=>n.guard),[12,12,12])
  }
  advance(long,32)
  assert.deepEqual(copy(w),copy(long))
})
