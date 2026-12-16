import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {goalText} from '../src/unlocks.js'
import {clutchHint} from '../src/founding.js'
import {eggWindow} from '../src/brood.js'
import {inviteSisters,welcomeHTML} from '../src/welcome.js'

function chamber(){
  const w=campaign(createGame(42)),home=site(w),garden=site(w,'garden')
  for(let i=1;i<7;i++)worker(home.sim)
  home.sim.sugar=20
  const s=site(campaign(createGame(43))).sim,a=s.ants[0]
  Object.assign(garden,{owner:'us',sim:s,parent:'home'})
  w.active='garden'
  w.unlocked=true
  Object.assign(s,{habitat:'garden',rooms:1,capacity:7,time:61.56,lay:21.56,sugar:4,
    firstClutch:{protein:true,fed:true,sugar:false},ecology:{age:61}})
  s.stats.fed=1
  Object.assign(a,{inside:true,task:'idle',auto:false})
  return {s,w,a,hint:()=>goalText(clutchHint(s,a)[1])}
}

test('an invitation reserves the places before arrival and the advice follows the choice',()=>{
  for(const count of [1,3]){
    const {s,w,hint}=chamber()
    const before=structuredClone(w)
    const card=welcomeHTML(w)
    assert.match(card,/invite:1:home[\s\S]*room for 3 eggs[\s\S]*invite:3:home[\s\S]*Room left for 1 egg/)
    assert.deepEqual(w,before)
    assert.match(inviteSisters(w,count),/Migration/)
    assert.equal(eggWindow(s).free,4-count)
    if(count===1){
      assert.match(hint(),/sugar.*third egg/)
      assert.doesNotMatch(hint(),/Dig for more space/)
    }else{
      assert.match(hint(),/Arrivals hold 3 places. Room for 1 egg. Dig for more space/)
      s.firstClutch.sugar=true
      assert.doesNotMatch(hint(),/three sugar|third egg/)
      assert.match(hint(),/Room for 1 egg/)
      s.rooms++
      s.capacity+=3
      assert.match(hint(),/Keep three sugar/)
    }
  }
})

test('travel holds, relief places and actual residents all count. Visiting workers do not',()=>{
  const {w,s,a,hint}=chamber()
  s.refuge={places:1}
  s.outgoing=1
  assert.equal(eggWindow(s).free,2)
  assert.match(hint(),/Room for 2 eggs/)
  s.welcome=true
  worker(s).visiting=true
  assert.equal(eggWindow(s).free,1)
  assert.match(hint(),/Room for 1 egg/)
  assert.match(welcomeHTML(w),/No space left for eggs/)
  s.incoming=1
  assert.match(hint(),/Arrivals hold 1 place. No egg space/)
  a.task='dig'
  a.progress=.5
  assert.match(hint(),/Chamber underway, 15s left/)
  a.task='idle'
  s.sugar=0
  assert.match(hint(),/Bring sugar so the queen can lay/)
  s.sugar=1
  assert.match(hint(),/last sugar/)
  s.sugar=3
  s.incoming=0
  // The headline rounds 29.6s up. There is less than a full dig left.
  s.time=110.4
  assert.match(hint(),/Too late/)
  delete s.welcome
  s.rooms=4
  assert.match(hint(),/All chambers open/)
})

test('ordinary nests and later invitations do not advertise the guided batch',()=>{
  const {w,s}=chamber()
  const noEstimate=()=>assert.doesNotMatch(welcomeHTML(w),/Room left for|room for 3 eggs|No space left for eggs/)
  s.firstClutch.batch=1
  noEstimate()
  delete s.firstClutch
  noEstimate()
})
