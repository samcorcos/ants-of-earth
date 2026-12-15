import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,createRegion,register,RuleError,snapshot} from '../server/region.js'
import {capacity} from '../server/corridor.js'

function group(from=2,via=3,to=7) {
  const w=createRegion()
  // Isolate payments and timers here. The four-client HTTP test leaves
  // every AI active while two simultaneous attacks test the same contract.
  for(const p of w.players) p.ai=false
  const colony=to=>{
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse']) apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  }
  const a=colony(from),b=colony(via),c=colony(to)
  for(const p of [a,c]){
    apply(w,b,{type:'offer',to:p.id})
    apply(w,p,{type:'accept',to:b.id})
  }
  const cmd=(p,action,id=1)=>apply(w,p,{type:'corridor',action,from,via,to,id})
  const fund=()=>{cmd(b,'offer');cmd(c,'pledge')}
  return {w,a,b,c,cmd,fund,colony}
}

test('three vacancies pay only three stock and account for every remaining unit',()=>{
  const {w,a,b,c,cmd,fund}=group()
  advance(w,15)
  const idle=structuredClone(w)
  fund()
  cmd(a,'send')
  advance(w,11)
  assert.equal(w.corridors[0].phase,'final')
  assert.equal(w.nodes[2].guard,7)
  assert.equal(w.routes.length,1)
  assert.equal(w.routes[0].arrival,38)
  assert.throws(()=>cmd(b,'divert'),RuleError)
  const restored=JSON.parse(JSON.stringify(w))
  for(let i=0;i<12;i++)advance(w,1)
  advance(restored,12)
  assert.deepEqual(restored,w)
  advance(idle,23)
  assert.equal(w.nodes[6].guard,12)
  assert.equal(c.pledge,undefined)
  assert.equal(a.stock,idle.players[a.id-1].stock-2)
  assert.equal(b.stock,idle.players[b.id-1].stock)
  assert.equal(c.stock,idle.players[c.id-1].stock-3)
  assert.ok(c.chronicle[0].includes('3 of 5 joined'))
  assert.ok(!w.corridors.length && !w.routes.length)
})

test('pledges reserve storage and a full nest refunds all five without creating more food',()=>{
  const {w,a,b,c,cmd,fund}=group()
  advance(w,60)
  c.stock=80
  fund()
  assert.equal(c.stock,75)
  assert.equal(capacity(c),75)
  advance(w,15)
  assert.equal(c.stock,75)
  cmd(a,'send')
  advance(w,23)
  assert.equal(c.stock,80)
  assert.equal(c.pledge,undefined)
  assert.ok(c.chronicle[0].includes('Returned 5 stock'))
  assert.equal(a.evidence,undefined)
  assert.equal(b.evidence,undefined)
})

test('a captured destination strands a paid column and releases the pledge exactly once',()=>{
  const {w,a,b,c,cmd,fund,colony}=group()
  const other=colony(8)
  advance(w,45)
  apply(w,c,{type:'claim',from:7,to:11})
  const before=c.stock
  fund()
  const spent=a.stock
  cmd(a,'send')
  for(let i=0;i<2;i++)apply(w,other,{type:'claim',from:8,to:7})
  advance(w,11)
  assert.equal(w.nodes[6].owner,other.id)
  assert.equal(a.stock,spent-5)
  assert.equal(c.stock,before)
  assert.equal(c.pledge,undefined)
  assert.ok(!w.corridors.length && !w.routes.some(r=>r.chain))
  assert.throws(()=>cmd(b,'divert'),RuleError)
  const save=JSON.parse(JSON.stringify(w))
  advance(save,14400)
  for(let t=0;t<4;t++)advance(w,3600)
  assert.deepEqual(save,w)
})

test('a cross-border offer expires before the last possible departure without revealing distant garrisons',()=>{
  const {w,a,b,c,cmd,fund}=group(3,4,13)
  advance(w,205)
  fund()
  const scoped=snapshot(w,a,15)
  assert.equal(scoped.me.corridor.travel,94)
  assert.equal(scoped.me.corridor.deadline,206)
  assert.ok(scoped.nodes.some(n=>n.id===13 && n.guard===undefined))
  assert.ok(scoped.players.some(p=>p.id===c.id && !p.pledge))
  const before=c.stock+5
  const fast=structuredClone(w)
  apply(fast,fast.players[a.id-1],{type:'corridor',action:'send',id:1})
  assert.equal(fast.corridors[0].eta,299)
  advance(fast,94)
  assert.ok(fast.players[c.id-1].chronicle[0].includes('joined at Bluff'))
  advance(w,1)
  assert.equal(c.stock,before)
  assert.equal(w.corridors.length,0)
  assert.throws(()=>cmd(a,'send'),RuleError)
  advance(w,30)
  assert.throws(()=>cmd(b,'offer'),/Both pacts/)
})

test('declines, mismatched owners and stale consents cannot force a later expedition',()=>{
  const {w,a,b,c,cmd,fund}=group()
  advance(w,15)
  const initial=c.stock
  assert.throws(()=>apply(w,b,{type:'corridor',action:'offer',from:2,via:3,to:2}),RuleError)
  assert.throws(()=>cmd(a,'offer'),RuleError)
  fund()
  cmd(a,'decline')
  assert.equal(c.stock,initial)
  assert.throws(()=>cmd(b,'offer'),/Wait/)
  advance(w,30)
  cmd(b,'offer')
  assert.throws(()=>cmd(c,'pledge'),/no longer active/)
  cmd(c,'pledge',2)
  assert.throws(()=>cmd(a,'send'),/no longer active/)
  cmd(c,'decline',2)
  assert.equal(w.corridors.length,0)
  assert.equal(w.routes.length,0)
})

test('a carrier already away cannot refill pantry slots reserved for a corridor',()=>{
  const {w,b,c,cmd,fund}=group(2,6,5)
  c.stock=79
  apply(w,c,{type:'forage',action:'move',to:5,x:450,y:205})
  fund()
  advance(w,19)
  assert.equal(c.stock,75)
  assert.equal(w.field.workers[0].trips,1)
  assert.equal(w.field.workers[0].earned,0)
  cmd(b,'decline')
  assert.equal(c.stock,80)
  assert.equal(c.pledge,undefined)
})
