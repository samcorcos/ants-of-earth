import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,snapshot,createRegion,advance,register} from '../server/region.js'

function qualify(w){
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    apply(w,p,{type:'yard',action})
  return p
}

function late(){
  const w=createRegion(152)
  for(const to of [13,14,17,18]){
    const p=qualify(w)
    apply(w,p,{type:'found',to})
    if(to<17)apply(w,p,{type:'outpost',enabled:true})
  }
  advance(w,1800)
  return {w,p:qualify(w)}
}
const wild=(w,r=12)=>w.nodes.filter(n=>n.region===r&&!n.owner)
const mark=(w,p)=>w.nodes.find(n=>n.owner===p.id)
const flight={type:'found',to:148,scouted:true}
test('the late player can commit to a district without revealing claims on the recommendation',()=>{
  const {w,p}=late()
  const exact=structuredClone(w),other=exact.players.at(-1)
  assert.ok(w.routes.some(r=>r.type==='claim'&&r.to===148&&r.arrival===1812))
  const s=snapshot(w,p,12)
  assert.equal(s.me.landing.id,148)
  assert.ok(!s.routes.some(r=>r.to===148))
  const idle=structuredClone(w)
  idle.routes=idle.routes.filter(r=>r.to!==148)
  assert.deepEqual(snapshot(idle,idle.players.at(-1),12),s)
  apply(idle,idle.players.at(-1),flight)
  assert.equal(mark(idle,p).id,148)
  apply(exact,other,{type:'found',to:148})
  apply(w,p,flight)
  assert.equal(mark(w,p).id,153)
  assert.equal(p.stock,12)
  assert.equal(mark(w,p).guard,5)
  assert.equal(mark(w,p).readyAt,1920)
  assert.throws(()=>apply(w,p,flight),/existing nest/)
  assert.equal(p.stock,12)
  advance(exact,75)
  advance(w,75)
  assert.equal(mark(exact,other),undefined)
  assert.equal(mark(w,p).id,153)
})

test('if every opening is exposed, commit without a free reroll, ordinary combat still resolves',()=>{
  const {w,p}=late()
  const hit=w.routes.find(r=>r.to===148&&r.type==='claim')
  // Controlled fixture. Keep the real party for 148 and mark all other
  // openings in that district as threatened for the same protection window.
  for(const n of wild(w))if(n.id!==148)w.routes.push({...hit,to:n.id})
  const before=snapshot(w,p,12)
  assert.equal(before.me.landing.id,148)
  assert.ok(!before.routes.some(r=>wild(w).some(n=>n.id===r.to)))
  apply(w,p,flight)
  assert.equal(mark(w,p).id,148)
  assert.equal(p.stock,12)
  advance(w,12)
  assert.equal(mark(w,p).guard,0)
})
test('no use of a stale landing or involuntary additional spend',()=>{
  const {w,p}=late()
  assert.throws(()=>apply(w,p,{...flight,rally:true}))
  assert.throws(()=>apply(w,p,{...flight,to:152}),/occupied/)
  assert.equal(p.stock,20)
  assert.ok(!mark(w,p))
})
