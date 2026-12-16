import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step,worker} from '../src/sim.js'
import {ecologyOrder,ecologyView,prepareHabitat,tickHabitat} from '../src/ecology.js'

function play(s,seconds){
  for(let i=0;i<seconds*30;i++){
    step(s)
    tickHabitat(s)
  }
}
function house(seed=42){
  const s=createGame(seed)
  prepareHabitat(s,'house')
  return s
}
function prepare(trail,count=2,seed=42){
  const s=house(seed)
  command(s,{type:'move',x:1460,y:1060})
  play(s,6)
  assert.ok(s.foods[0].seen)
  for(let i=1;i<count;i++)worker(s)
  assert.ok(ecologyOrder(s,trail))
  command(s,{type:'assign',id:0})
  for(const a of s.ants)if(!a.rival)command(s,{type:'role',id:a.id,role:'carrier'})
  play(s,41)
  return s
}
const restored=s=>JSON.parse(JSON.stringify(s))

test('no jam orders before discovery, no footprints from an unwalked standing order',()=>{
  const s=house()
  assert.equal(ecologyOrder(s,'north'),false)
  assert.ok(!ecologyView(s).actions.some(a=>a.id==='south'))
  command(s,{type:'move',x:1460,y:1060})
  play(s,6)
  assert.ok(ecologyOrder(s,'south'))
  play(s,102)
  const k=s.ecology.kitchen
  assert.equal(k.visits,0)
  assert.equal(k.crumbs,0)
  assert.equal(k.signs.length,0)
  assert.equal(s.ecology.exposure,0)
  assert.ok(ecologyView(s).actions.find(a=>a.id==='south').disabled)
})

test('opposite real trails attract opposite checks under identical household timing',()=>{
  const north=prepare('north'),south=prepare('south'),rush=prepare('tiles')
  assert.equal(north.ecology.kitchen.next,'north')
  assert.equal(south.ecology.kitchen.next,'south')
  assert.equal(north.ecology.kitchen.at,65)
  assert.match(ecologyView(north).detail,/watched in 18s/)
  assert.equal(north.ecology.exposure,0)
  assert.ok(rush.ecology.harvest>north.ecology.harvest)
  assert.notEqual(prepare('tiles',2,43).ecology.kitchen.next,rush.ecology.kitchen.next)
  play(north,18)
  assert.equal(north.ecology.kitchen.watched,'north')
  assert.equal(north.ecology.kitchen.crumbs,2)
  assert.match(ecologyView(north).detail,/crumbs of toast south/)
})

test('a busy reroute attracts a second inspection. Moving twice preserves the jam',()=>{
  const stuck=prepare('north')
  const once=restored(stuck)
  assert.ok(ecologyOrder(once,'south'))
  play(once,34)
  assert.equal(once.ecology.kitchen.next,'south')
  const twice=restored(once)
  assert.ok(ecologyOrder(twice,'north'))
  play(stuck,68)
  play(once,34)
  play(twice,34)
  for(const s of [stuck,once]){
    assert.equal(s.ecology.swept,true)
    assert.equal(s.foods[0].amount,0)
    assert.equal(s.ecology.success,false)
  }
  assert.equal(twice.ecology.success,true)
  assert.equal(twice.ecology.swept,false)
  assert.ok(twice.ecology.exposure<100)
  assert.ok(twice.ecology.harvest>stuck.ecology.harvest)
  assert.ok(twice.ecology.kitchen.banked>once.ecology.kitchen.banked)
  assert.ok(twice.sugar>once.sugar)
  play(once,35)
  assert.equal(once.foods[0].amount,36)
  assert.equal(once.ecology.kitchen.visits,0)
  assert.equal(once.ecology.exposure,0)
})

test('a crumb riding a worker survives a save but pays only on a deposit',()=>{
  const s=prepare('north',1)
  ecologyOrder(s,'south')
  while(s.ecology.age<115&&s.ants[0].toast==null)play(s,1)
  assert.ok(s.ants[0].toast!=null)
  assert.equal(s.ecology.kitchen.banked,0)
  while(s.ants[0].x>=1250&&s.ecology.age<115)play(s,1)
  const dropped=restored(s),saved=restored(s)
  delete dropped.ants[0].toast
  for(const g of [s,saved,dropped])play(g,10)
  assert.equal(saved.ecology.kitchen.banked,1)
  assert.equal(dropped.ecology.kitchen.banked,0)
  assert.equal(saved.sugar,dropped.sugar+1)
  assert.equal(saved.sugar,s.sugar)
})

test('Hide at breakfast pauses a focused jam crew while loaded trips clear, then resumes the order',()=>{
  const busy=prepare('north',4)
  const sheltered=restored(busy),crowded=restored(busy)
  // Single file prevents a rush at the rim, but the floor can still be wiped.
  assert.ok(ecologyOrder(busy,'space'))
  play(crowded,21)
  assert.ok(crowded.ecology.kitchen.coveredJam>0)
  assert.ok(!crowded.ecology.swept)
  ecologyOrder(sheltered,'policy')
  assert.match(ecologyView(sheltered).detail,/Focus paused/)
  play(busy,69)
  play(sheltered,69)
  assert.ok(busy.ecology.swept)
  assert.equal(sheltered.focus,0)
  assert.ok(!sheltered.ecology.swept)
  assert.ok(sheltered.ecology.success)
  const loads=sheltered.ecology.harvest
  play(sheltered,32)
  assert.ok(sheltered.ecology.harvest>loads)
})
