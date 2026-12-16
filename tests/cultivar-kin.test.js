import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step,worker} from '../src/sim.js'
import {createLineage,traits} from '../src/lineage.js'
import {campaign,order,site} from '../src/campaign.js'
import {caretakerStep,caretakerHTML,releaseAdvice} from '../src/caretaker.js'
import {helping} from '../src/garden-labor.js'

function daughter(){
  const w=campaign(createGame(43),'fungus'),n=site(w,'house'),s=createGame(42)
  Object.assign(n,{owner:'us',sim:s,parent:'home'})
  Object.assign(s,{habitat:n.id,lineage:createLineage('fungus'),sugar:5,protein:0})
  const a=s.ants[0],e=s.lineage.economy
  const nurse=b=>command(s,{type:'role',id:b.id,role:'nurse'})
  const run=seconds=>{
    for(let t=0;t<30*seconds;t++){
      step(s)
      traits(s,1/30)
      w.time+=1/30
    }
  }
  nurse(a)
  run(10)
  Object.assign(e,{garden:1,culture:'wet',progress:.75,tips:1})
  const manage=()=>caretakerStep(w,n,(w,text)=>w.log.push({text}))
  const release=()=>assert.match(order(w,'split',n.id),/own lineage/)
  return {w,n,s,a,e,manage,release,nurse,run}
}

test('independence releases a lone moisture tender without cycling straight back to emergency duty',()=>{
  const {w,n,s,a,e,manage,release,run}=daughter()
  assert.match(releaseAdvice(w,n),/Dig a chamber and send a Nurse/)
  s.rooms=1
  assert.match(releaseAdvice(w,n),/Send a Nurse/)
  const before=structuredClone(a.career)
  release()
  assert.equal(a.role,'nurse')
  manage()
  assert.equal(a.role,'general')
  assert.deepEqual(a.career,before)
  assert.match(caretakerHTML(w,n),/Worker 01 became a General · one Nurse can only tend moisture/)
  run(10)
  assert.ok(!helping(a))
  assert.equal(e.progress,.75)
  assert.equal(e.harvest,0)
  assert.equal(releaseAdvice(w,n),'')
})

test('independence waits for a productive bed and only reassigns one idle Nurse when leaves run out',()=>{
  for(const count of [1,2]){
    const {w,n,s,a,e,manage,release,nurse,run}=daughter()
    if(count===1)e.culture='dry'
    else{
      const sister=worker(s)
      nurse(sister)
      run(7)
    }
    assert.equal(releaseAdvice(w,n),'')
    release()
    manage()
    assert.equal(a.role,'nurse')
    run(count===1?10:55)
    assert.equal(e.harvest,1)
    assert.equal(e.garden,0)
    manage()
    run(10)
    manage()
    const crew=s.ants.filter(b=>!b.rival)
    assert.equal(crew.filter(b=>b.role==='general').length,1)
    assert.equal(crew.filter(b=>b.role==='nurse').length,count-1)
    assert.match(caretakerHTML(w,n),/garden needs leaves/)
  }
})

test('the keeper preserves player roles, deep beds, assignments and work in progress',()=>{
  const {w,n,a,manage}=daughter()
  n.delegated='standing'
  manage()
  assert.equal(a.role,'nurse')
  assert.ok(n.sim.care.delegated)
  assert.equal(w.active,'home')
  for(const edit of [
    ({a})=>a.haul={source:1},({a})=>a.load='sugar',({a})=>a.task='feed',
    ({a})=>a.task='dig',({a})=>a.errand={role:'guard'},({a})=>a.auto=false,
    ({a})=>a.inside=false,({a})=>a.health=.7,({a})=>a.afterDrop={type:'dig'},
    ({a})=>a.grip=1,({e})=>e.deep={remaining:3},
    ({s})=>s.focus=0,({s,a})=>s.opening={id:a.id,active:true},
    ({s,a})=>s.group={members:[{id:a.id}]},({s})=>worker(s)
  ]){
    const state=daughter()
    state.release()
    edit(state)
    state.manage()
    assert.equal(state.a.role,'nurse',String(edit))
  }
})

test('release advice distinguishes waiting for a migrant from a different nest or a prior founding',()=>{
  const {w,n,s}=daughter()
  const trip={kind:'move',to:n.id,destSeed:s.seed,duration:40,progress:.25}
  w.trips.push(trip)
  assert.match(releaseAdvice(w,n),/Workers still crossing cannot settle after independence. Wait about 30s/)
  trip.to='garden'
  assert.doesNotMatch(releaseAdvice(w,n),/crossing/)
  trip.to=n.id
  trip.destSeed++
  assert.doesNotMatch(releaseAdvice(w,n),/crossing/)
})
