import test from 'node:test'
import assert from 'node:assert/strict'
import {reliefStep,reliefChoice,reliefHTML} from '../src/relief.js'
import {order,site} from '../src/campaign.js'

function network(){
  const nodes=['home','garden','house','creek','desert'].map((id,i)=>({
    id,name:id,owner:'us',sim:{seed:i,time:0,sugar:18,energy:0,ants:Array(6).fill({}),lineage:{recognition:100}}
  }))
  return {nodes,active:'house',time:60,trips:[]}
}
function send(w,a,n,kind,duration,extra){
  w.trips.push({from:a.id,to:n.id,kind,duration,...extra})
}
test('relief accounts for travel, local demand, scent and an explicit commitment',()=>{
  const w=network(),a=site(w),b=site(w,'desert')
  b.sim.sugar=6 // 75s, too early for an adjacent trip
  b.sim.lineage.recognition=70
  site(w,'garden').sim.sugar=5 // 63s, more than 35s to spare
  assert.match(order(w,'respond','house'),/Sharing/)
  assert.equal(reliefChoice(w,a).n,b)
  reliefStep(w,send)
  assert.equal(w.trips[0].duration,50)
  assert.equal(a.sim.sugar,12)
  assert.equal(a.sim.relief.cargo,4)
  assert.match(reliefHTML(w,a),/75s of food, 50s journey/)
  order(w,'aid','garden')
  assert.equal(a.aid,'garden')
  assert.ok(!a.respond)
  order(w,'respond','house')
  assert.ok(!a.aid)
  assert.ok(a.respond)
})
test('second responder protects another nest and never spends through a closure',()=>{
  const w=network(),a=site(w),b=site(w,'home')
  a.respond=b.respond=true
  site(w,'garden').sim.sugar=2
  site(w,'desert').sim.sugar=0
  a.sim.climate={closed:true}
  reliefStep(w,send)
  assert.deepEqual(w.trips.map(t=>t.to),['desert'])
  a.sim.climate.closed=false
  reliefStep(w,send)
  assert.deepEqual(w.trips.map(t=>t.to),['desert','garden'])
  assert.equal(a.sim.sugar+b.sim.sugar,24)
})
test('no convoy through an independent relay or from a thin pantry',()=>{
  const w=network(),a=site(w)
  a.respond=true
  site(w,'desert').sim.sugar=0
  site(w,'creek').owner='kin'
  reliefStep(w,send)
  site(w,'creek').owner='us'
  a.sim.sugar=15
  reliefStep(w,send)
  assert.equal(w.trips.length,0)
  assert.equal(a.sim.sugar,15)
})
test('a nearby pantry beats a longer haul even when it appears last in Atlas',()=>{
  for(const reverse of [false,true]){
    const w=network()
    site(w,'home').respond=site(w,'house').respond=true
    site(w,'desert').sim.sugar=0
    if(reverse)w.nodes.reverse()
    reliefStep(w,send)
    assert.deepEqual(w.trips.map(t=>t.from),['house'])
  }
})
