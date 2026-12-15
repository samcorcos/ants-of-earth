import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,order,site,workers} from '../src/campaign.js'
import {createGame,step,worker} from '../src/sim.js'
import {refugeStep} from '../src/refuge.js'
import {settle,freeSpaces} from '../src/migration.js'

function network(){
  const w=campaign(createGame(42)),a=site(w),n=site(w,'house')
  n.owner='us'
  n.sim=campaign(createGame(73)).nodes[0].sim
  for(let i=0;i<4;i++)worker(a.sim)
  a.sim.capacity=7
  a.sim.sugar=4
  n.sim.sugar=18
  n.sim.rooms=1
  n.sim.capacity=7
  n.sim.lay=100
  worker(n.sim)
  assert.match(order(w,'refuge','house'),/hold three/)
  return {w,a,n}
}
function check(w){
  refugeStep(w,(w,a,n,kind,duration,extras)=>w.trips.push({from:a.id,to:n.id,kind,duration,...extras}),()=>{})
}
test('refuge saves three future places without deleting brood or giving free space',()=>{
  const {w,n}=network()
  assert.equal(freeSpaces(n.sim),3)
  step(n.sim)
  assert.equal(n.sim.brood.length,2)
  order(w,'refuge','house')
  step(n.sim)
  assert.equal(n.sim.brood.length,3)
  assert.equal(freeSpaces(n.sim),2)
})
test('the second report at home authorizes a paid trip, preserving workers across reload',()=>{
  const {w,a,n}=network()
  const volunteers=a.sim.ants.filter(b=>b.auto&&!b.rival)
  for(const b of volunteers.slice(1))b.x+=500
  check(w)
  assert.equal(w.trips.length,0)
  volunteers[1].x-=500
  volunteers[0].career.delivered=44
  check(w)
  assert.equal(a.sim.sugar,1)
  assert.equal(workers(a.sim),2)
  assert.equal(freeSpaces(n.sim),0)
  assert.equal(w.trips[0].duration,40)
  const saved=JSON.parse(JSON.stringify(w))
  settle(site(saved),site(saved,'house'),saved.trips[0])
  const h=site(saved,'house').sim
  assert.equal(workers(h),5)
  assert.ok(h.ants.some(b=>b.career.delivered===44))
  assert.equal(freeSpaces(h),0)
  assert.equal(site(saved).sim.outgoing,0)
  assert.equal(h.refuge,undefined)
})
test('new owners and replacement nests cannot inherit permission to pull workers',()=>{
  const {w,n}=network()
  order(w,'split','house')
  assert.equal(n.sim.refuge,undefined)
  const b=network()
  b.a.sim.seed++
  check(b.w)
  assert.equal(b.n.sim.refuge,undefined)
  assert.equal(b.w.trips.length,0)
})
test('a hungry host refuses and an unfamiliar one admits only one introduction',()=>{
  const {w,n,a}=network()
  n.sim.sugar=10
  check(w)
  assert.equal(w.trips.length,0)
  n.sim.sugar=18
  n.sim.lineage.recognition=40
  check(w)
  assert.equal(w.trips[0].party.length,1)
  assert.equal(n.sim.refuge.places,2)
  assert.equal(a.sim.sugar,3)
  check(w)
  assert.equal(w.trips.length,1)
})
