import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {advance,apply,createRegion,register,snapshot} from '../server/region.js'

const hash=w=>createHash('sha256').update(JSON.stringify(w)).digest('hex')
function opening(){
  const w=createRegion(42)
  for(const to of [3,4,7,8,183,184,187,188]){
    const p=register(w)
    apply(w,p,{type:'lesson',species:'guard',actions:['defend','defend','forage','nurse','nurse','nurse']})
    apply(w,p,{type:'found',to})
  }
  return w
}
test('simultaneous Fair Oaks and Auckland contests still include distant trail neighbors',()=>{
  const w=opening(),control=JSON.parse(JSON.stringify(w)),original=w.nodes[186].owner
  // Cinder's district stays connected to Bluff and Shore by two distinct
  // trails, even when another resident uses an unrelated crop in Auckland.
  assert.ok(w.nodes[3].links.includes(13))
  assert.ok(w.nodes[7].links.includes(17))
  // The control never reuses a failed contact check across harvests.
  for(let i=0;i<5;i++){
    advance(w,120)
    for(let j=0;j<8;j++)advance(control,15)
    assert.equal(hash(w),hash(control))
  }
  assert.ok(original&&!w.players[original-1].ai)
  assert.notEqual(w.nodes[186].owner,original)
  for(const p of w.players.filter(p=>!p.ai))
    assert.equal(hash(snapshot(w,p,'home')),hash(snapshot(control,control.players[p.id-1],'home')))
})

test('an incoming claim starts a contest after a quiet harvest in the same advance',()=>{
  const w=createRegion(42),p=register(w)
  apply(w,p,{type:'lesson',species:'guard',actions:['defend','defend','forage','nurse','nurse','nurse']})
  apply(w,p,{type:'found',to:6})
  advance(w,35)
  apply(w,p,{type:'claim',from:6,to:7})
  assert.equal(w.routes.at(-1).arrival,46)
  const restored=JSON.parse(JSON.stringify(w))
  advance(w,10)
  assert.equal(w.grounds?.[3],undefined)
  assert.equal(w.nodes[11].guard,6)
  advance(w,15)
  assert.equal(w.nodes[6].owner,p.id)
  assert.equal(w.grounds[3].workers[5].leg.start,60)
  advance(w,5)
  advance(restored,30)
  assert.equal(hash(w),hash(restored))
})
