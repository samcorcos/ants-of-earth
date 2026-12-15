import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {beach,riverWet} from '../src/locality.js'
import {prepareHabitat,tickHabitat,ecologyOrder,ecologyView} from '../src/ecology.js'

function found(id,auto=false){
  const s=createGame(42)
  s.sugar=5
  s.protein=1
  s.ants[0].auto=auto
  prepareHabitat(s,id)
  return s
}

function play(s,seconds){
  for(let i=0;i<seconds*30;i++){
    step(s)
    tickHabitat(s,1/30)
  }
}

test('the oak keeps its original economy, with no regional tasks',()=>{
  const s=createGame()
  prepareHabitat(s,'home')
  const before=structuredClone(s)
  tickHabitat(s,1)
  assert.equal(ecologyOrder(s,'policy'),false)
  assert.equal(ecologyView(s),null)
  assert.deepEqual(s,before)
})

test('garden windfall hauls count only on delivery and rain ends the harvest',()=>{
  const s=found('garden')
  command(s,{type:'move',x:1460,y:1060})
  play(s,5)
  command(s,{type:'food',id:0})
  play(s,3)
  assert.equal(s.ecology.harvest,0)
  command(s,{type:'assign',id:0})
  command(s,{type:'auto'})
  play(s,88)
  assert.ok(s.ecology.harvest>=4)
  assert.ok(s.ecology.success)
  play(s,10)
  assert.equal(s.foods[0].amount,0)
  assert.equal(s.ecology.phase,'Rain')
  play(s,44)
  assert.equal(s.foods[0].amount,7)
})

test('aphids survive ladybirds with a dedicated worker and resume production after a save',()=>{
  const s=found('garden')
  play(s,110)
  assert.equal(s.foods[3].amount,0)
  // Keep the first worker free for personal control and reserve the new sister.
  ecologyOrder(s,'policy')
  play(s,88)
  const tender=s.ants.find(a=>a.id===s.ecology.staff)
  assert.ok(tender?.errand)
  const restored=JSON.parse(JSON.stringify(s))
  play(s,51)
  play(restored,51)
  assert.deepEqual(restored,s)
  assert.equal(s.ecology.guarded,true)
  assert.equal(s.foods[3].amount,6)
  assert.equal(tender.task,'guard')
  ecologyOrder(s,'policy')
  assert.equal(tender.task,'idle')
  assert.equal(s.ecology.staff,null)
})

test('visible kitchen traffic triggers cleaning and the counter recovers next cycle',()=>{
  const s=found('house')
  command(s,{type:'move',x:1240,y:1220})
  play(s,69)
  assert.ok(s.ecology.exposure>0)
  const masked=structuredClone(s)
  assert.ok(ecologyOrder(masked,'hide'))
  assert.equal(masked.sugar,s.sugar-2)
  play(s,6)
  play(masked,6)
  assert.ok(s.ecology.swept)
  assert.ok(!masked.ecology.swept)
  assert.equal(s.foods[0].amount,0)
  assert.equal(s.ecology.success,false)
  play(s,75)
  assert.equal(s.foods[0].amount,36)
})

test('early indoor food stores one extra sugar per jam load',()=>{
  const s=found('house')
  command(s,{type:'move',x:1460,y:1060})
  play(s,6)
  command(s,{type:'food',id:0})
  play(s,19)
  assert.equal(s.stats.delivered,1)
  assert.equal(s.sugar,8)
  assert.equal(s.ecology.success,false)
})

test('the first flood can be met with a dam, a later one with a porter',()=>{
  const s=found('creek')
  const dam=structuredClone(s)
  assert.ok(ecologyOrder(dam,'levee'))
  assert.equal(ecologyOrder(dam,'levee'),false)
  play(s,100)
  play(dam,100)
  assert.equal(s.ecology.loss,2)
  assert.equal(dam.ecology.loss,0)
  assert.equal(dam.ecology.success,true)
  assert.equal(ecologyOrder(s,'levee'),false)
  play(s,150)
  assert.equal(s.ecology.success,true)
  assert.equal(s.ecology.staff,null)
})

test('exposed desert trips cost more energy and climate adaptations buffer them',()=>{
  const s=found('desert')
  const covered=structuredClone(s)
  command(s,{type:'move',x:1480,y:1120})
  const adapted=structuredClone(s)
  adapted.lineage={genes:{climate:1}}
  play(s,116)
  play(covered,116)
  play(adapted,116)
  assert.ok(s.sugar<adapted.sugar)
  assert.ok(adapted.sugar<covered.sugar)
  assert.equal(s.ecology.success,false)
})

test('feeding a larva before forest bloom avoids spoilage without a vent crew',()=>{
  const s=found('forest')
  const fed=structuredClone(s)
  command(fed,{type:'feed'})
  play(s,106)
  play(fed,106)
  assert.equal(s.ecology.loss,1)
  assert.equal(fed.ecology.loss,0)
  assert.equal(fed.ecology.success,false,'feeding one larva is useful but insufficient for mastery')
  ecologyOrder(fed,'policy')
  play(fed,150)
  assert.ok(fed.ecology.success)
})

test('a breakwater protects real returning loads for one tide',()=>{
  const s=found('coast')
  // Test an exposed carrier just south of the surf at the rising edge.
  play(s,89)
  const a=s.ants[0]
  Object.assign(a,{x:1400,y:1660,load:'protein',source:2})
  command(s,{type:'home'})
  const sheltered=structuredClone(s)
  assert.ok(ecologyOrder(sheltered,'wall'))
  play(s,25)
  play(sheltered,25)
  assert.equal(s.stats.delivered,0)
  assert.equal(s.ecology.loss,1)
  assert.equal(sheltered.stats.delivered,1)
  assert.equal(sheltered.ecology.harvest,1)
  play(sheltered,36)
  assert.equal(sheltered.ecology.secured,false)
})

test('a light indoor breakfast team can finish three early jam trips and leave before inspection',()=>{
  const s=found('house')
  command(s,{type:'move',x:1460,y:1060})
  play(s,6)
  command(s,{type:'assign',id:0})
  command(s,{type:'role',id:0,role:'carrier'})
  while(s.stats.delivered<3&&s.time<64)play(s,1)
  assert.equal(s.stats.delivered,3)
  command(s,{type:'assign',id:-1})
  command(s,{type:'cancel'})
  play(s,75)
  assert.equal(s.ecology.exposure,0)
  assert.equal(s.ecology.success,true)
})

test('a beach crew can bring two loads home before the tide without a wall',()=>{
  const s=found('coast')
  play(s,180)
  command(s,{type:'move',x:1300,y:1550})
  play(s,5)
  command(s,{type:'food',id:2})
  command(s,{type:'help'})
  play(s,36)
  assert.equal(s.ecology.secured,false)
  assert.ok(s.ecology.harvest>=2)
  assert.ok(s.ecology.success)
})

test('the desert needs a workforce as well as reserves, even at an unobserved site',()=>{
  const s=found('desert',true)
  play(s,116)
  assert.equal(s.ecology.success,false)
  play(s,149)
  assert.ok(s.ecology.success)
})

test('a level route across the bay alternates between dry land and the inlet',()=>{
  // At one x the slough is behind a spit of land. A flat y cutoff or a
  // height field can only represent the final shoreline crossing.
  const across=[1250,1300,1360,1400].map(y=>beach({x:1130,y}))
  assert.deepEqual(across,[false,true,false,true])
  const s=found('coast')
  play(s,89)
  const spit=structuredClone(s)
  for(const game of [s,spit]){
    Object.assign(game.ants[0],{x:game===s?1130:1400,y:1300,load:'sugar',source:0})
    play(game,1)
  }
  assert.equal(s.ants[0].load,null)
  assert.equal(spit.ants[0].load,'sugar')
  assert.equal(s.ecology.loss,1)
  assert.equal(spit.ecology.loss,0)
  assert.equal(beach(s.home),false)
  assert.equal(beach(s.rival),false)
  assert.equal(beach(s.foods[2]),true)
})

test('at Fair Oaks the bend floods several crossings while the driftwood remains dry',()=>{
  assert.deepEqual([650,910,1194,1450,1840].map(x=>riverWet({x,y:1550})),
    [true,false,true,false,true])
  const s=found('creek')
  assert.equal(riverWet(s.home),false)
  assert.equal(riverWet(s.rival),false)
  assert.equal(riverWet(s.foods[2],0),false)
  assert.equal(riverWet(s.foods[2],1),true)
})

test('a marked log crossing keeps a cricket route open and pays only on delivery',()=>{
  const s=found('creek')
  ecologyOrder(s,'levee')
  play(s,100)
  const f=s.foods[11]
  f.seen=true
  const shortcut=structuredClone(s)
  command(s,{type:'trail',id:f.id,points:[{x:910,y:1230},{x:910,y:1590}]})
  play(s,2)
  play(shortcut,2)
  assert.ok(shortcut.foods[f.id].alarm>shortcut.time)
  assert.ok(!(f.alarm>s.time))
  for(const game of [s,shortcut])command(game,{type:'food',id:f.id})
  play(s,20)
  assert.ok(s.ants[0].bridgeLoad)
  assert.equal(s.ecology.harvest,0)
  const saved=JSON.parse(JSON.stringify(s))
  play(s,18)
  play(saved,18)
  play(shortcut,38)
  assert.equal(shortcut.stats.delivered,1)
  assert.equal(s.stats.delivered,1)
  assert.equal(s.sugar,shortcut.sugar+1)
  assert.equal(s.ecology.harvest,1)
  assert.equal(saved.sugar,s.sugar)
  assert.equal(saved.ecology.harvest,1)
})
