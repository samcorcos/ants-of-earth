import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,apply,advance,register,snapshot} from '../server/region.js'

function world() {
  const w=createRegion()
  // Freeze independent rivals to isolate these two human commanders.
  for(const p of w.players)p.ai=false
  return w
}
function join(w,to) {
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    apply(w,p,{type:'yard',action})
  if(to)apply(w,p,{type:'found',to})
  return p
}
const start={type:'duty',action:'start',to:4}
const stop={type:'duty',action:'stop',to:4}
const claim=(from,to)=>({type:'claim',from,to})

test('a nurse shift spends real food under siege and cannot borrow the protected twelve',()=>{
  const w=world(),a=join(w,4),b=join(w,3)
  assert.throws(()=>apply(w,a,start),/mature nest/)
  advance(w,120)
  assert.throws(()=>apply(w,b,start),/own nest/)
  const before=a.stock
  apply(w,a,start)
  assert.equal(a.stock,before-12)
  assert.throws(()=>apply(w,a,start),/one nest/)
  assert.throws(()=>apply(w,a,{type:'policy',policy:'harvest'}),/Stand down/)
  for(const type of ['claim','raid'])assert.throws(()=>apply(w,a,{type,from:4,to:3}),/Stand down/)
  apply(w,a,{type:'outpost',enabled:true})
  apply(w,b,claim(3,4))
  advance(w,11)
  assert.equal(w.nodes[3].guard,7)
  const poorer=structuredClone(w)
  poorer.players[a.id-1].stock=12
  const forecast=snapshot(w,a,'home').me.food
  assert.equal(forecast.nursing,5)
  advance(w,4)
  advance(poorer,4)
  assert.equal(w.nodes[3].guard,9)
  assert.equal(a.stock,forecast.nextStock)
  assert.equal(a.duty.calls,1)
  assert.equal(poorer.nodes[3].guard,7)
  assert.equal(poorer.players[a.id-1].duty.calls,0)
  assert.equal(w.routes.some(r=>r.owner===a.id),false)
  assert.ok(w.nodes[3].siegeUntil>w.tick)
  apply(w,a,stop)
  assert.match(a.milestones.duty.text,/2 reserve guards for 17 stock/)
  assert.throws(()=>apply(w,a,start),/world day/)
  apply(w,a,{type:'policy',policy:'harvest'})
})

test('the deadline falls between harvests and survives serialized replay without accidental renewal',()=>{
  const w=world(),a=join(w,4)
  advance(w,121)
  apply(w,a,start)
  const clone=JSON.parse(JSON.stringify(w))
  advance(w,28799)
  assert.ok(a.duty)
  advance(w,1)
  assert.equal(a.duty,undefined)
  assert.equal(a.milestones.duty.tick,28921)
  assert.throws(()=>apply(w,a,start),/world day/)
  advance(w,57600)
  advance(clone,86400)
  assert.deepEqual(JSON.parse(JSON.stringify(w)),JSON.parse(JSON.stringify(clone)))
  apply(w,a,start)
  assert.equal(a.duty.calls,0)
})

test('advance relief requires an actual loss and trades provisions and a later team for immediate strength',()=>{
  const w=world(),a=join(w),b=join(w,3)
  const escorted={type:'found',to:4,rally:true}
  assert.throws(()=>apply(w,a,escorted),/lost foothold/)
  apply(w,a,{type:'found',to:4})
  advance(w,45)
  apply(w,b,claim(3,4))
  apply(w,b,claim(3,4))
  advance(w,45)
  apply(w,b,claim(3,4))
  advance(w,11)
  assert.ok(a.recovering)
  assert.match(a.milestones.defeat.text,/took Mill pond/)
  assert.equal(a.home.brood,3)
  const before=a.stock
  const alternative=structuredClone(w)
  apply(w,a,{...escorted,to:8})
  assert.equal(a.stock,before-20)
  assert.equal(a.relief,1)
  assert.equal(w.nodes[7].guard,12)
  assert.equal(snapshot(w,a,0).nodes.find(n=>n.id===8).food.demand,3)
  assert.equal(a.recovering,undefined)
  const ordinary=alternative.players[a.id-1]
  apply(alternative,ordinary,{type:'found',to:8})
  assert.equal(ordinary.stock,before-8)
  assert.equal(ordinary.relief,2)
  assert.equal(alternative.nodes[7].guard,5)
  assert.equal(snapshot(alternative,ordinary,0).nodes.find(n=>n.id===8).food.demand,0)
})

test('allied relief and a remote outpost loss survive unrelated messages without revealing private history',()=>{
  const w=world(),a=join(w,4),b=join(w,3),c=join(w,15)
  apply(w,b,{type:'offer',to:a.id})
  apply(w,a,{type:'accept',to:b.id})
  advance(w,15)
  apply(w,b,{type:'supply',from:3,to:4})
  advance(w,30)
  apply(w,a,claim(4,13))
  advance(w,105)
  apply(w,a,claim(13,14))
  advance(w,120)
  for(let i=0;i<2;i++)apply(w,c,claim(15,14))
  advance(w,30)
  apply(w,c,claim(15,14))
  advance(w,15)
  assert.equal(a.recovering,undefined)
  for(let i=0;i<20;i++){
    apply(w,b,{type:'offer',to:a.id})
    apply(w,a,{type:'accept',to:b.id})
    advance(w,300)
  }
  const mine=snapshot(w,a,0).me
  assert.equal(mine.milestones.received.tick,26)
  assert.equal(mine.milestones.loss.site,14)
  assert.equal(mine.milestones.loss.region,1)
  assert.match(mine.milestones.pact.text,/expired/)
  assert.ok(mine.chronicle.every(line=>!line.includes('Reinforcements arrived.')))
  assert.ok(Object.keys(mine.milestones).length<=10)
  const theirs=snapshot(w,c,0)
  assert.ok(!JSON.stringify(theirs).includes(mine.milestones.received.text))
  assert.equal(theirs.players.find(p=>p.id===a.id).milestones,undefined)
})

test('the relay’s betrayal remains in all three private records after the pacts expire',()=>{
  const w=world(),a=join(w,2),b=join(w,3),c=join(w,7),observer=join(w,8)
  for(const partner of [a,c]){
    apply(w,b,{type:'offer',to:partner.id})
    apply(w,partner,{type:'accept',to:b.id})
  }
  advance(w,15)
  for(const [p,action] of [[b,'offer'],[c,'pledge'],[a,'send'],[b,'divert']])
    apply(w,p,{type:'corridor',action,from:2,via:3,to:7,id:1})
  assert.equal(b.milestones.diversion,undefined)
  advance(w,3600)
  for(const p of [a,b,c]){
    assert.equal(p.milestones.diversion.tick,26)
    assert.match(p.milestones.diversion.text,/diverted relief at Rose gate/)
  }
  assert.ok(!JSON.stringify(snapshot(w,observer,0)).includes(b.milestones.diversion.text))
})
