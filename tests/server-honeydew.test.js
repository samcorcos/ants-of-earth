import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,snapshot} from '../server/region.js'
import {populate} from './honeydew-pairs.js'

// Reproduce the ordinary one-day landing on seed 52 once. These sessions
// receive the same sites, allies, AI pressure and resources in every branch.
const base=populate(52)
const day=86400

function opening(){
  const w=structuredClone(base)
  const [a,b,c]=[29,30,34].map(id=>w.nodes[id-1])
  const [left,right,rival]=[a,b,c].map(n=>w.players[n.owner-1])
  const at=t=>advance(w,day+t-w.tick)
  const pact=()=>{
    apply(w,left,{type:'offer',to:right.id})
    apply(w,right,{type:'accept',to:left.id})
  }
  function teach(p,n,path){
    for(const step of path)apply(w,p,{type:'scout',to:n.id,step})
    apply(w,p,{type:'teach',to:n.id})
  }
  const moss=()=>teach(left,a,[1,2,3,6])
  const root=()=>teach(right,b,[4,5,6])
  const send=()=>apply(w,left,{type:'tend',from:a.id,to:b.id,partner:right.id})
  const answer=()=>apply(w,right,{type:'tend',from:b.id,to:a.id,partner:left.id})
  const supply=()=>apply(w,left,{type:'supply',from:a.id,to:b.id})
  const attack=()=>apply(w,rival,{type:'claim',from:c.id,to:b.id})
  return {w,a,b,c,left,right,rival,at,pact,teach,moss,root,send,answer,supply,attack}
}

test('both workers must follow complementary trails under their own orders',()=>{
  const {w,a,b,left,right,rival,at,pact,teach,moss,send,answer}=opening()
  assert.throws(send,/pact/)
  pact()
  assert.throws(send,/Lead a worker/)
  moss()
  at(10)
  assert.throws(()=>apply(w,left,{type:'tend',from:a.id,to:b.id,partner:rival.id}),/partner changed/)
  send()
  assert.throws(send,/proposed/)
  assert.deepEqual([left.stock,a.guard,right.stock,b.guard],[7,4,12,5])
  teach(right,b,[1,2,3,6])
  assert.throws(answer,/other trail/)
  assert.deepEqual([right.stock,b.guard],[12,5])
  assert.equal(snapshot(w,rival,'home').deals.length,0)
  assert.ok(!snapshot(w,rival,'home').routes.some(r=>r.type==='tend'))
  at(289)
  assert.throws(answer,/pact would expire/)
  at(300)
  assert.equal(w.deals.length,0)
  assert.equal(a.bed,undefined)
  assert.equal(b.bed,undefined)
  assert.match(left.chronicle.join(' '),/aphid patch failed/)
})

test('both arrivals are needed, a restart in transit preserves food accounting and expiry',()=>{
  const {w,a,b,left,right,at,pact,moss,root,send,answer}=opening()
  pact()
  moss()
  root()
  at(10)
  send()
  at(14)
  answer()
  at(22)
  assert.equal(a.bed,undefined)
  const restarted=JSON.parse(JSON.stringify(w))
  at(25)
  assert.equal(a.bed.peer,b.id)
  assert.equal(b.bed.peer,a.id)
  at(119)
  assert.equal(snapshot(w,left,'home').me.food.demand,2)
  at(600)
  advance(restarted,578)
  assert.deepEqual(snapshot(restarted,restarted.players[left.id-1],'home'),snapshot(w,left,'home'))
  assert.deepEqual([left.stock,right.stock],[21,21])
  assert.equal(w.deals.length,0)
  apply(w,left,{type:'policy',policy:'harvest'})
  at(660)
  assert.equal(left.stock,24)
  assert.equal(snapshot(w,left,'home').me.food.demand,3)
  at(43230)
  assert.equal(a.bed,undefined)
  assert.equal(b.bed,undefined)
})

test('a shared crop buys time to renew access and send actual relief',()=>{
  for(const mode of ['alone','tend','renew']){
    const {w,a,b,left,right,rival,at,pact,moss,root,send,answer,supply,attack}=opening()
    pact()
    moss()
    root()
    assert.throws(()=>apply(w,left,{type:'reseed',from:a.id,to:b.id}),/undamaged/)
    assert.throws(()=>apply(w,left,{type:'trade',from:a.id,to:b.id}),/regional border/)
    if(mode!=='alone'){
      at(10)
      send()
      at(14)
      answer()
    }
    at(600)
    assert.equal(right.stock,mode==='alone'?12:21)
    attack()
    attack()
    at(645)
    attack()
    at(675)
    attack()
    at(687)
    if(mode==='alone'){
      assert.equal(b.owner,rival.id)
      continue
    }
    assert.equal(b.owner,right.id)
    assert.equal(b.guard,4)
    if(mode==='renew'){
      pact()
      supply()
    }
    at(720)
    attack()
    at(732)
    if(mode==='renew'){
      assert.equal(b.owner,right.id)
      assert.equal(b.guard,9)
    } else {
      assert.equal(b.owner,rival.id)
      assert.equal(a.bed,undefined)
      assert.equal(b.bed,undefined)
    }
  }
})
