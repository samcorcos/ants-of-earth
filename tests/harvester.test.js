import {test} from 'node:test'
import assert from 'node:assert/strict'
import {harvesterOrder,homecoming,holdAtGate,restSavings,harvesterHTML} from '../src/harvester.js'
import {createGame,worker} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {lineageOrder} from '../src/lineage.js'

function colony(){
  const s=createGame(8)
  campaign(s,'seed')
  const a=worker(s)
  lineageOrder(s,'grain-pace')
  return {s,a}
}
test('a genuine deposit lets another forager leave, the scent of success fades faster in heat',()=>{
  const {s,a}=colony()
  assert.equal(holdAtGate(s,a,null,0),false)
  assert.equal(holdAtGate(s,a,null,1),true)
  const b=worker(s)
  homecoming(s,b)
  assert.equal(holdAtGate(s,a,null,1),true)
  b.load='protein'
  homecoming(s,b)
  assert.equal(holdAtGate(s,a,null,1),false)
  assert.match(harvesterHTML(s),/Worker 3 returned/)
  s.time+=15
  assert.equal(holdAtGate(s,a,null,1),false)
  s.heat=.6
  assert.equal(holdAtGate(s,a,null,1),true)
  assert.equal(holdAtGate(s,a,{heavy:true},5),false)
  s.sugar=2
  assert.equal(holdAtGate(s,a,null,5),false)
})
test('only real idle ants waiting at home conserve energy, no extra seeds or sugar',()=>{
  const {s,a}=colony()
  s.energy=30
  holdAtGate(s,a,null,2)
  restSavings(s,1)
  assert.equal(s.energy,30)
  s.heat=1
  restSavings(s,1)
  assert.equal(s.energy,29.55)
  a.x+=110
  restSavings(s,1)
  assert.equal(s.energy,29.55)
  assert.equal(s.sugar,4)
  assert.equal(s.lineage.economy.reserve,0)
  harvesterOrder(s)
  assert.equal(a.wait,0)
  assert.equal(s.pulse.enabled,false)
  assert.ok(!a.holding)
})
test('a load in another species or from Red cannot stimulate our harvesters',()=>{
  const {s}=colony()
  const red=worker(s,true)
  red.load='sugar'
  homecoming(s,red)
  assert.equal(s.pulse.arrivals.length,0)
  const trail=createGame()
  campaign(trail)
  lineageOrder(trail,'grain-pace')
  assert.equal(trail.pulse,undefined)
  assert.equal(harvesterHTML(trail),'')
})
