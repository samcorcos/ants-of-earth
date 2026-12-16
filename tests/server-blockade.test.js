import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,createRegion,register,RuleError,snapshot} from '../server/region.js'

const root=[4,5,6],moss=[1,2,3,6]
const restart=w=>JSON.parse(JSON.stringify(w))
function scenario(path=root,spy=true){
  const w=createRegion(42)
  for(const [to,run] of [[4,'afantnnnn'],[3,'bpbntbbnn']]){
    const p=register(w)
    apply(w,p,{type:'yardRun',path:run})
    apply(w,p,{type:'found',to})
  }
  teach(w,path)
  advance(w,60)
  if(spy===true)attack(w,'watch')
  attack(w,'claim')
  attack(w,'claim')
  if(spy==='last')attack(w,'watch')
  advance(w,11)
  return w
}
function attack(w,type){
  apply(w,w.players.at(-2),{type,from:4,to:3})
}
function teach(w,path){
  const player=w.players.at(-1)
  if(w.nodes[2].detour?.taught)apply(w,player,{type:'recall',to:3})
  for(const step of path)apply(w,player,{type:'scout',to:3,step})
  apply(w,player,{type:'teach',to:3})
}
function sweep(w){
  apply(w,w.players.at(-1),{type:'sweep',to:3})
}
function visible(w){
  return snapshot(w,w.players.at(-1),0).nodes.find(n=>n.id===3)
}
function resume(w,to){
  advance(w,to-w.tick)
  return restart(w)
}

test('unobserved Root wins the longer siege, while a covered Moss patrol survives a hostile scout',()=>{
  for(const [path,spy,guards,stock,held] of [
    [root,false,7,18,true],[root,true,2,24,false],[moss,true,5,21,true]
  ]){
    let w=scenario(path,spy)
    const b=w.players.at(-1)
    assert.equal(visible(w).guard,guards)
    assert.equal(b.stock,stock)
    assert.equal(visible(w).detour.rootClosedUntil,spy?146:undefined)
    assert.equal(w.nodes[2].detour.rootClosedUntil,undefined)
    assert.equal(snapshot(w,w.players.at(-2),0).nodes.find(n=>n.id===3).detour,undefined)
    w=resume(w,105)
    attack(w,'claim')
    w=resume(w,116)
    assert.equal(w.nodes[2].owner===b.id,held)
    if(!held){
      assert.equal(w.nodes[2].detour,undefined)
      assert.match(w.players.at(-1).milestones.defeat.text,/scout blocked Root/)
      assert.deepEqual(w.players.at(-1).home,b.home)
    }
  }
})

test('sweeping costs a guard and one stock before dispatch, while scouting again preserves the cooldown',()=>{
  const start=scenario()
  for(const choice of ['sweep','moss','change']){
    let w=restart(start)
    const b=w.players.at(-1)
    if(choice==='sweep'){
      sweep(w)
      assert.equal(w.nodes[2].guard,6)
      assert.equal(b.stock,17)
      assert.equal(visible(w).watched,undefined)
      assert.throws(()=>sweep(w),RuleError)
    }else{
      teach(w,moss)
      assert.equal(w.nodes[2].guard,5)
      assert.equal(b.stock,21)
    }
    w=resume(w,105)
    attack(w,'claim')
    w=resume(w,116)
    if(choice==='change')teach(w,root)
    w=resume(w,145)
    assert.equal(visible(w).detour.uses,1)
    assert.equal(visible(w).detour.readyAt,146)
    w=resume(w,150)
    assert.equal(visible(w).detour.uses,2)
    assert.equal(visible(w).detour.rootClosedUntil,undefined)
    assert.equal(w.nodes[2].guard,choice==='sweep'?6:choice==='change'?5:3)
    attack(w,'claim')
    w=resume(w,161)
    assert.equal(w.nodes[2].owner===b.id,choice!=='moss')
    assert.equal(w.players.at(-1).stock,choice==='sweep'?17:choice==='change'?21:36)
  }
})

test('a pact with the observer reopens Root. Clearing never borrows a guard or spends missing stock',()=>{
  const w=scenario(),a=w.players.at(-2),b=w.players.at(-1)
  apply(w,b,{type:'offer',to:a.id})
  apply(w,a,{type:'accept',to:b.id})
  assert.equal(visible(w).detour.rootClosedUntil,undefined)
  advance(w,4)
  assert.equal(w.nodes[2].guard,7)
  assert.equal(w.nodes[2].detour.uses,1)
  const poor=scenario()
  poor.nodes[2].guard=1
  assert.throws(()=>sweep(poor),RuleError)
  poor.nodes[2].guard=2
  poor.players.at(-1).stock=6
  sweep(poor)
  assert.equal(poor.nodes[2].guard,1)
  assert.equal(poor.nodes[2].detour.uses,0)
  assert.equal(poor.players.at(-1).stock,5)
  advance(poor,4)
  assert.equal(poor.nodes[2].guard,6)
})

test('a late scout cannot undo a delivery already resolved during the same second',()=>{
  const before=scenario(root,true),after=scenario(root,'last')
  assert.equal(visible(before).detour.rootClosedUntil,146)
  assert.equal(visible(after).detour.rootClosedUntil,146)
  assert.equal(visible(before).detour.uses,0)
  assert.equal(visible(after).detour.uses,1)
  assert.equal(visible(after).guard,7)
  assert.equal(after.players.at(-1).stock,18)
})
