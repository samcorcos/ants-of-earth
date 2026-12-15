import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step,worker} from '../src/sim.js'
import {ecologyOrder,ecologyView,prepareHabitat,tickHabitat} from '../src/ecology.js'
import {dist} from '../src/terrain.js'

function garden(seed=42){
  const s=createGame(seed)
  prepareHabitat(s,'garden')
  s.sugar=20
  worker(s)
  ecologyOrder(s,'policy')
  return s
}
function play(s,seconds){
  for(let i=0;i<seconds*30;i++){
    step(s)
    tickHabitat(s)
  }
}
const restore=s=>JSON.parse(JSON.stringify(s))
function rescue(s){
  const f=s.foods[3]
  command(s,{type:'move',x:f.x-73,y:f.y+6})
}

test('a tender visits the aphids on foot and immediately gives up her post on recall',()=>{
  const s=garden()
  play(s,23)
  const a=s.ants.find(a=>a.id===s.ecology.staff)
  assert.ok(a?.errand)
  const start={x:a.x,y:a.y}
  let far=0
  for(let i=0;i<135;i++){
    const before={x:a.x,y:a.y}
    play(s,1/30)
    assert.ok(dist(a,s.foods[3])<18)
    assert.ok(dist(a,before)<=23/30+.001)
    far=Math.max(far,dist(start,a))
  }
  assert.ok(far>14)
  command(s,{type:'switch',id:a.id})
  command(s,{type:'move',...s.home})
  play(s,3)
  assert.ok(dist(a,s.foods[3])>100)
  assert.notEqual(s.ecology.staff,a.id)
  assert.equal(a.errand,undefined)
})

test('a second real worker can save a crowded stem, and intervening late costs aphids',()=>{
  const empty=garden()
  play(empty,184)
  const r=empty.ecology.rose
  assert.equal(empty.events.filter(e=>e.text.startsWith('Sticky rose')).length,1)
  assert.ok(r.beetle.pair)
  assert.match(ecologyView(empty).detail,/1\/2 defenders/)
  const early=restore(empty),late=restore(empty)
  rescue(early)
  play(early,8)
  assert.equal(early.ecology.rose.guards,2)
  const saved=restore(early)
  play(saved,43)
  play(early,43)
  play(empty,51)
  play(late,15)
  rescue(late)
  play(late,36)
  assert.deepEqual(saved.ecology,early.ecology)
  assert.equal(early.ecology.rose.lost,0)
  assert.equal(early.ecology.rose.repelled,3)
  assert.ok(late.ecology.rose.lost>0)
  assert.ok(empty.ecology.rose.lost>late.ecology.rose.lost)
  assert.equal(empty.ecology.rose.lost,3)
})

test('requesting collection with no spare labor cannot remove the second predator',()=>{
  const s=garden()
  ecologyOrder(s,'thin')
  play(s,184)
  assert.equal(s.ecology.rose.thin,true)
  assert.ok(s.ecology.rose.beetle.pair)
})

test('collecting excess drops shifts a real hauler away from protein. Explicit focus prevails',()=>{
  for(const seed of [42,41,26,491,999]){
    const regular=garden(seed)
    regular.foods[1].seen=true
    command(regular,{type:'auto'})
    const collect=restore(regular)
    assert.ok(ecologyOrder(collect,'thin'))
    const moth=restore(collect)
    command(moth,{type:'assign',id:1})
    assert.match(ecologyView(moth).detail,/overrides/)
    play(moth,75)
    assert.equal(moth.foods[3].amount,6)
    for(const s of [regular,collect])play(s,250)
    assert.equal(regular.ecology.rose.lost,3)
    assert.equal(collect.ecology.rose.lost,0)
    assert.ok(regular.protein>collect.protein)
    assert.ok(regular.sugar<collect.sugar)
    assert.ok(collect.ecology.success)
  }
})
