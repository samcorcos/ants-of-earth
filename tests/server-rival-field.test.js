import test from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,register,apply,advance,snapshot,migrate} from '../server/region.js'

const at=(w,t)=>advance(w,t-w.tick)
const restore=w=>migrate(JSON.parse(JSON.stringify(w)))
const cinder=w=>snapshot(w,w.players[32],'home').grounds.find(g=>g.id===1).workers[0]

function opening(mode,attack=false,seed=42){
  const w=createRegion(seed)
  for(const to of attack?[2,5]:[2]){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
  }
  if(mode==='cancel'){
    const go={type:'forage',to:2,ground:1}
    apply(w,w.players[32],{...go,action:'move',x:815,y:56})
    apply(w,w.players[32],{...go,action:'home'})
  }
  return w
}

test('Oak knoll works the next fruit despite silence, inspection or an immediately cancelled walk',()=>{
  for(const mode of ['idle','inspect','cancel']){
    let w=opening(mode)
    if(mode==='inspect')for(let t=1;t<=14;t++){at(w,t);cinder(w)}
    at(w,15)
    assert.equal(w.nodes[0].guard,6)
    assert.equal(cinder(w).leg.start,15)
    assert.equal(cinder(w).route,undefined)
    at(w,30)
    assert.equal(cinder(w).load,1)
    w=restore(w)
    at(w,45)
    assert.equal(w.players[0].stock,24)
    assert.equal(w.players[32].stock,21)
    at(w,90)
    assert.equal(cinder(w).leg.start,90)
    at(w,120)
    assert.equal(w.grounds[1].ready[0],145)
    at(w,150)
    assert.equal(cinder(w),null)
    if(mode!=='cancel')assert.equal(w.grounds[1],undefined)
  }
})

test('an incoming raid keeps the guard home. Wait for a visible departure to take the same gate',()=>{
  for(const mode of ['idle','inspect','cancel'])for(const wait of [false,true]){
    let w=opening(mode,true)
    const raid=()=>apply(w,w.players[32],{type:'raid',from:2,to:1})
    at(w,6)
    if(!wait)raid()
    if(mode==='inspect')cinder(w)
    at(w,17)
    const s=snapshot(w,w.players[32],'home')
    assert.equal(s.nodes.find(n=>n.id===1).guard,wait?6:5)
    assert.equal(!!cinder(w)?.away,wait)
    if(wait)raid()
    at(w,21)
    apply(w,w.players[33],{type:'claim',from:5,to:1})
    at(w,25)
    if(wait)assert.equal(cinder(w).load,1)
    const reopened=restore(w)
    at(w,33)
    at(reopened,33)
    assert.deepEqual(JSON.parse(JSON.stringify(w)),JSON.parse(JSON.stringify(reopened)))
    assert.equal(w.nodes[0].owner,wait?w.players[33].id:1)
    at(w,90)
    assert.equal(w.nodes[0].owner,wait?w.players[33].id:1)
  }
})

test('an absent neighbor still contests a crop, distant AI-only fields stay asleep',()=>{
  for(const seed of [42,93,507]){
    const w=opening('idle',false,seed)
    at(w,15)
    assert.equal(cinder(w).leg.start,15)
    assert.deepEqual(Object.keys(w.grounds),['1'])
    const distant=createRegion(seed)
    at(distant,90)
    assert.equal(distant.grounds,undefined)
    assert.equal(distant.field,undefined)
    assert.equal(distant.shore,undefined)
  }
})

test('cancelling a walk cannot draw the seventh guard away before the first possible claim',()=>{
  for(const mode of ['idle','inspect','cancel']){
    const w=opening(mode,true)
    if(mode==='inspect')cinder(w)
    at(w,6)
    apply(w,w.players[32],{type:'raid',from:2,to:1})
    at(w,15)
    assert.equal(w.nodes[0].guard,7)
    apply(w,w.players[33],{type:'claim',from:5,to:1})
    at(w,27)
    assert.equal(w.nodes[0].guard,0)
    assert.equal(w.nodes[0].owner,1)
    at(w,90)
    assert.equal(w.nodes[0].owner,1)
  }
})
