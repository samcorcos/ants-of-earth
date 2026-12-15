import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,register,createRegion,snapshot,RuleError} from '../server/region.js'

function patch(residents=false) {
  const w=createRegion(42)
  if(!residents) for(const p of w.players) p.ai=false
  const [a,b]=[5,6].map(to=>{
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse']) apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  })
  const move=(x,y,to=5)=>apply(w,to===5?a:b,{type:'forage',action:'move',to,x,y})
  const order=action=>apply(w,a,{type:'forage',to:5,action})
  return {w,a,b,move,order}
}

test('position, cargo, ownership and payment come from elapsed server time',()=>{
  const {w,a,b,move,order}=patch()
  const cmd={type:'forage',action:'move',to:5,x:450,y:205,load:999,stock:999,at:0}
  assert.throws(()=>apply(w,b,cmd),RuleError)
  assert.throws(()=>move(901,5),RuleError)
  assert.throws(()=>move(2.5,5),RuleError)
  assert.throws(()=>order('teach'),RuleError)
  assert.equal(w.field,undefined)
  apply(w,a,cmd)
  assert.equal(w.nodes[4].guard,4)
  advance(w,4)
  assert.equal(snapshot(w,a).field.workers[0].x,265)
  assert.equal(snapshot(w,b).field.workers[0].report,undefined)
  assert.equal(snapshot(w,register(w),9).field,undefined)
  advance(w,4)
  assert.equal(a.stock,12)
  assert.equal(w.field.workers[0].load,1)
  assert.throws(()=>move(80,205),RuleError)
  advance(w,7)
  assert.equal(a.stock,14)
  advance(w,4)
  assert.equal(a.stock,18)
  assert.equal(w.field.workers[0].earned,4)
  assert.equal(w.nodes[4].guard,7)
})

test('a simultaneous race spends one shared fig regardless of request order',()=>{
  for(const sequence of [[5,6],[6,5]]) {
    const {w,a,b,move}=patch()
    for(const to of sequence) move(450,205,to)
    advance(w,19)
    assert.equal(a.stock,18)
    assert.equal(b.stock,17)
    assert.equal(w.field.ready[0],48)
    assert.match(w.field.workers[1].report,/Another worker/)
    assert.equal(w.field.workers[0].trips,1)
    assert.equal(w.field.workers[1].trips,0)
  }
})

test('flood cuts a direct trip, a hand-guided route feeds the garrison after restart',()=>{
  const {w,a,move,order}=patch()
  advance(w,60)
  const direct=structuredClone(w)
  apply(direct,direct.players[a.id-1],{type:'forage',action:'move',to:5,x:450,y:205})
  advance(direct,24)
  assert.match(direct.field.workers[0].report,/Water/)
  assert.equal(direct.field.workers[0].trips,0)
  move(265,85)
  advance(w,5)
  move(450,205)
  advance(w,19)
  assert.equal(a.stock,direct.players[a.id-1].stock+4)
  order('teach')
  advance(w,49)
  const saved=JSON.parse(JSON.stringify(w))
  assert.ok(saved.field.workers[0].load)
  assert.deepEqual(saved.field.workers[0].route,[{x:265,y:85},{x:450,y:205}])
  advance(saved,1800)
  for(let t=0;t<1800;t++) advance(w,1)
  assert.deepEqual(w,saved)
  assert.ok(w.field.workers[0].trips>20)
  assert.ok(a.stock>12)
  order('home')
  advance(w,60)
  assert.equal(w.field.workers[0].away,false)
  assert.equal(w.field.workers[0].auto,false)
  assert.equal(w.nodes[4].guard,12)
})

test('a rival AI must walk to the shared patch, pick up the same fruit and return',()=>{
  const {w,b,move}=patch()
  b.ai=true
  move(140,85)
  advance(w,15)
  assert.equal(w.field.workers[1].away,true)
  assert.equal(w.nodes[5].guard,6)
  advance(w,8)
  assert.equal(w.field.ready[0],63)
  assert.equal(w.field.workers[1].load,1)
  advance(w,11)
  assert.equal(w.field.workers[1].earned,4)
  assert.equal(b.stock,26)
})

test('an incoming double claim makes returning to the gate more valuable than fruit',()=>{
  function defend(recall) {
    const {w,a,b,move,order}=patch()
    apply(w,a,{type:'policy',policy:'harvest'})
    advance(w,15)
    apply(w,a,{type:'policy',policy:'guard'})
    advance(w,30)
    assert.equal(w.nodes[4].guard,10)
    move(450,205)
    for(let i=0;i<2;i++) apply(w,b,{type:'claim',from:6,to:5})
    advance(w,2)
    if(recall) order('home')
    advance(w,20)
    if(!recall) {
      assert.equal(w.field.workers[0],null)
      assert.throws(()=>move(450,205),RuleError)
    }
    return w.nodes[4].owner===a.id
  }
  assert.equal(defend(false),false)
  assert.equal(defend(true),true)
})

test('an abandoned walk returns its guard, and food returns only on a completed trip',()=>{
  const {w,a,move}=patch()
  move(265,85)
  advance(w,60)
  assert.equal(w.nodes[4].guard,11)
  assert.equal(w.field.workers[0].away,true)
  advance(w,20)
  assert.equal(w.nodes[4].guard,12)
  assert.equal(w.field.workers[0].away,false)
  assert.equal(w.field.workers[0].trips,0)
  assert.equal(a.stock,22)
})

test('the trail stays bounded over a day offline and the guard cap survives every return',()=>{
  const {w,a,move,order}=patch()
  move(265,85)
  advance(w,5)
  move(450,205)
  advance(w,19)
  order('teach')
  const saved=JSON.parse(JSON.stringify(w))
  for(let hour=0;hour<24;hour++) {
    advance(w,3600)
    assert.ok(w.nodes[4].guard<=12-Number(w.field.workers[0].away))
    assert.ok(a.stock>=0 && a.stock<=80)
    assert.ok(JSON.stringify(w.field).length<2000)
  }
  advance(saved,86400)
  assert.deepEqual(w,saved)
})

test('Harvest repeats only taught paths and spends real labor when another colony takes the fig',()=>{
  const {w,a,move,order}=patch()
  apply(w,a,{type:'policy',policy:'harvest'})
  move(140,85)
  advance(w,7)
  order('teach')
  move(265,85)
  advance(w,5)
  move(450,205)
  advance(w,19)
  order('teach')
  const duty={type:'forage',to:5,action:'duty',enabled:true,paths:[[{x:760,y:85}]]}
  assert.throws(()=>apply(w,a,{...duty,enabled:'yes'}),RuleError)
  const fixed=structuredClone(w)
  apply(w,a,duty)
  advance(w,14)
  advance(fixed,14)
  assert.equal(w.nodes[4].guard,fixed.nodes[4].guard-1)
  assert.deepEqual(w.field.workers[0].leg.to,{x:140,y:85})
  assert.equal(w.field.workers[0].earned,5)
  advance(w,4)
  move(450,205,6)
  advance(w,8)
  assert.equal(w.field.workers[1].load,1)
  assert.equal(w.field.ready[0],97)
  const restored=JSON.parse(JSON.stringify(w))
  advance(restored,72)
  for(let i=0;i<72;i++)advance(w,1)
  assert.deepEqual(restored,w)
  const a1=w.field.workers[0]
  assert.equal(a1.diversions,2)
  assert.equal(a1.earned,11)
  assert.equal(a1.trips,5)
  assert.deepEqual(a1.route,[{x:265,y:85},{x:450,y:205}])
  assert.equal(a1.paths.length,2)
  assert.equal(w.nodes[4].guard,12)
  order('home')
  advance(w,300)
  assert.equal(a1.trips,5)
})

test('Guard turns the scout back along the real trail and never diverts a loaded carrier',()=>{
  for(const second of [67,70]) {
    const {w,a,b,move,order}=patch()
    move(265,85)
    advance(w,5)
    move(450,205)
    advance(w,19)
    order('teach')
    apply(w,a,{type:'forage',to:5,action:'duty',enabled:true})
    advance(w,second-w.tick)
    const scout=w.field.workers[0]
    assert.equal(!!scout.load,second===70)
    const guards=w.nodes[4].guard
    apply(w,b,{type:'raid',from:6,to:5})
    assert.equal(w.nodes[4].guard,guards)
    if(second===67) {
      assert.equal(scout.recalls,1)
      assert.deepEqual(scout.leg.to,{x:265,y:85})
      advance(w,6)
      assert.ok(scout.away)
      advance(w,1)
      assert.equal(scout.away,false)
      assert.equal(w.nodes[4].guard,guards+1)
      assert.equal(scout.earned,4)
    } else {
      assert.equal(scout.recalls,undefined)
      advance(w,13)
      assert.equal(scout.earned,4)
      advance(w,1)
      assert.equal(scout.earned,8)
    }
  }
})

test('keeping the first Guard shift changes whether Cinder takes a nest using a backup trail',()=>{
  for(const delay of [0,15]){
    const {w,a,move,order}=patch(true)
    const harvest=()=>apply(w,a,{type:'policy',policy:'harvest'})
    if(!delay) harvest()
    move(140,85)
    advance(w,7)
    order('teach')
    move(265,85)
    advance(w,5)
    move(450,205)
    advance(w,3)
    if(delay) harvest()
    advance(w,16)
    order('teach')
    apply(w,a,{type:'forage',to:5,action:'duty',enabled:true})
    advance(w,18)
    move(450,205,6)
    advance(w,11)
    const waves=w.routes.filter(r=>r.to===5&&r.type==='claim'&&r.owner===1)
    assert.equal(waves.length,delay?0:2)
    advance(w,12)
    if(!delay) {
      assert.equal(w.nodes[4].owner,1)
      assert.equal(w.field.workers[0],null)
    } else {
      advance(w,57)
      assert.equal(w.nodes[4].owner,a.id)
      assert.equal(w.field.workers[0].diversions,2)
      assert.equal(w.field.workers[0].earned,11)
    }
  }
})
