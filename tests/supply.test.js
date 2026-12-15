import assert from 'node:assert/strict'
import test from 'node:test'
import {advance,campaign,mission,order,site,visit} from '../src/campaign.js'
import {createGame,step} from '../src/sim.js'
import {links,supplyArrived,supplyRoute,supplyTime} from '../src/supply.js'

const atlas=()=>({
  nodes:[...new Set(links.flat())].map(id=>({id,owner:'us',sim:{over:false}})),
  trips:[]
})
function dispatch(w,from,to){
  const route=supplyRoute(w,from,to)
  assert.ok(route)
  const t={kind:'supply',from,to,route,duration:supplyTime(route)}
  w.trips.push(t)
  return t
}

test('travel time counts every leg along the shortest surviving owned route',()=>{
  const w=atlas()
  assert.equal(supplyRoute(w,'home','home'),null)
  assert.equal(supplyRoute(w,'home','missing'),null)
  assert.equal(supplyTime(supplyRoute(w,'home','house')),25)
  const route=supplyRoute(w,'home','forest')
  assert.deepEqual(route,['home','garden','creek','forest'])
  assert.equal(supplyTime(route),75)
  site(w,'garden').owner='kin'
  assert.deepEqual(supplyRoute(w,'home','forest'),['home','house','creek','forest'])
  site(w,'house').sim.over=true
  assert.equal(supplyRoute(w,'home','forest'),null)
  assert.equal(supplyRoute(w,'house','home'),null)
  assert.equal(supplyRoute(w,'home','garden'),null)
})

test('same-way traffic reroutes around reserved legs, including after a save',()=>{
  const w=atlas()
  w.trips.push({from:'home',to:'garden',kind:'move'})
  assert.deepEqual(dispatch(w,'home','coast').route,['home','garden','creek','coast'])
  assert.deepEqual(supplyRoute(w,'garden','home'),['garden','home'])
  assert.deepEqual(supplyRoute(w,'home','garden'),['home','house','garden'])
  assert.deepEqual(supplyRoute(w,'forest','coast'),null)
  const saved=JSON.parse(JSON.stringify(w))
  assert.deepEqual(dispatch(saved,'home','forest').route,['home','house','creek','forest'])
  assert.equal(supplyRoute(saved,'home','garden'),null)
  assert.deepEqual(supplyRoute(saved,'coast','home'),['coast','creek','garden','home'])
  saved.trips.shift()
  saved.trips.shift()
  assert.deepEqual(supplyRoute(saved,'home','garden'),['home','garden'])
})

test('a gone destination or relay sinks the shipment but losing the sender does not',()=>{
  const w=atlas()
  const t=dispatch(w,'home','coast')
  for(const id of t.route.slice(1)){
    const n=site(w,id)
    n.owner='kin'
    assert.equal(supplyArrived(w,t),false)
    n.owner='us'
    n.sim.over=true
    assert.equal(supplyArrived(w,t),false)
    n.sim.over=false
  }
  assert.equal(w.deliveries,undefined)
  assert.equal(w.routes,undefined)
  site(w,'home').owner='wild'
  assert.ok(supplyArrived(w,t))
  assert.equal(w.deliveries,1)
})

test('reverse trips and alternate paths score the same route, while old trips still arrive',()=>{
  const w=atlas()
  const t=dispatch(w,'home','creek')
  assert.ok(supplyArrived(w,t))
  w.trips=[]
  const reverse=dispatch(w,'creek','home')
  assert.ok(supplyArrived(w,reverse))
  w.trips=[]
  site(w,'garden').owner='red'
  const detour=dispatch(w,'home','creek')
  assert.notDeepEqual(detour.route,t.route)
  assert.ok(supplyArrived(w,detour))
  assert.equal(w.deliveries,3)
  assert.deepEqual(w.routes,['creek:home'])
  site(w,'creek').owner='red'
  assert.ok(supplyArrived(w,{from:'home',to:'desert',kind:'supply'}))
  assert.equal(w.deliveries,4)
  assert.deepEqual(w.routes,['creek:home','desert:home'])
})

function yard(){
  const w=campaign(createGame())
  const home=site(w,'home').sim
  home.sugar=40
  for(const id of ['garden','creek']){
    const n=site(w,id)
    n.owner='us'
    n.sim=structuredClone(home)
    n.sim.habitat=id
    n.sim.sugar=4
  }
  return w
}
function play(w,seconds){
  for(let i=0;i<seconds*30;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}

test('the supply mission requires three deliveries and two distinct endpoint pairs',()=>{
  const w=yard()
  const done=()=>mission(w).find(([id])=>id==='network')[2]
  order(w,'supply','garden')
  play(w,26)
  assert.equal(w.deliveries,1)
  assert.equal(site(w,'garden').sim.sugar,10)
  assert.ok(visit(w,'garden'))
  order(w,'supply','home')
  play(w,26)
  assert.ok(visit(w,'home'))
  order(w,'supply','garden')
  play(w,26)
  assert.equal(w.deliveries,3)
  assert.equal(w.routes.length,1)
  assert.ok(!done())
  assert.ok(!w.achieved.network)
  order(w,'supply','creek')
  assert.deepEqual(w.trips[0].route,['home','garden','creek'])
  assert.equal(w.trips[0].duration,50)
  play(w,48)
  assert.ok(!done())
  play(w,4)
  assert.equal(w.routes.length,2)
  assert.ok(done())
  assert.ok(w.achieved.network)
})

test('standing aid and manual orders wait behind the same reserved leg without spending twice',()=>{
  const w=yard()
  order(w,'supply','garden')
  order(w,'supply','creek')
  order(w,'aid','creek')
  play(w,22)
  assert.equal(w.trips.length,1)
  assert.equal(site(w,'home').sim.sugar,34)
  play(w,5)
  assert.equal(w.trips.length,1)
  assert.deepEqual(w.trips[0].route,['home','garden','creek'])
  assert.equal(site(w,'home').sim.sugar,28)
  order(w,'split','garden')
  play(w,52)
  assert.equal(w.deliveries,1)
  assert.ok(site(w,'creek').sim.sugar<7)
  assert.equal(w.trips.length,0)
})

test('an adopted sister can guide a shipment across her independent nest until she dies',()=>{
  const w=atlas(),creek=site(w,'creek'),forest=site(w,'forest')
  forest.sim.seed=17
  creek.owner='kin'
  creek.sim.ants=[{health:1,career:{homeSeed:17,originNumber:11}}]
  assert.equal(supplyRoute(w,'desert','coast'),null)
  assert.equal(supplyRoute(w,'forest','creek'),null)
  assert.equal(supplyRoute(w,'home','forest'),null)
  const shipment=dispatch(w,'forest','desert')
  assert.deepEqual(shipment.route,['forest','creek','desert'])
  assert.equal(supplyRoute(w,'forest','coast'),null)
  assert.deepEqual(supplyRoute(w,'desert','forest'),['desert','creek','forest'])
  assert.ok(supplyArrived(structuredClone(w),shipment))
  forest.sim.seed=18
  assert.equal(supplyArrived(w,shipment),false)
  forest.sim.seed=17
  creek.sim.ants[0].health=0
  assert.equal(supplyArrived(w,shipment),false)
  assert.equal(supplyRoute(w,'desert','forest'),null)
})

test('a familiar guide cannot bypass a sealed trial bank or displace a managed connection',()=>{
  const w=atlas(),creek=site(w,'creek')
  site(w,'forest').sim.seed=21
  creek.owner='kin'
  creek.sim.ants=[{health:1,career:{homeSeed:21,originNumber:5}}]
  w.finale={status:'running',relay:{closed:['creek','house']}}
  assert.equal(supplyRoute(w,'forest','house'),null)
  w.bypass=['forest','coast']
  assert.deepEqual(supplyRoute(w,'forest','coast'),['forest','coast'])
})
