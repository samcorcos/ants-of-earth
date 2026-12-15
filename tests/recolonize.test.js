import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,step} from '../src/sim.js'
import {stepGroup} from '../src/groups.js'
import {recolonize,blockade,reclaimHTML} from '../src/recolonize.js'

const log=(w,text,id)=>w.log.push({text,id})
const local=s=>s.ants.filter(a=>a.rival&&!a.visiting)
const donor=w=>w.nodes[0].sim
const target=w=>w.nodes[1].sim
function world(seed=42){
  const a=createGame(),b=createGame(seed)
  a.rival.sugar=12
  a.rival.protein=6
  for(let i=0;i<4;i++)worker(a,true)
  b.ants=b.ants.filter(a=>!a.rival)
  b.rival.brood=[]
  b.rival.sugar=11
  b.rival.protein=19
  b.sugar=40
  b.protein=10
  for(let i=0;i<4;i++)worker(b)
  return {time:5000,log:[],nodes:[{id:'creek',name:'Willow',sim:a,owner:'us'},
    {id:'desert',name:'Wash',sim:b,owner:'us'}]}
}
function moveClock(w,seconds){
  w.time+=seconds
  for(const n of w.nodes){n.sim.time+=seconds;n.sim.tick+=30*seconds}
  recolonize(w,log)
}
function march(w,seconds){
  const s=target(w)
  for(let i=0;i<seconds;i++){
    for(let f=0;f<30;f++){
      step(s)
      stepGroup(s)
    }
    w.time++
    recolonize(w,log)
  }
}
function depart(w){
  recolonize(w,log)
  moveClock(w,601)
  assert.ok(target(w).reclaim)
}

test('the opening and a surviving pupa both prevent a premature collapse',()=>{
  const w=world()
  w.time=3900
  const old=structuredClone(w)
  recolonize(w,log)
  assert.deepEqual(w,old)
  target(w).rival.brood.push({stage:'pupa',progress:.99})
  moveClock(w,1200)
  assert.equal(target(w).rival.quietUntil,undefined)
  assert.equal(target(w).rival.sugar,11)
  assert.equal(target(w).reclaim,undefined)
})

test('a vacant nest loses old food and knowledge, then has a protected interval',()=>{
  const w=world(),s=target(w)
  s.rival.intel={board:{6:{amount:99}}}
  recolonize(w,log)
  assert.equal(s.rival.intel,undefined)
  assert.ok(!s.foods.some(f=>f.known))
  assert.equal(s.rival.sugar+s.rival.protein,0)
  moveClock(w,599)
  assert.equal(s.reclaim,undefined)
  assert.equal(local(donor(w)).length,6)
})

test('only a healthy, adjacent surplus can seed an expansion',()=>{
  for(const hinder of [
    w=>{w.nodes[0].id='house'},
    w=>{w.nodes[0].owner='wild'},
    w=>{donor(w).rival.sugar=9},
    w=>{donor(w).rival.protein=3},
    w=>{target(w).climate={closed:true}},
    w=>{for(const a of local(donor(w)))a.load='sugar'},
    w=>{for(const a of local(donor(w)))a.health=.7},
    w=>{donor(w).ants.pop()}
  ]){
    const w=world()
    hinder(w)
    const s=donor(w)
    const before=[s.rival.sugar,s.rival.protein,s.ants.length]
    recolonize(w,log)
    moveClock(w,650)
    assert.equal(target(w).reclaim,undefined)
    assert.deepEqual([s.rival.sugar,s.rival.protein,s.ants.length],before)
  }
})

test('two real workers pay the trip, march, and retain their ages but no previous board',()=>{
  const w=world()
  local(donor(w))[0].reports={6:{amount:120}}
  local(donor(w))[0].career.delivered=11
  depart(w)
  const s=target(w)
  assert.equal(donor(w).rival.sugar,6)
  assert.equal(donor(w).rival.protein,4)
  assert.equal(local(donor(w)).length,4)
  assert.match(reclaimHTML(w,w.nodes[1]),/blockade:desert/)
  march(w,77)
  assert.equal(s.ants.filter(b=>b.visiting).length,2)
  assert.equal(local(s).length,0)
  const restored=JSON.parse(JSON.stringify(w))
  for(const trial of [w,restored]){
    for(let i=0;i<75&&target(trial).reclaim;i++)march(trial,1)
    const dst=target(trial)
    assert.equal(local(dst).length,2)
    assert.equal(dst.rival.sugar,4)
    assert.equal(dst.rival.protein,1)
    assert.equal(dst.reclaim,undefined)
    assert.equal(dst.rival.quietUntil,undefined)
    assert.equal(local(dst)[0].career.delivered,11)
    assert.ok(Math.abs(local(dst)[0].career.born)<1e-5)
    assert.ok(!local(dst).some(a=>a.reports||a.raidMate))
    assert.ok(!dst.foods.some(f=>f.known))
  }
  assert.deepEqual(JSON.parse(JSON.stringify(w)),JSON.parse(JSON.stringify(restored)))
})

test('players can intercept a real crossing from either approach and earn a longer peace',()=>{
  for(const seed of [42,43]){
    const w=world(seed)
    depart(w)
    const s=target(w)
    s.groupSize=4
    blockade(s)
    assert.ok(s.group.blockade)
    assert.deepEqual(s.group.anchor,s.reclaim.crossing)
    march(w,150)
    assert.equal(s.reclaim,undefined)
    assert.equal(local(s).length,0)
    assert.equal(s.group,null)
    assert.ok(s.rival.quietUntil>s.time+800)
    assert.ok(w.log.some(e=>e.text.includes('scattered')))
    assert.equal(local(donor(w)).length,4)
  }
})

test('unknown entrances and source names stay hidden and the marker gives no food intel',()=>{
  const w=world(),s=target(w)
  recolonize(w,log)
  assert.equal(w.log.length,0)
  assert.equal(reclaimHTML(w,w.nodes[1]),'')
  moveClock(w,601)
  assert.ok(w.log.length===1)
  const text=w.log[0].text+reclaimHTML(w,w.nodes[1])
  assert.doesNotMatch(text,/Willow/)
  assert.equal(s.rival.seen,false)
  assert.ok(s.foods.every(f=>!f.known&&!f.seen))
})

test('a rally waits for carriers to unload, can be canceled, and survives a save',()=>{
  const w=world()
  depart(w)
  const s=target(w)
  const crew=s.ants.filter(a=>!a.rival&&a.id!==s.player)
  for(const a of crew)a.load='sugar'
  assert.match(blockade(s),/Waiting/)
  assert.ok(crew.every(a=>a.load==='sugar'))
  assert.match(blockade(s),/canceled/)
  assert.equal(s.reclaim.pending,undefined)
  blockade(s)
  const resume=JSON.parse(JSON.stringify(w))
  const d=target(resume)
  for(const a of d.ants)if(!a.rival)a.load=null
  moveClock(resume,1)
  assert.equal(d.group.members.length,4)
  assert.ok(!d.reclaim.pending)
  assert.equal(d.groupSize,undefined)
})
