import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,worker} from '../src/sim.js'
import {campaign,site,order} from '../src/campaign.js'
import {expeditionHTML} from '../src/expedition.js'
import {eggWindow} from '../src/brood.js'

function room(free=1){
  const w=campaign(createGame(42)),home=site(w),s=home.sim
  Object.assign(s,{capacity:10,rooms:2,lay:82.7,sugar:20})
  for(let i=0;i<7-free;i++)worker(s)
  const b=site(campaign(createGame(43))).sim
  Object.assign(site(w,'garden'),{owner:'us',sim:b,parent:'home'})
  Object.assign(b,{habitat:'garden',sugar:12,rooms:2,capacity:10,ecology:{age:500}})
  for(let i=0;i<5;i++)worker(b)
  w.active='garden'
  w.unlocked=true
  const show=()=>expeditionHTML(w,'home','','')
  return {w,s,b,show}
}
const warning=/reserves the last place now/

test('one named move holds the last place before a near egg, with no extra charge on a retry',()=>{
  const {w,s,b,show}=room()
  const before=structuredClone(w)
  assert.match(show(),/Move 1 reserves the last place now. Next egg in 18s/)
  assert.deepEqual(w,before)
  const id=b.ants.find(a=>!a.rival&&a.auto).id
  assert.match(show(),new RegExp('data-act="chooseMigrant:home:'+id+'"'))
  assert.match(order(w,'chooseMigrant','home',id),/leaves Rose Garden/)
  assert.equal(b.sugar,11)
  assert.equal(eggWindow(s).free,0)
  assert.equal(s.incoming,1)
  assert.doesNotMatch(show(),warning)
  assert.match(order(w,'move1','home'),/Reserve 1 space/)
  assert.equal(b.sugar,11)
})

test('warn about an available trio at the travel boundary and recalculate after one move',()=>{
  const {w,s,show}=room(3)
  s.lay=59.9
  assert.doesNotMatch(show(),warning)
  s.lay=60
  assert.match(show(),/Move 3 reserves the last place now. Next egg in 40s/)
  assert.doesNotMatch(show(),/Move 1 reserves/)
  s.lay=101
  assert.match(show(),/Move 3 reserves the last place now. Egg ready/)
  assert.match(order(w,'move1','home'),/Migration/)
  assert.equal(eggWindow(s).free,2)
  assert.doesNotMatch(show(),warning)
  assert.match(order(w,'move1','home'),/Migration/)
  assert.match(show(),/Move 1 reserves the last place now. Egg ready/)
})

test('omit the egg cue for a blocked party, idle laying clock or empty pantry',()=>{
  const {s,show,b}=room(3)
  b.sugar=2
  assert.doesNotMatch(show(),warning)
  b.sugar=12
  s.sugar=0
  assert.doesNotMatch(show(),warning)
  s.sugar=20
  s.searchNest={step:'escort'}
  assert.doesNotMatch(show(),warning)
  delete s.searchNest
  assert.match(show(),warning)
})

test('a sheltered place counts for eggs and a visiting worker does not',()=>{
  const {s,show}=room(4)
  assert.doesNotMatch(show(),warning)
  s.refuge={from:'garden',places:3,votes:[]}
  worker(s).visiting=true
  assert.equal(eggWindow(s).free,1)
  assert.match(show(),/Move 1 reserves the last place now/)
  s.incoming=1
  assert.equal(eggWindow(s).free,0)
  assert.doesNotMatch(show(),warning)
})
