import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,createRegion,register,snapshot} from '../server/region.js'

const command=(action,id,replace)=>({type:'compact',action,id,replace})
const offer=(from,picker)=>({type:'compact',action:'offer',from,to:6,picker:picker.id})
const work=(w,p,action,extra)=>apply(w,p,{type:'forage',action,to:6,...extra})
function pick(w,p) {
  work(w,p,'reserveFig',{enabled:true})
  work(w,p,'move',{x:450,y:205})
}
function opening(quiet=false) {
  const w=createRegion()
  if(quiet) for(const p of w.players)p.ai=false
  const [a,b,c,d]=[7,6,10,5].map(to=>{
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse']) apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  })
  for(const p of [a,c]){
    apply(w,b,{type:'offer',to:p.id})
    apply(w,p,{type:'accept',to:b.id})
  }
  return {w,a,b,c,d}
}

test('a real fig can be eaten, reserved or lost to spoilage exactly once',()=>{
  const {w,b,d}=opening()
  pick(w,b)
  const ordinary=structuredClone(w)
  work(ordinary,ordinary.players[b.id-1],'reserveFig',{enabled:false})
  advance(w,19)
  advance(ordinary,19)
  assert.equal(ordinary.players[b.id-1].stock,b.stock+4)
  assert.equal(snapshot(w,b,0).field.workers[1].figUntil,109)
  const watcher=snapshot(w,d,0).field.workers[1]
  assert.equal(watcher.figUntil,undefined)
  assert.equal(watcher.reserveFig,undefined)
  const spoil=structuredClone(w)
  work(w,b,'eatFig')
  assert.equal(b.stock,ordinary.players[b.id-1].stock)
  assert.throws(()=>work(w,b,'eatFig'),/No fresh fig/)
  advance(spoil,90)
  assert.equal(spoil.field.workers[1].figUntil,undefined)
  assert.match(spoil.field.workers[1].report,/spoiled/)
})

test('only two preauthorized supply dispatches can draw guards and stock, with no automatic debit on offering',()=>{
  const {w,a,b,c,d}=opening(true)
  pick(w,b)
  advance(w,45)
  const before={stock:a.stock,guard:w.nodes[6].guard}
  assert.throws(()=>apply(w,d,offer(5,b)),/pact/)
  assert.throws(()=>apply(w,a,offer(7,c)),/allied fig/)
  apply(w,a,offer(7,b))
  assert.deepEqual({stock:a.stock,guard:w.nodes[6].guard},before)
  assert.throws(()=>apply(w,c,command('send',1)),/no longer/)
  assert.throws(()=>apply(w,a,command('send',1)),/worker/)
  const stock=b.stock
  apply(w,b,command('send',1))
  assert.equal(w.nodes[5].guard,10)
  assert.equal(b.stock,stock-1)
  assert.equal(w.field.workers[1].figUntil,undefined)
  assert.throws(()=>apply(w,b,command('send',1)),/return journey/)
  assert.throws(()=>apply(w,a,command('cancel',1)),/signed/)
  advance(w,11)
  assert.equal(w.nodes[6].guard,before.guard-5)
  assert.equal(a.stock,before.stock-5+4)
  assert.ok(w.routes.some(r=>r.type==='supply'&&r.arrival===67))
  advance(w,64)
  // The second load follows the route personally taught with the first.
  work(w,b,'reserveFig',{enabled:true})
  work(w,b,'teach')
  advance(w,19)
  assert.ok(w.field.workers[1].auto && w.field.workers[1].figUntil>w.tick)
  apply(w,b,command('send',1))
  advance(w,30)
  assert.equal(w.deals[0].compact.left,0)
  assert.throws(()=>apply(w,b,command('send',1)),/another offer/)
  assert.throws(()=>apply(w,a,offer(7,b)),/already open/)
  assert.equal(snapshot(w,d,0).deals.length,0)
  advance(w,131)
  assert.equal(w.deals.length,0)
})

test('a failed promise, switch and deliberate diversion give different evidence and a different nest owner',()=>{
  const {w,a,b,c}=opening()
  pick(w,b)
  advance(w,45)
  apply(w,a,offer(7,b))
  apply(w,c,offer(10,b))
  apply(w,b,command('send',1))
  advance(w,75)
  pick(w,b)
  advance(w,35)
  apply(w,b,{type:'policy',policy:'harvest'})
  assert.throws(()=>apply(w,b,command('send',2)),/previous pact/)
  for(const mode of ['stay','switch','keep']){
    const v=JSON.parse(JSON.stringify(w))
    const [old,picker,next,rival]=v.players.slice(-4)
    const stay=mode==='stay',cheat=mode==='keep'
    apply(v,picker,command('send',stay?1:2,1))
    if(cheat) {
      const before=JSON.stringify(snapshot(v,picker,0))
      apply(v,next,command('keep',2))
      assert.equal(JSON.stringify(snapshot(v,picker,0)),before)
      assert.equal(next.evidence,undefined)
      assert.throws(()=>apply(v,old,command('keep',2)),/no longer/)
    }
    advance(v,15)
    if(stay) assert.match(picker.chronicle[0],/No diversion confirmed/)
    assert.equal(old.evidence?.some(e=>e.kind==='hoard')??false,false)
    assert.equal(!!next.evidence?.some(e=>e.kind==='hoard'),cheat)
    assert.equal(!!picker.evidence?.some(e=>e.kind==='switch'),!stay)
    assert.equal(v.deals.length,stay?2:cheat?0:1)
    apply(v,picker,{type:'claim',from:6,to:2})
    for(let i=0;i<2;i++)apply(v,rival,{type:'claim',from:5,to:6})
    advance(v,11)
    assert.equal(v.nodes[5].owner,mode==='switch'?picker.id:rival.id)
    assert.equal(v.nodes[5].guard,2)
    if(cheat){
      const prior=snapshot(v,old,0)
      assert.ok(prior.evidence.find(e=>e.id===picker.id)?.events.some(e=>e.kind==='switch'))
      assert.ok(!prior.deals.some(d=>[d.from,d.to].includes(picker.id)))
    }
  }
})

test('a sponsor losing its nest before delivery cancels the deal and a hidden diversion',()=>{
  const {w,a,b,c}=opening(true)
  pick(w,b)
  advance(w,45)
  apply(w,c,offer(10,b))
  // The sponsor spends labor elsewhere before the escort can leave.
  apply(w,c,{type:'claim',from:10,to:11})
  const rival=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,rival,{type:'yard',action})
  apply(w,rival,{type:'found',to:9})
  advance(w,45)
  apply(w,c,{type:'supply',from:10,to:11})
  for(let i=0;i<2;i++)apply(w,rival,{type:'claim',from:9,to:10})
  apply(w,b,command('send',1))
  apply(w,c,command('keep',1))
  advance(w,12)
  assert.equal(w.nodes[9].owner,rival.id)
  assert.equal(c.keepFig,undefined)
  assert.ok(!c.evidence?.some(e=>e.kind==='hoard'))
  assert.ok(!w.deals.some(d=>d.compact))
  assert.ok(!w.routes.some(r=>r.type==='supply'))
  assert.equal(snapshot(w,a,0).me.keepFig,undefined)
})

test('an optional public mark persists alongside an immutable Grove number',()=>{
  const {w,a,b}=opening()
  assert.throws(()=>apply(w,a,{type:'crest',mark:'unknown'}))
  apply(w,a,{type:'crest',mark:'eye'})
  assert.throws(()=>apply(w,a,{type:'crest',mark:'sugar'}))
  const copy=JSON.parse(JSON.stringify(w))
  const visible=snapshot(copy,copy.players[b.id-1],0).players.find(p=>p.id===a.id)
  assert.deepEqual(visible,{name:a.name,id:a.id,crest:'eye'})
})

test('fulfilling a promise can cost the sponsor its own nest to an AI rival',()=>{
  const w=createRegion()
  const [a,b]=[2,6,7,10].map(to=>{
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  })
  apply(w,b,{type:'offer',to:a.id})
  apply(w,a,{type:'accept',to:b.id})
  pick(w,b)
  advance(w,45)
  apply(w,a,offer(2,b))
  apply(w,b,command('send',1))
  const kept=structuredClone(w)
  apply(kept,kept.players[a.id-1],command('keep',1))
  advance(w,30)
  advance(kept,30)
  assert.equal(w.nodes[1].owner,1)
  assert.equal(kept.nodes[1].owner,a.id)
  assert.equal(kept.players[a.id-1].evidence[0].kind,'hoard')
})

test('a pending fig cannot outlive its shelf or use an expired pact to send guards',()=>{
  const {w,a,b}=opening(true)
  pick(w,b)
  advance(w,98)
  apply(w,a,offer(7,b))
  assert.throws(()=>apply(w,b,command('send',1)),/fresh fig/)
  assert.equal(w.field.workers[1].figUntil,109)
  advance(w,142)
  pick(w,b)
  advance(w,38)
  assert.throws(()=>apply(w,b,command('send',1)),/pact ends/)
  advance(w,22)
  assert.equal(w.deals.length,0)
  assert.throws(()=>apply(w,b,command('send',1)),/no longer/)
})
