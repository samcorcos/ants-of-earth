import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,step,worker} from '../src/sim.js'
import {advance,campaign,order,site} from '../src/campaign.js'
import {pledgeOrder,packDeposit} from '../src/pledge.js'

function world(){
  const s=createGame(45),w=campaign(s)
  for(let i=0;i<3;i++)worker(s)
  s.sugar=24;s.protein=10
  for(const b of s.ants)b.auto=true
  for(const f of s.foods)f.seen=true
  const n=site(w,'garden')
  n.sim=createGame(55)
  campaign(n.sim)
  n.sim.habitat=n.id
  n.owner='us'
  n.sim.sugar=3
  return w
}
function tick(w,t){
  for(let i=0;i<t*30;i++){
    step(site(w).sim,1/30)
    advance(w,1/30)
  }
}
test('workers with a full pantry collect three fresh loads, relay them once and remember the packer',()=>{
  const w=world(),s=site(w).sim
  pledgeOrder(w,'garden',0)
  assert.equal(s.pledge.packed,0)
  assert.equal(s.sugar,24)
  for(let t=0;t<90&&!w.trips.length;t++)tick(w,1)
  const trip=w.trips[0]
  assert.equal(trip?.kind,'supply')
  assert.equal(trip.packedBy,s.pledge.last.number)
  assert.ok(s.ants.some(a=>a.number===trip.packedBy&&a.career.delivered))
  assert.equal(s.pledge.sent,6)
  assert.equal(s.pledge.packed,0)
  assert.equal(s.pledge.state,'transit')
  assert.ok(s.stats.delivered>=3)
  const restored=JSON.parse(JSON.stringify(w))
  pledgeOrder(restored,'stop')
  tick(restored,26)
  assert.equal(restored.deliveries,1)
  assert.ok(restored.log.some(e=>e.text.includes('received six sugar')))
  assert.equal(restored.trips.length,0)
})
test('protein basket preserves reserves, excludes rival loads and unpacks once on secession',()=>{
  const w=world(),s=site(w).sim,n=site(w,'garden')
  n.sim.protein=0
  const f=s.foods.find(b=>b.kind==='protein'&&b.amount)
  pledgeOrder(w,n.id,f.id)
  const a={source:f.id,load:'protein',number:6,id:16}
  s.protein=2
  assert.equal(packDeposit(s,a,1),0)
  s.protein++
  assert.equal(packDeposit(s,{...a,rival:true},1),0)
  assert.equal(packDeposit(s,{...a,source:0},1),0)
  assert.equal(packDeposit(s,a,1),1)
  assert.equal(s.protein,2)
  order(w,'split',n.id)
  assert.equal(s.protein,3)
  assert.equal(s.pledge,undefined)
  pledgeOrder(w,'stop')
  assert.equal(s.protein,3)
})
test('protein follows the same reserved lanes and cannot become sugar on arrival',()=>{
  const w=world(),s=site(w).sim,n=site(w,'garden')
  n.sim.protein=0
  const f=s.foods.find(b=>b.kind==='protein'&&b.amount)
  pledgeOrder(w,n.id,f.id)
  for(let i=0;i<3;i++)packDeposit(s,{source:f.id,load:'protein',number:i,id:i},1)
  tick(w,1)
  assert.equal(w.trips[0].cargo,'protein')
  assert.match(order(w,'supply',n.id),/No open route/)
  tick(w,26)
  assert.equal(w.deliveries,1)
  assert.ok(w.log.some(e=>e.text.includes('received three protein')))
})
test('a bare trail waits for a real discovery and automatically follows a taught route',()=>{
  const w=world(),s=site(w).sim
  pledgeOrder(w,'garden',0)
  s.foods[0].amount=0
  tick(w,1)
  assert.equal(s.pledge.state,'dry')
  const fresh=s.foods.find(f=>f.kind==='sugar'&&f.amount)
  fresh.taught=true;fresh.fades=50
  tick(w,1)
  assert.equal(s.pledge.source,fresh.id)
  assert.equal(s.pledge.state,'packing')
  site(w,'garden').sim.sugar=16
  tick(w,1)
  assert.equal(s.pledge.state,'full')
})
