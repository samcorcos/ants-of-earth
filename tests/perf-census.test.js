import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,step} from '../src/sim.js'
import {frameCost} from '../src/descent.js'

test('upkeep counts resident sisters, excluding visitors and rival frames after reload',()=>{
  let s=createGame()
  for(const size of [-1,1,1])worker(s).career.frame={size}
  worker(s,true).career.frame={size:-1}
  const guest=worker(s)
  guest.visiting=true
  guest.career.frame={size:1}
  worker(s,true).visiting=true
  s=JSON.parse(JSON.stringify(s))
  const before=frameCost(s.ants)
  assert.equal(before,.22)
  step(s)
  assert.equal(s.energy,(1/30)*(4+before))
  assert.equal(s.rival.energy,(1/30)*3)
})

test('simultaneous hunger and emergence on both sides use pre-loss worker order',()=>{
  const s=createGame()
  const lastRed=worker(s,true),last=worker(s)
  const guest=worker(s),foreignGuest=worker(s,true)
  guest.visiting=foreignGuest.visiting=true
  for(const nest of [s,s.rival]){
    nest.hungry=119.99
    nest.sugar=0
    nest.brood[0].progress=.99999
  }
  const next=s.next
  step(s)
  assert.equal(s.energy,2/30)
  assert.equal(s.rival.energy,3*(1/30))
  assert.equal(s.stats.lost,1)
  assert.equal(s.rival.stats.lost,1)
  assert.ok(!s.ants.includes(last)&&!s.ants.includes(lastRed))
  assert.ok(s.ants.includes(guest)&&s.ants.includes(foreignGuest))
  assert.deepEqual(s.ants.slice(-2).map(a=>[a.id,a.rival]),[[next,false],[next+1,true]])
})
