import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,snapshot} from '../server/region.js'
import {populate} from './honeydew-pairs.js'
import {journey} from '../server/corridor.js'
import {tendOptions} from '../src/frontier-field.js'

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

function form(w,n){
  const s=snapshot(w,w.players[n.owner-1],'home')
  return tendOptions(s,s.nodes.find(o=>o.id===n.id),String,journey)
}

test('a scout can deny Root sap but cannot intercept material already sent',()=>{
  for(const response of ['late','sweep','swap','before','pact']){
    const {w,a,b,c,left,right,rival,at,pact,teach,send,answer}=opening()
    pact()
    const root=[4,5,6], moss=[1,2,3,6]
    at(220)
    apply(w,rival,{type:'watch',from:c.id,to:b.id})
    teach(left,a,response==='swap'?root:moss)
    teach(right,b,response==='swap'?moss:root)
    at(225)
    if(response!=='swap')assert.match(form(w,a),/Scout due at Cottonwood in 7s/)
    send()
    at(response==='before'?231:234)
    if(response==='pact'){
      apply(w,right,{type:'offer',to:rival.id})
      apply(w,rival,{type:'accept',to:right.id})
    }
    if(response==='late'||response==='sweep'){
      assert.match(form(w,b),/Root sap blocked for 73s/)
      assert.match(form(w,b),/disabled>Root blocked/)
      assert.match(form(w,b),/Root reopens too late/)
      const previous=JSON.stringify(w)
      assert.throws(answer,/blocks Root sap/)
      assert.equal(JSON.stringify(w),previous)
      if(response==='late'){
        at(301)
        assert.equal(a.bed,undefined)
        assert.equal(w.deals.length,0)
        assert.match(left.chronicle.join(' '),/aphid patch failed/)
        continue
      }
      const price=[b.guard-1,right.stock-1]
      apply(w,right,{type:'sweep',to:b.id})
      assert.deepEqual([b.guard,right.stock],price)
    }
    assert.match(form(w,b),response==='swap'?/Send Moss worker/:/Send Root worker/)
    answer()
    const restored=JSON.parse(JSON.stringify(w))
    at(245)
    advance(restored,w.tick-restored.tick)
    assert.equal(JSON.stringify(restored),JSON.stringify(w))
    assert.equal(b.bed.peer,a.id)
    assert.equal(a.bed.peer,b.id)
  }
})

test('a taught carrier can share her return trail with another worker without giving up repeats',()=>{
  for(const back of ['root','moss']){
    const {w,a,b,c,left,right,rival,at,pact,teach,send,answer}=opening()
    pact()
    apply(w,rival,{type:'watch',from:c.id,to:b.id})
    teach(left,a,[4,5,6])
    const carry=(action,road)=>apply(w,right,{type:'carrier',to:b.id,action,road})
    carry('leave','root')
    carry('return',back)
    at(10)
    send()
    at(20)
    const f=b.detour.freight
    if(back==='root'){
      assert.match(f.report,/Scout cut Root/)
      assert.throws(()=>carry('teach'),/full load/)
      assert.throws(answer,/Lead a worker/)
      continue
    }
    carry('teach')
    assert.deepEqual(b.detour.path,[0])
    assert.match(form(w,b),/Send Moss worker/)
    const guard=b.guard,stock=right.stock
    answer()
    assert.deepEqual([b.guard,right.stock],[guard-1,stock-5])
    const view=snapshot(w,rival,'home')
    assert.equal(view.deals.length,0)
    assert.equal(view.nodes.find(n=>n.id===b.id).detour,undefined)
    const restored=JSON.parse(JSON.stringify(w))
    at(31)
    advance(restored,11)
    assert.equal(JSON.stringify(restored),JSON.stringify(w))
    assert.deepEqual(f.auto,{out:'root',back:'moss'})
    assert.equal(b.bed.peer,a.id)
    assert.equal(a.bed.peer,b.id)
  }
})

test('keeping an aphid pact through a blockade can buy the time to renew and send relief',()=>{
  for(const mode of ['miss','wait','renew']){
    const {w,a,b,c,left,right,rival,at,pact,moss,root,send,answer,supply,attack}=opening()
    pact()
    apply(w,rival,{type:'watch',from:c.id,to:b.id})
    moss()
    root()
    at(10)
    send()
    at(14)
    assert.throws(answer,/blocks Root sap/)
    if(mode==='renew'){
      apply(w,right,{type:'sweep',to:b.id})
      answer()
    }else{
      at(mode==='wait'?87:289)
      if(mode==='wait')answer()
      else assert.throws(answer,/pact would expire/)
    }
    at(600)
    // The scout's cost makes the old two-claim attack impossible now.
    assert.equal(c.guard,10)
    at(615)
    assert.deepEqual([left.stock,right.stock],mode==='miss'?[12,12]:[21,mode==='wait'?21:20])
    attack()
    attack()
    at(660)
    attack()
    at(690)
    attack()
    at(702)
    if(mode==='miss'){
      assert.equal(b.owner,rival.id)
      continue
    }
    assert.equal(b.owner,right.id)
    assert.equal(b.guard,4)
    if(mode==='renew'){
      pact()
      supply()
    }
    at(735)
    attack()
    at(747)
    assert.equal(b.owner,mode==='renew'?right.id:rival.id)
    if(mode==='renew'){
      assert.equal(b.guard,9)
      assert.equal(a.bed.peer,b.id)
    }else assert.equal(a.bed,undefined)
  }
})
