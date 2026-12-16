import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,step,command} from '../src/sim.js'
import {createLineage,traits} from '../src/lineage.js'
import {campaign,site,order} from '../src/campaign.js'
import {openingChoice,openingOrder} from '../src/opening.js'
import {relocate,settle} from '../src/migration.js'
import {harvestHTML,harvestOrder,sharedPair,sharedStep} from '../src/harvest.js'

// Carbon budget control. These two traits came from the parent and daughter
// in the full seven-nest seed 73 save. Isolate them from size, Red and weather.
function controlled(habitat,src=habitat,seed=42){
  const s=createGame(seed)
  s.ants.splice(1)
  s.rival.brood=[]
  s.rival.capacity=0
  worker(s);worker(s)
  const lineage=createLineage('trail',seed)
  lineage.generation=src==='desert'?3:2
  lineage.genes.climate=src==='desert'?.39014036758104337:-.27476776862051333
  Object.assign(s,{habitat,lineage,rooms:1,capacity:3,brood:[],sugar:3,climate:{closed:true}})
  for(const f of s.foods)f.amount=0
  Object.assign(s.foods[6],{seen:true,amount:6})
  return s
}
function solo(habitat,src){
  const s=controlled(habitat,src),f=s.foods[6]
  const times=[]
  let dry=0
  for(const a of s.ants.slice(1))command(s,{type:'role',id:a.id,role:'nurse'})
  for(let i=0;i<510*30;i++){
    if(s.ants[0].task==='idle'&&f.amount)command(s,{type:'food',id:6})
    step(s);traits(s,1/30)
    if(s.hungry)dry++
    if(s.stats.delivered>times.length)times.push(Math.round(s.time))
  }
  return {times,dry:Math.round(dry/30),lost:s.stats.lost}
}
test('same route, roster and harvest, opposite survival on each side of the crossing',()=>{
  const parent=solo('creek','creek'),daughter=solo('desert','desert')
  const dryParent=solo('desert','creek'),wetDaughter=solo('creek','desert')
  assert.equal(parent.times.length,6)
  for(const r of [daughter,dryParent,wetDaughter])assert.deepEqual(parent.times,r.times)
  assert.deepEqual([parent.lost,daughter.lost,dryParent.lost,wetDaughter.lost],[0,0,1,1])
  assert.ok(parent.dry<wetDaughter.dry&&daughter.dry<dryParent.dry)
})

function joined(destination='creek',source='desert'){
  const w=campaign(createGame())
  w.active=destination
  const n=site(w),a=site(w,source)
  Object.assign(n,{owner:'us',sim:controlled(destination,'creek')})
  Object.assign(a,{owner:'us',sim:controlled(source,'desert',43)})
  const s=n.sim
  s.capacity=4
  worker(a.sim);worker(a.sim)
  a.sim.sugar=8
  const party=relocate(a,n,1)
  settle(a,n,{...party,duration:40})
  for(const b of s.ants)command(s,{type:'role',id:b.id,role:b===s.ants[0]||b.origin?'carrier':'nurse'})
  command(s,{type:'assign',id:6})
  for(let i=0;i<30*75;i++){step(s);traits(s,1/30)}
  return {w,a,n,s}
}
test('physical returns from one fruit compare identical income with inherited costs',()=>{
  const {w,n,s}=joined()
  const {guest,host,f}=sharedPair(s)
  assert.equal(guest.fruitRun.sugar,2)
  assert.equal(host.fruitRun.sugar,2)
  assert.equal(guest.fruitRun.seconds,host.fruitRun.seconds)
  assert.match(harvestHTML(w,n),/3.8 sugar.*4.6 sugar.*\+13%.*-12%/)
  f.fell=s.time
  assert.equal(sharedPair(s),undefined)
})
test('one reservation keeps an egg out and sends a real sister at ordinary cost',()=>{
  const {w,a,n,s}=joined()
  assert.match(harvestOrder(w,'invite'),/Waiting/)
  sharedStep(w,n,order,()=>{})
  assert.equal(w.trips.length,0)
  s.capacity++
  s.lay=101
  s.sugar=5
  step(s)
  assert.equal(s.brood.length,0)
  a.sim.sugar=2
  sharedStep(w,n,order,()=>{})
  assert.equal(w.trips.length,0)
  a.sim.sugar=3
  sharedStep(w,n,order,()=>{})
  assert.equal(w.trips[0].party.length,1)
  assert.equal(w.trips[0].party[0].career.inherited.climate,a.sim.lineage.genes.climate)
  assert.equal(a.sim.sugar,2)
  assert.equal(s.incoming,1)
  assert.equal(a.sim.ants.length,3)
  assert.equal(s.harvestSeat,undefined)
})
test('cancel, lost access, replacement and timeout release the nursery without spending',()=>{
  const {w,a,n,s}=joined()
  for(const action of ['release','kin','replacement','timeout']){
    a.owner='us'
    a.sim.seed=43
    harvestOrder(w,'invite')
    assert.ok(s.harvestSeat)
    if(action==='release')harvestOrder(w,'release')
    else{
      if(action==='kin')a.owner='kin'
      if(action==='replacement')a.sim.seed++
      if(action==='timeout')w.time+=300
      sharedStep(w,n,order,()=>{})
    }
    assert.equal(s.harvestSeat,undefined)
    assert.equal(w.trips.length,0)
  }
  s.capacity++;s.sugar=3;s.lay=101
  step(s)
  assert.equal(s.brood.length,1)
})

test('a standing invitation waits for a home worker to finish her short shift',()=>{
  const {w,a,n,s}=joined('house','home')
  const home=a.sim,{a:carrier,fruit}=openingChoice(home)
  for(const b of home.ants)if(b!==carrier&&b.id!==home.player)
    command(home,{type:'role',id:b.id,role:'nurse'})
  openingOrder(home,'carrier-'+carrier.id+'-'+fruit.id,command)
  assert.ok(home.opening.active)
  s.capacity++
  assert.match(harvestOrder(w,'invite'),/Waiting/)
  const sugar=home.sugar
  sharedStep(w,n,order,()=>{})
  assert.equal(w.trips.length,0)
  assert.equal(s.harvestSeat.wait,'Waiting for a free forager')
  assert.equal(home.sugar,sugar)
  assert.ok(home.opening.active)
  openingOrder(home,'end',command)
  sharedStep(w,n,order,()=>{})
  assert.equal(w.trips.length,1)
  assert.equal(w.trips[0].party[0].career.originKey,home.seed+'/'+carrier.id)
  assert.equal(home.sugar,sugar-1)
})
