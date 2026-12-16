import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {advance,apply,migrate,snapshot,RuleError,VERSION,createRegion,register} from '../server/region.js'

const loaded=()=>JSON.parse(gunzipSync(readFileSync(new URL('fixtures/frontier/root-v4.json.gz',import.meta.url))))
const save=w=>migrate(JSON.parse(JSON.stringify(w)))
const tick=(w,t)=>advance(w,t-w.tick)
const gate=w=>w.nodes[2]
const owner=w=>w.players[33]
const carry=(w,action,road)=>apply(w,owner(w),{type:'carrier',to:3,action,road})
const wave=w=>apply(w,w.players[34],{type:'claim',from:7,to:3})
function raid(out='root',back='moss',departure=71,arrival=90){
  let w=migrate(loaded())
  if(out!=='quick'){
    apply(w,owner(w),{type:'recall',to:3})
    tick(w,departure)
    carry(w,'leave',out)
    tick(w,departure+2)
    carry(w,'return',back)
  }
  tick(w,arrival-12)
  wave(w)
  wave(w)
  return save(w)
}

test('v4 quick Root and all inbound expeditions survive migration, JSON restore and another minute',()=>{
  const w=migrate(loaded())
  assert.equal(loaded().version,4)
  assert.deepEqual(w,{...loaded(),version:VERSION})
  tick(w,71)
  assert.equal(gate(w).detour.uses,1)
  assert.equal(gate(w).guard,7)
  const split=save(w)
  for(let i=0;i<60;i++)advance(split,1)
  advance(w,60)
  assert.deepEqual(save(split),save(w))
})
test('scouting both legs buys exactly one second. Late, exposed, conservative and instant routes lose',()=>{
  for(const [out,back,departure,arrival,expected] of [
    ['quick',null,71,90,false],['root','root',71,90,false],['moss','moss',71,90,false],
    ['root','moss',71,90,true],['root','moss',72,90,false],['root','moss',71,89,false]
  ]){
    let w=raid(out,back,departure,arrival)
    if(expected){
      assert.equal(gate(w).guard,1)
      assert.equal(gate(w).detour.freight.run.load,8)
      assert.equal(snapshot(w,w.players[32],0).nodes.find(n=>n.id===3).detour,undefined)
      for(let t=80;t<=88;t+=2){
        tick(w,t)
        assert.equal(gate(w).guard,1)
        w=save(w)
      }
      tick(w,89)
      assert.equal(gate(w).guard,10)
      assert.equal(gate(w).detour.uses,1)
    }
    tick(w,arrival)
    assert.equal(gate(w).owner,expected?34:35)
    if(!expected)assert.equal(gate(w).detour,undefined)
  }
})
test('a scout can kill an exposed carrier. Dropping the load on approach saves one guard, never the fee',()=>{
  const w=raid('root','root')
  assert.throws(()=>carry(w,'return','moss'),RuleError)
  assert.throws(()=>carry(w,'teach'),RuleError)
  assert.throws(()=>carry(w,'leave','moss'),RuleError)
  assert.throws(()=>apply(w,w.players[32],{type:'carrier',to:3,action:'drop'}),RuleError)
  const other=save(w)
  tick(w,83)
  assert.match(gate(w).detour.freight.report,/Lost one guard/)
  assert.equal(gate(w).guard,1)
  // There is no escape after committing to the exposed segment.
  tick(other,80)
  carry(other,'drop')
  tick(other,83)
  assert.equal(gate(other).guard,1)
  const safe=raid()
  carry(safe,'drop')
  tick(safe,83)
  assert.equal(gate(safe).guard,2)
  assert.equal(owner(safe).stock,owner(w).stock)
  assert.throws(()=>carry(safe,'teach'),RuleError)
  assert.equal(gate(safe).detour.readyAt,146)
})

test('ignoring the worker at Stores loses a full load and she comes back on foot',()=>{
  const w=migrate(loaded())
  apply(w,owner(w),{type:'recall',to:3})
  tick(w,71)
  carry(w,'leave','root')
  tick(w,77)
  assert.equal(gate(w).detour.freight.run.phase,'stores')
  const split=save(w)
  tick(split,97)
  assert.equal(gate(split).detour.freight.run.phase,'retreat')
  tick(split,100)
  assert.equal(gate(split).guard,1)
  tick(split,101)
  assert.equal(gate(split).guard,2)
  assert.equal(gate(split).detour.uses,0)
  tick(w,101)
  assert.deepEqual(save(w),save(split))
})

test('a repeated route can save two waves or cost the guard that would repel one. Drop the cargo in time',()=>{
  const opening=migrate(loaded())
  apply(opening,owner(opening),{type:'recall',to:3})
  tick(opening,71)
  carry(opening,'leave','root')
  tick(opening,77)
  carry(opening,'return','moss')
  tick(opening,89)
  for(const [mode,hits,arrival,hold] of [
    ['idle',1,182,true],['auto',1,182,false],['drop',1,182,true],
    ['idle',2,184,false],['auto',2,184,true],['drop',2,184,false],['auto',2,183,false]
  ]){
    let w=save(opening)
    if(mode!=='idle')carry(w,'teach')
    tick(w,120)
    apply(w,owner(w),{type:'policy',policy:'harvest'})
    tick(w,123)
    wave(w)
    tick(w,150)
    assert.equal(gate(w).guard,5)
    assert.equal(gate(w).detour.freight.run,undefined)
    tick(w,165)
    assert.equal(gate(w).guard,mode==='idle'?5:4)
    assert.equal(owner(w).stock,mode==='idle'?41:33)
    tick(w,arrival-11)
    for(let i=0;i<hits;i++)apply(w,w.players[32],{type:'claim',from:4,to:3})
    w=save(w)
    if(mode==='drop')carry(w,'drop')
    tick(w,arrival)
    assert.equal(gate(w).owner,hold?34:33)
    if(hold){
      assert.equal(gate(w).detour.uses,mode==='auto'?2:1)
      assert.equal(gate(w).guard,mode==='auto'?2:0)
    }
  }
})

test('trade delivered at the turn supplies a ninth guard. Sending a second later misses the load',()=>{
  for(const send of [null,15,16]){
    const w=createRegion(42)
    const [a,b,c,d]=[4,13,3,8].map(to=>{
      const p=register(w)
      for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
      apply(w,p,{type:'found',to})
      return p
    })
    apply(w,a,{type:'offer',to:b.id})
    apply(w,b,{type:'accept',to:a.id})
    if(send){
      tick(w,send)
      apply(w,a,{type:'trade',from:4,to:13})
    }
    tick(w,92)
    for(const action of ['leave','return'])apply(w,a,{type:'carrier',to:4,action,road:'root'})
    apply(w,a,{type:'watch',from:4,to:3})
    for(let i=0;i<2;i++)apply(w,c,{type:'claim',from:3,to:4})
    tick(w,96)
    for(let i=0;i<2;i++)apply(w,d,{type:'claim',from:8,to:4})
    const site=w.nodes[3]
    tick(w,98)
    assert.equal(site.detour.freight.run.load,send===15?9:8)
    tick(w,107)
    assert.equal(site.guard,send===15?10:9)
    tick(w,108)
    assert.equal(site.owner,send===15?a.id:d.id)
  }
})
