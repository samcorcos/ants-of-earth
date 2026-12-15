import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,order,site} from '../src/campaign.js'
import {createGame,worker,step} from '../src/sim.js'
import {turnedAway,introduction,introductions,scentWarning,crossingHTML} from '../src/estrangement.js'
import {settle} from '../src/migration.js'
import {scentBarrier} from '../src/scent.js'

function pair(){
  const w=campaign(createGame(45)),a=site(w),n=site(w,'garden')
  n.owner='us'
  n.sim=campaign(createGame(77)).nodes[0].sim
  n.sim.lineage.recognition=58
  a.sim.lineage.recognition=83
  for(let i=0;i<2;i++)worker(a.sim)
  a.sim.capacity=7
  n.sim.capacity=7
  n.sim.rooms=1
  const t={from:a.id,to:n.id,barrier:scentBarrier(w,[a.id,n.id])}
  turnedAway(w,t)
  return {w,a,n,t,r:w.encounters[0]}
}
const advance=w=>introductions(w,(w,a,n,kind,duration,body)=>w.trips.push({kind,duration,...body}),()=>{})
test('record only the missing load, explain local costs and introduce one sister',()=>{
  const {w,a,n,t,r}=pair()
  turnedAway(w,{...t,cargo:'protein'})
  assert.equal(r.missed,2)
  assert.equal(r.sugar,2)
  assert.equal(r.protein,1)
  assert.match(scentWarning(w).title,/turned away/)
  assert.match(crossingHTML(w,r),/83 and 58/)
  assert.match(introduction(w,r),/place held/)
  assert.ok(!scentWarning(w))
  advance(w)
  assert.equal(a.sim.sugar,3)
  assert.equal(w.trips[0].party.length,1)
  assert.ok(scentBarrier(w,['home','garden']))
  settle(a,n,w.trips[0])
  assert.ok(!scentBarrier(w,['home','garden']))
  assert.match(crossingHTML(w,r),/Future carriers can pass/)
  assert.equal(n.sim.lineage.recognition,58)
  assert.equal(n.sim.lineage.speciated,false)
})
test('introduction waits for space and releases the hold on independence',()=>{
  const {w,a,n,r}=pair()
  for(let i=0;i<4;i++)worker(n.sim)
  introduction(w,r)
  advance(w)
  assert.equal(w.trips.length,0)
  assert.equal(a.sim.sugar,4)
  assert.match(order(w,'refuge',n.id),/introduction/)
  n.sim.ants.pop()
  n.sim.lay=120
  step(n.sim)
  assert.equal(n.sim.brood.length,2)
  order(w,'split',n.id)
  assert.ok(!n.sim.welcome)
  assert.ok(!scentWarning(w))
  advance(w)
  assert.equal(w.trips.length,0)
})
test('a replacement donor cannot use the original family’s offer',()=>{
  const {w,a,n,r}=pair()
  introduction(w,r)
  a.sim.seed++
  advance(w)
  assert.equal(n.sim.welcome,undefined)
  assert.equal(w.trips.length,0)
  assert.match(introduction(w,r),/changed hands/)
})
