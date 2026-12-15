import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,order,advance,launch,blocked,visit} from '../src/campaign.js'
import {createGame,step,worker} from '../src/sim.js'
import {kinWarning} from '../src/kin-flight.js'
import {founders} from '../src/lineage.js'

function mature(seed){
  const s=createGame(seed)
  Object.assign(s,{rooms:2,capacity:10,sugar:34,protein:8})
  for(let i=0;i<5;i++)worker(s)
  s.stats.fed=5
  return campaign(s)
}
function fork(){
  const w=mature(42)
  for(const id of ['garden','house']){
    const s=site(mature(id==='garden'?73:17)).sim
    s.habitat=id
    Object.assign(site(w,id),{owner:'us',sim:s})
  }
  order(w,'split','garden')
  visit(w,'house')
  return w
}
function run(w,t){
  for(let i=0;i<t*30;i++){
    step(site(w).sim,1/30)
    advance(w,1/30)
  }
}

test('a neighboring branch signals before committing a real queen and founding an independent nest',()=>{
  const w=fork(),rose=site(w,'garden'),target=site(w,'creek')
  run(w,1)
  assert.equal(kinWarning(w,target).seconds,45)
  assert.equal(blocked(w,target),'')
  const restored=JSON.parse(JSON.stringify(w))
  for(const world of [w,restored]){
    run(world,44)
    const mother=site(world,'garden').sim
    const before=mother.sugar,protein=mother.protein
    run(world,1)
    const trip=world.trips.find(t=>t.kind==='kin')
    assert.equal(trip.to,'creek')
    assert.equal(trip.lineage.history.at(-1).choice,'shade')
    assert.equal(mother.sugar,before-10)
    assert.equal(mother.protein,protein-2)
    assert.match(blocked(world,site(world,'creek')),/head start/)
    run(world,51)
    const n=site(world,'creek')
    assert.equal(n.owner,'kin')
    assert.equal(n.parent,'garden')
    assert.equal(n.sim.lineage.generation,rose.sim.lineage.generation+1)
    assert.equal(world.ledger.at(-1).independent,true)
  }
  assert.equal(target.sim.seed,site(restored,'creek').sim.seed)
  assert.equal(founders(rose.sim,'creek').length,3)
})
test('beating kin to the flight keeps their reserves intact and preserves the same terrain',()=>{
  const w=fork(),b=structuredClone(w)
  run(w,1)
  assert.match(launch(w,'creek',1),/Queen in flight/)
  assert.equal(kinWarning(w,site(w,'creek')),undefined)
  run(w,98);run(b,99)
  assert.equal(site(w,'creek').owner,'us')
  assert.equal(site(w,'creek').groundSeed,site(b,'creek').groundSeed)
  assert.equal(site(w,'garden').sim.queensSent,undefined)
  assert.equal(site(w,'garden').intent,undefined)
})
test('lost surplus or renewed control cancels a flight before payment',()=>{
  for(const action of ['reunite','shortage']){
    const w=fork(),a=site(w,'garden')
    run(w,1)
    assert.ok(a.intent)
    if(action==='reunite')order(w,'reunite','garden')
    else a.sim.sugar=3
    run(w,action==='reunite'?25:1)
    assert.equal(a.intent,undefined)
    assert.equal(a.sim.queensSent,undefined)
  }
})
