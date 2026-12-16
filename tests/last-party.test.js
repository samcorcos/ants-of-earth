import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker} from '../src/sim.js'
import {campaign,site,order} from '../src/campaign.js'
import {species} from '../src/lineage.js'
import {muster} from '../src/foray.js'
import {available,freeSpaces} from '../src/migration.js'
import {recoveryHTML} from '../src/recovery.js'
import {pack,restore} from './relay-yard.js'

function camp(id='trail'){
  const w=campaign(createGame(42),id),s=site(w).sim
  Object.assign(s,{sugar:18,rooms:2,capacity:10})
  const crew=Array.from({length:6},()=>worker(s))
  Object.assign(site(w,'garden'),{owner:'red',defense:4})
  w.unlocked=true
  return {w,s,crew}
}

for(const {id} of species)test(id+' parties can take a live or unrecorded sister, including after reload',()=>{
  const {w,crew:[guard,b,c]}=camp(id)
  guard.role='guard'
  Object.assign(guard.career,{born:-16,fieldSeconds:40,life:40})
  delete b.career.life
  for(const left of [0,.001,null]){
    if(left===null)delete guard.career.life
    else guard.career.life=40+left
    for(const realm of [structuredClone(w),restore(pack(w))]){
      const h=site(realm),s=h.sim
      const seats=freeSpaces(s),before=structuredClone(s)
      const expected=left===0?[b.number,c.number]:[guard.number,b.number]
      assert.deepEqual(muster(h).party.map(a=>a.number),expected)
      assert.deepEqual(available(s).slice(0,2).map(a=>a.number),expected)
      assert.deepEqual(s,before)
      assert.match(order(realm,'raid','garden'),/strength 2/)
      const after=restore(pack(realm))
      assert.deepEqual(after.trips[0].party.map(a=>a.number),expected)
      assert.equal(freeSpaces(site(after).sim),seats)
      assert.equal(site(after).sim.sugar,13)
      assert.equal(site(after).sim.outgoing,2)
    }
  }
})

test('an expired worker cannot be the sole available sister on a paid contest',()=>{
  const {w,s,crew:[a,...rest]}=camp()
  for(const b of rest)b.load='sugar'
  Object.assign(a.career,{life:20,born:-20})
  assert.match(order(w,'raid','garden'),/Wait for a healthy free worker/)
  assert.equal(s.sugar,18)
  assert.equal(w.trips.length,0)
  assert.ok(s.ants.includes(a))
  a.career.born+=.01
  assert.match(order(w,'raid','garden'),/strength 1/)
})

test('a recovery move warns about the first eligible sister, even on another site’s page',()=>{
  const {w,crew:[a,b]}=camp()
  const from=site(w,'garden'),lost=site(w,'creek')
  const garden=site(campaign(createGame(46))).sim
  Object.assign(garden,{habitat:'garden',capacity:10,rooms:2})
  Object.assign(from,{owner:'us',sim:garden})
  for(let i=0;i<3;i++)worker(garden)
  lost.sim={over:true,seed:100}
  w.ledger.push({id:'creek',seed:100,fall:{reason:'old age',sugar:2,protein:4}})
  a.career.life=30
  a.load='sugar'
  b.career.life=40
  assert.match(recoveryHTML(w,lost),/move1:garden.*#3 may die on arrival/)
  a.load=null
  assert.match(recoveryHTML(w,lost),/move1:garden.*#2 may die on arrival/)
  a.career.life=41
  assert.doesNotMatch(recoveryHTML(w,lost),/may die on arrival/)
  assert.match(order(w,'move1','garden'),/Migration/)
  assert.equal(w.trips[0].party[0].number,a.number)
})
