import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step,worker} from '../src/sim.js'
import {createLineage,lineageHTML,lineageOrder,traits} from '../src/lineage.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {groupOrder} from '../src/groups.js'
import {dist} from '../src/terrain.js'

function game(species='guard'){
  const s=createGame(42)
  s.lineage=createLineage(species,42)
  s.sugar=18
  s.foods[0].seen=s.foods[0].taught=true
  const guard=worker(s)
  command(s,{type:'role',id:guard.id,role:'guard'})
  return [s,guard]
}
function run(s,seconds){
  for(let i=0;i<seconds*30;i++){
    step(s)
    traits(s,1/30)
    if(s.ecology)tickHabitat(s)
  }
}
test('tree patrol requires a taught trail and a wood ant guard, with no free bonuses',()=>{
  const [other]=game('trail')
  lineageOrder(other,'wood-0')
  assert.equal(other.wood,undefined)
  assert.doesNotMatch(lineageHTML(other),/Tree patrol/)
  const [s,a]=game()
  assert.match(lineageOrder(s,'wood-3'),/Teach/)
  command(s,{type:'role',id:a.id,role:'nurse'})
  assert.match(lineageOrder(s,'wood-0'),/Assign/)
  command(s,{type:'role',id:a.id,role:'guard'})
  assert.match(lineageOrder(s,'wood-0'),/Peach/)
  run(s,12)
  assert.ok(dist(a,s.foods[0])<30)
  assert.equal(a.escortId,null)
  assert.equal(s.lineage.economy.escorts,0)
  assert.equal(s.sugar,18)
  command(s,{type:'food',id:0})
  run(s,20)
  assert.equal(s.lineage.economy.escorts,1)
  assert.equal(s.lineage.economy.bonus,1)
})

test('the patrol is subordinate to a field party and to manual specialist changes',()=>{
  const [s,a]=game()
  lineageOrder(s,'wood-0')
  run(s,7)
  groupOrder(s,'rally')
  run(s,5)
  assert.ok(dist(a,s.home)<80)
  groupOrder(s,'dismiss')
  run(s,8)
  assert.ok(dist(a,s.foods[0])<30)
  command(s,{type:'role',role:'nurse',id:a.id})
  run(s,8)
  assert.equal(a.role,'nurse')
  assert.notEqual(a.task,'escort')
  assert.match(lineageHTML(s),/Assign a Guard/)
})

test('empty trees release workers only when visited, and a new windfall does not inherit patrol',()=>{
  const [s]=game()
  lineageOrder(s,'wood-0')
  const copy=structuredClone(s)
  s.foods[0].amount=0
  run(s,1)
  assert.ok(s.wood)
  run(s,5)
  assert.equal(s.wood,undefined)
  copy.foods[0].fell=10
  run(copy,1)
  assert.equal(copy.wood,undefined)
})

test('delegated relief carries a real meal without paying an escort bonus to herself',()=>{
  const [s,a]=game()
  s.sugar=4
  lineageOrder(s,'wood-0')
  lineageOrder(s,'wood-relief')
  const n=s.foods[0].amount
  run(s,6)
  assert.equal(s.foods[0].amount,n-1)
  assert.equal(s.sugar,4)
  assert.equal(a.load,'sugar')
  const restored=JSON.parse(JSON.stringify(s))
  for(const v of [s,restored])run(v,14)
  assert.equal(s.sugar,6)
  assert.equal(a.role,'guard')
  assert.equal(a.career.delivered,1)
  assert.equal(s.lineage.economy.escorts,0)
  assert.equal(s.wood.calls,1)
  assert.deepEqual(JSON.parse(JSON.stringify(s)),JSON.parse(JSON.stringify(restored)))
})

test('an unobserved pair cannot call a guard. A real tender draws her to the stem and releases her',()=>{
  const [s,a]=game()
  prepareHabitat(s,'garden')
  lineageOrder(s,'wood-0')
  lineageOrder(s,'wood-relief')
  run(s,6)
  const e=s.ecology
  e.rose.beetle={distance:185,pair:true,retreat:false,eaten:0,feeding:0}
  run(s,1)
  assert.equal(s.wood.calls,0)
  const sister=worker(s)
  Object.assign(sister,{x:s.foods[3].x,y:s.foods[3].y,reason:'Protecting aphids',task:'guard',wait:3,errand:'Protecting aphids'})
  e.staff=sister.id
  e.policy=true
  run(s,2)
  assert.equal(s.wood.calls,1)
  assert.match(a.reason,/ladybirds/)
  const copy=JSON.parse(JSON.stringify(s))
  for(const world of [s,copy])run(world,30)
  assert.equal(e.rose.lost,0)
  assert.equal(e.rose.repelled,2)
  assert.ok(dist(a,s.foods[0])<30)
  assert.deepEqual(copy.wood,s.wood)
  assert.deepEqual(copy.ecology,s.ecology)
})

test('only seen Red can draw the patrol away. A live entrance alarm takes precedence',()=>{
  const [s,a]=game()
  lineageOrder(s,'wood-0')
  lineageOrder(s,'wood-relief')
  run(s,6)
  const carrier=worker(s)
  Object.assign(carrier,{x:820,y:960,source:3,load:'sugar',auto:false})
  const red=s.ants.find(b=>b.rival)
  Object.assign(red,{inside:false,x:880,y:980,visible:false})
  a.refresh=0
  step(s)
  assert.equal(a.escortId,null)
  red.visible=true
  a.refresh=0
  step(s)
  assert.equal(a.escortId,carrier.id)
  assert.match(a.reason,/near Red/)
  s.incursion={entry:s.home,ends:s.time+20}
  a.refresh=0
  step(s)
  assert.equal(a.escortId,null)
  assert.match(a.reason,/entrance alarm/)
  run(s,5)
  assert.ok(dist(a,s.home)<30)
})
