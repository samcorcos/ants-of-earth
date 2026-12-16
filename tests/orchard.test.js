import {test} from 'node:test'
import {orchardPair,settle} from './orchard-pairs.js'
import assert from 'node:assert/strict'
import {createRegion,advance,apply,snapshot,RuleError,migrate} from '../server/region.js'

function pair({ai=false,pact=true}={}) {
  const w=createRegion(42), a=settle(w,4), b=settle(w,13)
  if(!ai) for(const p of w.players) p.ai=false
  if(pact) {
    apply(w,a,{type:'offer',to:b.id})
    apply(w,b,{type:'accept',to:a.id})
  }
  const work=(to,mode)=>apply(w,to===4?a:b,{type:'orchard',mode,to})
  const both=mode=>{work(4,mode);work(13,mode)}
  return {w,a,b,mill:w.nodes[3],bluff:w.nodes[12],work,both}
}

test('legacy worlds opt in lazily and only qualified owners can initiate shipments',()=>{
  const {w,a,b,mill,work,both}=pair({pact:false})
  const original=structuredClone(w)
  const view=snapshot(w,b,1)
  assert.deepEqual(w,original)
  assert.equal(view.nodes.find(n=>n.id===4).orchard.mode,'rest')
  assert.equal(mill.orchard,undefined)
  assert.throws(()=>apply(w,b,{type:'orchard',mode:'exchange',to:4}),RuleError)
  assert.throws(()=>work(4,'mint'),RuleError)
  assert.throws(()=>work(4,'sprint'),RuleError)
  both('tend')
  advance(w,60)
  assert.throws(()=>work(4,'sprint'),RuleError)
  assert.equal(mill.guard,11)
  assert.equal(mill.orchard.honeydew,3)
  assert.equal(a.stock,24)
  assert.equal(w.routes.length,0)
})

test('two cooperating growers ship physical cargo, survive replay and stop at treaty expiry',()=>{
  const {w,a,mill,bluff,work,both}=pair({ai:true})
  both('tend')
  advance(w,60)
  work(4,'sprint')
  assert.equal(mill.guard,8)
  assert.equal(mill.orchard.honeydew,2)
  assert.equal(bluff.orchard.honeydew,0)
  assert.throws(()=>work(4,'sprint'),RuleError)
  advance(w,20)
  assert.equal(bluff.orchard.honeydew,1)
  both('exchange')
  advance(w,40)
  const shipments=w.routes.filter(r=>r.type==='orchard')
  assert.deepEqual(shipments.map(r=>r.arrival),[203,203])
  assert.equal(mill.guard,10)
  const saved=JSON.parse(JSON.stringify(w))
  advance(w,83)
  assert.equal(mill.orchard.prey,1)
  assert.equal(bluff.orchard.honeydew,2)
  advance(w,97)
  for(let i=0;i<180;i++) advance(saved,1)
  assert.deepEqual(w,saved)
  assert.equal(w.deals.length,0)
  assert.ok(!w.routes.some(r=>r.type==='orchard'))
  assert.equal(snapshot(w,a).nodes[3].orchard.rich,false)
  assert.equal(bluff.orchard.prey,5)
  assert.equal(bluff.orchard.honeydew,3)
})

test('a sprint saves Bluff under pressure but can cost the sender Mill pond',()=>{
  function duel(sprint,target) {
    const {w,a,b,mill,bluff,both,work}=pair()
    const from=target===4?3:14
    const attacker=settle(w,from)
    const claim=()=>apply(w,attacker,{type:'claim',from,to:target})
    both('tend')
    advance(w,60)
    if(sprint) work(4,'sprint')
    if(target===13) advance(w,15)
    claim()
    claim()
    advance(w,11)
    if(target===4) return mill.owner===a.id
    advance(w,19)
    claim()
    advance(w,11)
    if(sprint) {
      assert.equal(bluff.orchard.honeydew,0)
      assert.equal(bluff.orchard.prey,0)
      assert.ok(b.chronicle.some(s=>s.includes('3 guards during the siege')))
    }
    return bluff.owner===b.id
  }
  assert.equal(duel(false,13),false)
  assert.equal(duel(true,13),true)
  assert.equal(duel(false,4),true)
  assert.equal(duel(true,4),false)
})

test('occupation interrupts cargo and leaves local bins, even if a pact remains',()=>{
  const {w,a,b,mill,bluff,both,work}=pair()
  const c=settle(w,3)
  both('tend')
  advance(w,60)
  work(4,'sprint')
  for(let i=0;i<2;i++) apply(w,c,{type:'claim',from:3,to:4})
  advance(w,20)
  assert.equal(mill.owner,c.id)
  assert.equal(mill.orchard.mode,'rest')
  assert.equal(mill.orchard.honeydew,2)
  assert.equal(bluff.orchard.honeydew,0)
  assert.ok([a,b].every(p=>p.chronicle.some(s=>s.includes('Lost one honeydew'))))
})

test('a single owner can operate both ends and deliveries never exceed capacity',()=>{
  const w=createRegion(), a=settle(w,4)
  for(const p of w.players) p.ai=false
  advance(w,15)
  apply(w,a,{type:'claim',from:4,to:13})
  advance(w,83)
  for(const to of [4,13]) apply(w,a,{type:'orchard',mode:'exchange',to})
  advance(w,1800)
  for(const id of [4,13]) {
    assert.equal(w.nodes[id-1].orchard.honeydew,6)
    assert.equal(w.nodes[id-1].orchard.prey,6)
  }
  assert.throws(()=>apply(w,a,{type:'orchard',mode:'sprint',to:4}),RuleError)
})

test('ripe honeydew changes a neighboring AI target under the same guard budget',()=>{
  function target(tend) {
    const {w,work}=pair()
    const rival=settle(w,3)
    settle(w,2)
    settle(w,7)
    if(tend) work(4,'tend')
    advance(w,59)
    rival.ai=true
    advance(w,1)
    const flight=w.routes.find(r=>r.owner===rival.id)
    assert.equal(flight.type,'raid')
    return flight.to
  }
  assert.equal(target(false),7)
  assert.equal(target(true),4)
})

test('matched openings make exchanging safer than resting in one valley and riskier in another',()=>{
  const times=Array.from({length:7},(_,i)=>orchardPair(42+10*i))
  assert.ok(times.some(t=>t.rest+300<t.exchange),JSON.stringify(times))
  assert.ok(times.some(t=>t.exchange+300<t.rest),JSON.stringify(times))
})

test('a legacy seed bank keeps its ID when the actual crossing is linked',()=>{
  const w=createRegion()
  w.version=1
  w.nodes=w.nodes.slice(0,12)
  for(const n of w.nodes) n.links=n.links.filter(id=>id<=12)
  w.players=w.players.slice(0,2)
  w.nodes.push({name:'Seed bank 1',x:40,y:55,id:13,guard:0,owner:0,yield:1,links:[6]})
  w.nodes[5].links.push(13)
  migrate(w)
  const a=settle(w,4)
  const sites=snapshot(w,a).nodes
  assert.equal(sites[3].orchard.peer,14)
  assert.equal(sites[12].orchard,undefined)
  assert.equal(sites[13].name,'Bluff')
  assert.equal(sites[13].orchard.peer,4)
  advance(w,60)
})

test('the first siege can call guards between harvests only with a delivered pair of foods',()=>{
  for(const sprint of [false,true]){
    const {w,bluff,both,work}=pair()
    const rival=settle(w,14)
    both('tend')
    advance(w,60)
    if(sprint)work(4,'sprint')
    advance(w,15)
    for(let i=0;i<2;i++)apply(w,rival,{type:'claim',from:14,to:13})
    advance(w,10)
    assert.equal(bluff.orchard.honeydew,Number(sprint))
    assert.equal(bluff.orchard.prey,1)
    assert.equal(bluff.guard,12)
    const restored=JSON.parse(JSON.stringify(w))
    advance(w,1)
    assert.equal(w.tick,86)
    assert.equal(bluff.guard,sprint?5:2)
    assert.equal(bluff.orchard.honeydew,0)
    assert.equal(bluff.orchard.prey,Number(!sprint))
    advance(w,4)
    advance(restored,5)
    assert.deepEqual(w,restored)
    assert.equal(bluff.guard,sprint?5:2)
  }
})

test('Exchange keeps a besieged gate staffed until safe, while a player can still choose Tend',()=>{
  for(const mode of ['exchange','tend']){
    const {w,mill,bluff,both}=pair()
    const rival=settle(w,3)
    both(mode)
    advance(w,45)
    apply(w,rival,{type:'claim',from:3,to:4})
    advance(w,75)
    assert.equal(mill.siegeUntil,131)
    assert.equal(mill.guard,mode==='exchange'?6:4)
    assert.equal(mill.orchard.honeydew,mode==='exchange'?0:6)
    assert.equal(bluff.orchard.prey,2)
    assert.ok(!w.routes.some(r=>r.type==='orchard'))
    if(mode==='exchange')assert.match(mill.orchard.report,/Exchange paused/)
    advance(w,60)
    assert.equal(w.routes.filter(r=>r.type==='orchard').length,mode==='exchange'?2:0)
  }
})
