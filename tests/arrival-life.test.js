import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,order} from '../src/campaign.js'
import {ageInfo,ageWorkers} from '../src/cohorts.js'
import {expeditionHTML} from '../src/expedition.js'
import {createGame,worker} from '../src/sim.js'
import {settle} from '../src/migration.js'

function setup(){
  const w=campaign(createGame(42)),home=site(w),s=home.sim,garden=site(w,'garden')
  const b=site(campaign(createGame(43))).sim
  Object.assign(garden,{sim:b,owner:'us',parent:'home'})
  Object.assign(b,{habitat:'garden',rooms:1,capacity:7})
  Object.assign(s,{sugar:12,rooms:2,capacity:10})
  w.unlocked=true
  const team=Array.from({length:4},()=>worker(s))
  return {w,home,garden,s,team}
}
const quiet=()=>assert.fail('Unexpected loss or warning')

test('a named departure retains the birth draw before the first age sample',()=>{
  const {w,s,team:[a,b]}=setup()
  const before=structuredClone(w),expected=ageInfo(s,a).left
  assert.equal(a.career.life,undefined)
  assert.ok(expeditionHTML(w,'garden').includes('data-act="chooseMigrant:garden:'+a.id+'"'))
  assert.match(order(w,'chooseMigrant','garden',999),/no longer free/)
  assert.deepEqual(w,before)
  assert.match(order(w,'chooseMigrant','garden',a.id),/leaves Oak Hollow/)
  const traveler=w.trips[0].party[0]
  assert.equal(traveler.career.life,expected)
  assert.equal(traveler.career.fieldSeconds,undefined)
  assert.equal(b.career.life,undefined)
})

test('a group keeps known clocks and legacy age with no extra field exposure',()=>{
  const {w,s,team}=setup()
  s.time=65000
  const [,known,fresh]=team
  Object.assign(known.career,{born:64600,life:5432,fieldSeconds:39})
  fresh.career.born=s.time
  const sampled=structuredClone(s)
  ageWorkers(sampled,quiet,quiet)
  const expected=team.slice(0,3).map(a=>sampled.ants.find(b=>b.id===a.id).career.life)
  assert.match(order(w,'move3','garden'),/Migration/)
  const group=w.trips[0].party
  assert.deepEqual(group.map(b=>b.career.life),expected)
  assert.deepEqual(group.map(b=>b.career.fieldSeconds),[undefined,39,undefined])
  assert.deepEqual(group.map(b=>b.age),[65000,400,0])
  assert.equal(s.sugar,9)
})

test('an older trip lacking a birth clock keeps the previous arrival rule',()=>{
  const {w,home,garden,team:[a]}=setup()
  assert.match(order(w,'chooseMigrant','garden',a.id),/leaves Oak Hollow/)
  const t=structuredClone(w.trips[0])
  delete t.party[0].career.life
  assert.match(settle(home,garden,t),/settled/)
  const s=garden.sim,b=s.ants.at(-1)
  assert.equal(b.career.life,undefined)
  const expected=ageInfo(s,b)
  ageWorkers(s,quiet,quiet)
  assert.equal(b.career.life,expected.left+expected.age)
  assert.equal(b.career.fieldSeconds,undefined)
})
