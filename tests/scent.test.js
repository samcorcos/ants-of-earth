import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site,advance,order} from '../src/campaign.js'
import {createGame,worker,step} from '../src/sim.js'
import {scentBarrier} from '../src/scent.js'
import {expeditionHTML} from '../src/expedition.js'

function setup(){
  const s=createGame(61),w=campaign(s),n=site(w,'garden')
  s.sugar=40
  for(let i=0;i<3;i++)worker(s)
  n.owner='us'
  n.sim=createGame(80)
  campaign(n.sim)
  Object.assign(n.sim,{habitat:'garden',rooms:1,capacity:7})
  n.sim.lineage.recognition=75
  return w
}
function run(w,seconds){
  for(let i=0;i<seconds*30;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}
test('unfamiliar scent costs one load without changing species, an actual adoption restores full deliveries',()=>{
  const w=setup(),n=site(w,'garden')
  assert.match(expeditionHTML(w,n.id,''),/4 arrive/)
  order(w,'supply',n.id)
  const reload=JSON.parse(JSON.stringify(w))
  run(reload,26)
  assert.equal(site(reload,n.id).refusal.delivered,4)
  assert.equal(site(reload,n.id).sim.lineage.speciated,false)
  order(w,'move1',n.id)
  run(w,42)
  assert.equal(scentBarrier(w,['home','garden']),undefined)
  order(w,'supply',n.id)
  run(w,26)
  assert.ok(w.log.some(e=>e.text.includes('received six sugar')))
  assert.equal(n.refusal,undefined)
})
test('an isolated species with recognizable nest odor still shares food',()=>{
  const w=setup(),n=site(w,'garden')
  n.sim.lineage.speciated=true
  n.sim.lineage.recognition=82
  order(w,'supply',n.id)
  assert.equal(w.trips[0].barrier,undefined)
})
