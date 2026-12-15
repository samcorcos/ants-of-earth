import {test} from 'node:test'
import assert from 'node:assert/strict'
import {register,createRegion,apply,advance,snapshot} from '../server/region.js'

function settle(w,to) {
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse']) apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to})
  return p
}
function pact(w,a,b) {
  apply(w,a,{type:'offer',to:b.id})
  apply(w,b,{type:'accept',to:a.id})
}
const events=(s,p)=>s.evidence.find(r=>r.id===p.id)?.events??[]

test('Mill pond falls unless an observer sees the crossing, negotiates and spends guards to intervene',()=>{
  const w=createRegion()
  const a=settle(w,3),b=settle(w,4),c=settle(w,13)
  apply(w,b,{type:'policy',policy:'harvest'})
  advance(w,45)
  const checkpoint=JSON.stringify(w)
  for(const decision of ['no scout','cleared','declined','helped']) {
    const state=JSON.parse(checkpoint)
    const [observer,farmer,rival]=[a,b,c].map(p=>state.players[p.id-1])
    if(decision!=='no scout') apply(state,observer,{type:'watch',from:3,to:4})
    advance(state,15)
    for(let i=0;i<2;i++) apply(state,rival,{type:'claim',from:13,to:4})
    if(decision==='cleared'){
      const before=farmer.stock
      apply(state,farmer,{type:'sweep',to:4})
      assert.equal(farmer.stock,before-1)
      assert.equal(state.nodes[3].guard,8)
      assert.throws(()=>apply(state,farmer,{type:'sweep',to:4}))
    }
    advance(state,12)
    const visible=snapshot(state,observer,0).routes.filter(r=>r.to===4)
    const canSee=['declined','helped'].includes(decision)
    assert.equal(visible.length,canSee?2:0)
    if(canSee) pact(state,observer,farmer)
    advance(state,48)
    apply(state,farmer,{type:'claim',from:4,to:8})
    advance(state,5)
    if(decision==='helped') apply(state,observer,{type:'supply',from:3,to:4})
    advance(state,18)
    assert.equal(state.nodes[3].owner,decision==='helped'?farmer.id:rival.id)
    assert.equal(state.nodes[3].guard,2)
    assert.equal(events(snapshot(state,farmer),observer).length,Number(decision==='helped'))
  }
})

test('a well-staffed AI can spend the same guard and stock on a sweep',()=>{
  const w=createRegion()
  const a=settle(w,2)
  apply(w,a,{type:'watch',from:2,to:1})
  advance(w,11)
  const owner=w.players[0]
  assert.equal(snapshot(w,owner).nodes[0].watched,true)
  assert.equal(snapshot(w,a).me.watch.until,86)
  advance(w,49)
  assert.equal(snapshot(w,owner).nodes[0].watched,undefined)
  assert.equal(snapshot(w,a).me.watch,undefined)
  assert.ok(a.chronicle.some(line=>line.includes('turned away a scout')))
})

test('losing the departure nest cuts the scout off even if the trail is recovered',()=>{
  const w=createRegion()
  const a=settle(w,3),b=settle(w,7)
  settle(w,13)
  advance(w,15)
  apply(w,a,{type:'watch',from:3,to:4})
  apply(w,a,{type:'claim',from:3,to:2})
  apply(w,b,{type:'claim',from:7,to:3})
  advance(w,11)
  assert.equal(snapshot(w,a).me.watch.to,4)
  advance(w,1)
  assert.equal(w.nodes[2].owner,b.id)
  assert.equal(snapshot(w,a).me.watch,undefined)
  assert.equal(snapshot(w,a).nodes[12].guard,undefined)
  advance(w,18)
  apply(w,b,{type:'claim',from:3,to:4})
  apply(w,a,{type:'claim',from:2,to:3})
  advance(w,11)
  assert.equal(w.nodes[2].owner,a.id)
  assert.equal(snapshot(w,a).me.watch,undefined)
})

test('a useful delivery and a subsequent attack on a former partner both remain public after reload',()=>{
  const w=createRegion()
  for(const p of w.players) p.ai=false
  const a=settle(w,6),b=settle(w,7),outside=settle(w,3)
  pact(w,a,b)
  advance(w,15)
  apply(w,a,{type:'supply',from:6,to:7})
  assert.equal(events(snapshot(w,outside),a).length,0)
  advance(w,11)
  assert.equal(events(snapshot(w,outside),a)[0].kind,'aid')
  advance(w,274)
  assert.equal(w.deals.length,0)
  for(let i=0;i<3;i++) apply(w,a,{type:'raid',from:6,to:7})
  advance(w,11)
  const replay=JSON.parse(JSON.stringify(w))
  const view=snapshot(replay,replay.players[outside.id-1])
  assert.deepEqual(events(view,a).map(e=>[e.kind,!!e.recent]),[
    ['repelled raid',true],['repelled raid',true],['aid',false]
  ])
  assert.equal(view.players.find(p=>p.id===a.id).former,undefined)
  assert.equal(view.nodes[5].guard,undefined)
  assert.ok(!view.log.some(line=>line.includes('guards remain')))
  advance(w,289)
  apply(w,a,{type:'raid',from:6,to:7})
  advance(w,11)
  assert.equal(events(snapshot(w,outside),a)[0].recent,undefined)
})

test('a full receiving nest and an interrupted trade create no public aid record',()=>{
  const w=createRegion()
  for(const p of w.players) p.ai=false
  const a=settle(w,4),b=settle(w,13)
  pact(w,a,b)
  advance(w,60)
  apply(w,a,{type:'supply',from:4,to:13})
  advance(w,180)
  apply(w,a,{type:'trade',from:4,to:13})
  advance(w,83)
  assert.deepEqual(events(snapshot(w,b),a),[])
})

test('a completed exchange is visible by place and date, without revealing reserves or expedition plans',()=>{
  const w=createRegion()
  const a=settle(w,4),b=settle(w,13),c=settle(w,7)
  pact(w,a,b)
  apply(w,a,{type:'trade',from:4,to:13})
  assert.equal(snapshot(w,c).routes.length,0)
  advance(w,83)
  const external=snapshot(w,c)
  assert.deepEqual(events(external,a),[{tick:83,site:'Bluff',region:1,other:b.name,kind:'trade',help:true}])
  assert.deepEqual(external.players.find(p=>p.id===a.id),{id:a.id,name:a.name})
})
