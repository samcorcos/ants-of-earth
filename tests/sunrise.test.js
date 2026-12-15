import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame} from '../src/sim.js'
import {riverWet} from '../src/locality.js'
import {prepareHabitat} from '../src/ecology.js'
import {parkAnchor} from '../src/park.js'
import {projected} from '../src/river-plan.js'
import {cover,bridgePoint} from '../src/sunrise-data.js'
import {park,spanPoint} from '../src/sunrise-map.js'
import {deck,ledge,prepareSunrise,sunriseOptions,unsafe} from '../src/sunrise.js'

test('the same Sunrise meridian reaches the river and field from Fair Oaks Park',()=>{
  assert.deepEqual(bridgePoint,[2339,1258])
  assert.equal(spanPoint.x,bridgePoint[0])
  assert.ok(riverWet(spanPoint,0))
  assert.ok(ledge({x:bridgePoint[0],y:bridgePoint[1]}))
  assert.ok(deck.every(p=>!riverWet(p)))
  assert.deepEqual(projected(park.x,park.y),parkAnchor())
  const meters=Math.hypot(park.x-spanPoint.x,park.y-spanPoint.y)*.3048006096/.195
  assert.ok(meters>3000&&meters<3100)
  assert.equal(cover.length,58)
  assert.ok(cover.every(row=>/^[\da-f]{80}$/.test(row)))
})

test('flood reaches the unprotected line. Both ledge ramps stay above water',()=>{
  const s=createGame(42)
  prepareHabitat(s,'creek')
  assert.equal(s.sunrise,undefined)
  prepareSunrise(s)
  assert.equal(sunriseOptions(s).fruit,undefined)
  const f=s.foods[12]
  f.seen=true
  const {direct,shelter}=sunriseOptions(s)
  function wet({path}){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y))
      for(let j=0;j<=n;j++)if(unsafe({x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n}))return true
    }
    return false
  }
  assert.ok(wet(direct))
  assert.ok(!wet(shelter))
  assert.ok(direct.seconds<shelter.seconds)
  assert.ok(shelter.waypoints.length===2)
  f.amount=0
  assert.equal(sunriseOptions(s).fruit,undefined)
  f.amount=5;f.x-=400
  assert.equal(sunriseOptions(s).fruit,undefined)
})
