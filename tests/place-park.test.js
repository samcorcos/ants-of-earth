import test from 'node:test'
import assert from 'node:assert/strict'
import {parkSeed,parkAnchor,parkPace,green,parkWay,parkWeather} from '../src/park.js'
import {command,createGame,step} from '../src/sim.js'
import {planRoute} from '../src/trail.js'
import {placeStart,placeName} from '../src/place.js'

test('the mapped park pixel under the nest is north of the river in the same projection',()=>{
  assert.deepEqual(placeStart('park'),{mode:'park',seed:38661476})
  assert.equal(placeName(parkSeed),'Fair Oaks Park')
  // Independent State Plane projections of three Landsat pixel centers.
  for(const [x,y,E,N] of [[1150,1200,6771599.49148,2003566.53138],
    [1230,1200,6771695.16436,2003592.91557],[1150,1280,6771626.36027,2003472.69671]]){
    const [u,v]=parkAnchor(x,y)
    assert.ok(Math.hypot(u-(52+.095*.195*(E-6758750)),v-(114+.095*(1368-.195*(N-1992338))))<.00001)
  }
  assert.equal(green(1310,1200),20)
  assert.equal(green(1310,1360),76)
  assert.equal(green(1550,1120),null)
  assert.equal(parkPace(1310,1200,0),.26)
  assert.equal(parkPace(1310,1200,60),1)
  assert.equal(parkPace(1310,1360,0),1)
  assert.match(parkWeather(60),/Cloud/)
  assert.match(parkWeather(120),/Sun/)
})

function gather(start,points){
  let s=createGame(parkSeed,'park')
  while(s.time<start-1e-8)step(s)
  const plan=planRoute(s,s.foods[0],points)
  command(s,{type:'trail',id:0,points})
  command(s,{type:'food',id:0})
  while(!s.stats.delivered&&s.time<start+80){
    step(s)
    if(s.tick===start*30+180)s=JSON.parse(JSON.stringify(s))
  }
  assert.equal(s.stats.delivered,1)
  assert.ok(s.foods[0].taught)
  assert.deepEqual(s.foods[0].planned.points,points)
  return {actual:s.time-start,estimate:plan.seconds,hot:plan.hot}
}

test('the same measured clearing reverses the best real route as a cloud passes',()=>{
  const straight=gather(0,[]),rim=gather(0,parkWay)
  assert.ok(straight.hot&&!rim.hot)
  assert.ok(straight.actual>rim.actual+10&&straight.estimate>rim.estimate)
  const cloud=gather(60,[]),covered=gather(60,parkWay)
  assert.ok(!cloud.hot&&!covered.hot)
  assert.ok(cloud.actual+5<covered.actual&&cloud.estimate<covered.estimate)
  assert.ok(Math.abs(rim.actual-covered.actual)<.01)
})
