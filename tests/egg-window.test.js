import {lateObjective} from '../src/history.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {eggWindow,nurseryHTML} from '../src/brood.js'
import {nestTargets} from '../src/nest.js'

const target=(s,type)=>nestTargets(s,390,844).find(t=>t.type===type)
function until(s,done,seconds){
  for(let i=0;i<seconds*30&&!done();i++)step(s)
  assert.ok(done(),String(done)+' at '+s.time)
}

test('first full nursery counts down, waits and lays one egg as digging finishes',()=>{
  const s=createGame()
  s.sugar=12
  until(s,()=>eggWindow(s).full,101)
  assert.match(target(s,'visit').detail,/4\/4 · Egg due in 100s/)
  until(s,()=>s.lay>=99.99,101)
  if(s.lay<100)assert.match(eggWindow(s).tip,/due in 1s/)
  until(s,()=>s.lay>=115,16)
  assert.match(target(s,'visit').detail,/Egg delayed 15s/)
  assert.deepEqual(lateObjective(s),['Room for eight',eggWindow(s).tip])
  assert.match(nurseryHTML(s,()=>''),/Dig takes 5s plus travel/)
  command(s,{type:'dig'})
  assert.equal(eggWindow(s).dig,'On the way')
  assert.deepEqual(lateObjective(s),['Making room',eggWindow(s).tip])
  until(s,()=>s.ants[0].task==='dig',15)
  assert.equal(target(s,'dig').detail,'5s left')
  for(let i=0;i<149;i++)step(s)
  assert.equal(target(s,'dig').detail,'1s left')
  assert.ok(eggWindow(s).full)
  const before=s.brood.length
  step(s)
  assert.equal(s.rooms,1)
  assert.equal(s.lay,0)
  assert.equal(s.brood.length,before+1)
  assert.equal(eggWindow(s).working,false)
  assert.equal(target(s,'visit').detail,'5/7 spaces')
})

test('a queued dig is distinct from a journey, digging and a canceled order',()=>{
  const s=createGame()
  const a=s.ants[0]
  a.load='sugar'
  command(s,{type:'dig'})
  assert.equal(eggWindow(s).dig,'After delivery')
  command(s,{type:'feed'})
  assert.match(s.message,/Bring protein/)
  assert.equal(eggWindow(s).dig,'After delivery')
  command(s,{type:'cancel'})
  assert.equal(eggWindow(s).working,false)
  assert.equal(a.load,'sugar')
  command(s,{type:'dig'})
  until(s,()=>!a.load,25)
  assert.equal(eggWindow(s).dig,'On the way')
})

test('the forecast and real queen agree on held places and visiting ants',()=>{
  for(const held of [{welcome:true},{harvestSeat:true},{refuge:{places:1}},{incoming:1},{outgoing:1}]){
    const s=Object.assign(createGame(),held,{lay:110})
    assert.ok(eggWindow(s).full)
    step(s)
    assert.ok(s.lay>100)
    for(const key of Object.keys(held))delete s[key]
    s.ants[0].visiting=true
    s.capacity=3
    assert.equal(eggWindow(s).full,false)
    step(s)
    assert.equal(s.lay,0)
    assert.equal(s.brood.length,3)
  }
})

test('avoid dig prompts at full build or without sugar',()=>{
  const s=createGame()
  s.rooms=4
  s.welcome=true
  assert.match(eggWindow(s).tip,/All chambers full/)
  s.rooms=0
  s.sugar=0
  assert.match(eggWindow(s).tip,/Bring sugar/)
  s.sugar=1
  assert.match(eggWindow(s).tip,/Bring more sugar/)
})

test('spare room and a short pantry warn before an optional dig, never during a committed job',()=>{
  const s=createGame(42,'lean')
  const label=()=>nestTargets(s,1280,720).find(t=>t.type==='dig').detail
  s.sugar=3
  assert.equal(label(),'+3 spaces  ·  5 sec')
  Object.assign(s,{rooms:2,capacity:10,energy:65})
  s.brood.push({stage:'egg',progress:0})
  assert.equal(label(),'6 free · save sugar')
  assert.match(eggWindow(s).detail,/about 85s/)
  s.sugar=12
  assert.equal(label(),'+3 spaces  ·  30 sec')
  s.sugar=3
  s.incoming=5
  assert.equal(label(),'+3 spaces  ·  30 sec')
  delete s.incoming
  command(s,{type:'dig'})
  assert.equal(eggWindow(s).caution,'')
  assert.match(label(),/On the way|left/)
})

test('a partial first excavation keeps its progress and later chambers still take 30s',()=>{
  for(const [habitat,rooms,seconds] of [['home',0,5],['home',1,30],['garden',0,30]]){
    const s=Object.assign(createGame(),{habitat,rooms,capacity:4+rooms*3,sugar:8})
    command(s,{type:'dig'})
    until(s,()=>s.ants[0].task==='dig',16)
    assert.equal(target(s,'dig').detail,seconds+'s left')
    for(let i=0;i<seconds*15;i++)step(s)
    const copy=structuredClone(s)
    assert.ok(Math.abs(target(copy,'dig').progress-.5)<1e-7)
    const stock=copy.sugar
    for(let i=1;i<seconds*15;i++)step(copy)
    assert.equal(copy.rooms,rooms)
    step(copy)
    assert.equal(copy.rooms,rooms+1)
    assert.equal(copy.capacity,s.capacity+3)
    assert.equal(copy.sugar,stock-1)
  }
})

test('the occupied pantry labels the controlled worker’s load before another sister’s',()=>{
  const s=createGame(),a=s.ants[0]
  const sister={...a,id:201,number:2,inside:true,load:'sugar',task:'deposit',progress:.1}
  s.ants.unshift(sister)
  Object.assign(a,{inside:true,load:'protein',task:'deposit',progress:.5})
  for(const [w,h] of [[1440,900],[1024,720],[390,844]]){
    const targets=nestTargets(s,w,h),label=targets.find(t=>t.type==='drop')
    assert.equal(label.title,'Unloading protein · 2s')
    assert.equal(label.progress,.5)
    assert.equal(targets.filter(t=>t.progress!=null).length,1)
  }
  Object.assign(a,{load:null,task:'idle',progress:0})
  assert.equal(target(s,'home').title,'Unloading sugar · 3s')
})
