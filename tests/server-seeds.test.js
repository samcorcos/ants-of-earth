import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,apply,register,snapshot,advance,RuleError} from '../server/region.js'

// Three different owners of Fallen peach in two minutes. Only neighboring
// commanders play this fixture, to isolate forage from autonomous attackers.
function peach(){
  const w=createRegion(42)
  for(const p of w.players)p.ai=false
  for(const to of [6,2,5,7]){
    const p=register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
  }
  const [,b,c]=w.players.slice(-4)
  const claim=(p,from)=>apply(w,p,{type:'claim',from,to:6})
  advance(w,45)
  claim(b,2);claim(b,2)
  advance(w,45)
  claim(b,2)
  advance(w,12)
  assert.equal(w.nodes[5].owner,b.id)
  claim(c,5)
  claim(c,5)
  advance(w,11)
  assert.equal(w.nodes[5].owner,c.id)
  assert.equal(w.nodes[5].ground.until,1920)
  return w
}
function worker(w,enabled=true){
  const p=w.players.at(-2)
  apply(w,p,{type:'forage',to:6,action:'scatter',enabled})
  apply(w,p,{type:'forage',to:6,action:'move',x:760,y:85})
}
const clone=w=>JSON.parse(JSON.stringify(w))
const until=(w,t)=>advance(w,t-w.tick)
test('a real seed can avert a forecast loss. A second owner sees the field but no private orders',()=>{
  const w=peach(),a=w.players.at(-2),other=w.players.at(-1)
  assert.throws(()=>apply(w,other,{type:'forage',to:6,action:'scatter',enabled:true}),RuleError)
  const use=clone(w)
  worker(w)
  worker(use,false)
  advance(w,8);advance(use,8)
  assert.equal(w.field.workers[1].earned,0)
  assert.equal(a.milestones.seed.site,6)
  assert.equal(snapshot(w,other,0).players.find(p=>p.id===a.id).milestones,undefined)
  assert.equal(use.field.workers[1].earned,1)
  assert.equal(w.nodes[5].ground.until,180)
  assert.equal(snapshot(w,other,0).nodes[5].ground.sown,true)
  assert.equal(snapshot(w,other,0).field,undefined)
  assert.equal(snapshot(w,a,0).field.workers[1].scatter,true)
  until(w,2700);until(use,2700)
  assert.equal(w.nodes[5].yield,4)
  assert.equal(use.nodes[5].yield,3)
  assert.ok(a.stock>use.players.at(-2).stock)
})
test('no contribution from a click alone. Planting mid-siege costs a nest that would have held',()=>{
  const w=peach()
  until(w,1910)
  const [,b,c,d]=w.players.slice(-4)
  apply(w,b,{type:'raid',from:2,to:6})
  advance(w,1)
  for(let i=0;i<2;i++)apply(w,d,{type:'claim',from:7,to:6})
  until(w,1920)
  const danger=clone(w)
  worker(danger)
  assert.ok(!danger.nodes[5].ground.sown)
  until(w,1924);until(danger,1924)
  assert.equal(w.nodes[5].owner,c.id)
  assert.equal(danger.nodes[5].owner,d.id)
  assert.ok(!danger.nodes[5].ground.sown)
  assert.equal(danger.field.workers[1],null)
})
test('a successful planting persists across a restart and a taught trail spends a seed only when needed',()=>{
  const w=peach()
  until(w,1920)
  const p=w.players.at(-2)
  worker(w)
  advance(w,8)
  const oldStock=p.stock
  apply(w,p,{type:'forage',to:6,action:'teach'})
  const due=w.nodes[5].ground.until
  const replay=clone(w)
  until(w,due)
  assert.equal(w.nodes[5].yield,4)
  assert.equal(w.nodes[5].ground,undefined)
  assert.ok(p.stock<=oldStock+5)
  advance(w,300)
  until(replay,w.tick)
  assert.deepEqual(replay,clone(w))
  assert.ok(w.field.workers[1].earned>0)
})
test('choosing seeds over reinforcements spends the same party but restores the next crop',()=>{
  const w=peach(),p=w.players.at(-2)
  until(w,1920)
  const old=p.stock,n=w.nodes[4]
  apply(w,p,{type:'reseed',from:5,to:6})
  assert.equal(p.stock,old-5)
  assert.equal(n.guard,7)
  assert.throws(()=>apply(w,p,{type:'reseed',from:5,to:6}),RuleError)
  advance(w,11)
  assert.equal(w.nodes[5].ground.sown,true)
  until(w,1980)
  assert.equal(w.nodes[5].yield,4)
})

test('three layers take thirty-six hours to recover, no automation or occupation reset skips the cost',()=>{
  const w=peach()
  const [,b,,d]=w.players.slice(-4)
  until(w,1910)
  apply(w,b,{type:'raid',from:2,to:6})
  advance(w,1)
  for(let i=0;i<2;i++)apply(w,d,{type:'claim',from:7,to:6})
  until(w,1920)
  worker(w)
  advance(w,3)
  assert.equal(w.nodes[5].yield,2)
  apply(w,b,{type:'claim',from:2,to:6})
  until(w,1935)
  assert.equal(w.nodes[5].owner,b.id)
  assert.equal(w.nodes[5].yield,1)
  assert.equal(w.nodes[5].readyAt,1935)
  advance(w,86400)
  assert.equal(w.nodes[5].yield,3)
  const restored=clone(w)
  advance(restored,43200)
  assert.equal(restored.nodes[5].yield,4)
  assert.equal(restored.nodes[5].ground,undefined)
})

test('a promise of access cannot seed a neighbor after pact expiry',()=>{
  const w=peach(),[,b,c]=w.players.slice(-4)
  assert.throws(()=>apply(w,b,{type:'reseed',from:2,to:6}),RuleError)
  apply(w,b,{type:'offer',to:c.id})
  apply(w,c,{type:'accept',to:b.id})
  advance(w,288)
  const old=b.stock
  apply(w,b,{type:'reseed',from:2,to:6})
  assert.equal(b.stock,old-5)
  const expected=snapshot(w,b,0).me.food.nextStock
  const resumed=clone(w)
  advance(resumed,12)
  assert.equal(resumed.players[b.id-1].stock,expected)
  assert.equal(resumed.nodes[5].ground.sown,undefined)
  assert.match(resumed.players[b.id-1].chronicle[0],/lost access/)
})

test('a crowded retreat leaves a damaged landing with an ordinary five-guard founder',()=>{
  const w=createRegion()
  for(const n of w.nodes)if(!n.owner){
    n.owner=1
    n.guard=3
    n.readyAt=0
    n.yield=2
  }
  w.nodes[5].owner=0
  function settle(to){
    const p=register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  }
  const one=settle(6)
  const spare=w.nodes.find(n=>!n.owner)
  assert.equal(spare.yield,1)
  assert.equal(spare.ground.base,2)
  assert.equal(spare.ground.until,43200)
  assert.equal(snapshot(w,one,spare.region).nodes.find(n=>n.id===spare.id).ground.base,2)
  const newcomer=settle(spare.id)
  assert.equal(spare.owner,newcomer.id)
  assert.equal(spare.yield,1)
  assert.equal(spare.guard,5)
  assert.equal(newcomer.stock,12)
})
