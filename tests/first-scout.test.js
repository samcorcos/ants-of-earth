import {test} from 'node:test'
import assert from 'node:assert/strict'
import {load,dump} from '../src/save.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {scoutGoal,openingOrder} from '../src/opening.js'
import {race,start,tickWorld} from './first-scout-run.js'

function pick(s,act=scoutGoal(s,s.ants[0])?.[2]){
  assert.match(act,/^opening:/)
  return openingOrder(s,act.slice(8),command)
}
function wait(s,w,yes){
  while(!yes()){
    assert.ok(s.time<185)
    tickWorld(s,w)
  }
}

test('leaving the moth for an earlier scout trades later meals for real finds',()=>{
  const raw=start()
  const plain=race(raw,'normal'),survey=race(raw,'early'),swap=race(raw,'switch')
  assert.equal(plain.third,swap.third)
  assert.ok(plain.deliveries>survey.deliveries)
  assert.ok(plain.second<survey.second)
  assert.ok(survey.found.length>plain.found.length)
  assert.equal(swap.patch,17)
  assert.ok(swap.sugar>plain.sugar)
  assert.ok(swap.fed<plain.fed)
  for(const r of [plain,survey,swap])assert.ok(r.handoff>=1)
})

test('a stale scouting offer cannot divert cargo or discover an unseen destination',()=>{
  const raw=start()
  const {s,realm:w}=load(raw),a=s.ants[0]
  site(w).sim=s
  const early=scoutGoal(s,a)[2]
  assert.equal(a.haul.source,1)
  assert.equal(a.load,null)
  const before=JSON.stringify(s)
  assert.match(pick(s,'opening:early-99-1'),/changed/)
  assert.equal(JSON.stringify(s),before)
  wait(s,w,()=>a.load==='protein')
  const path=structuredClone(a.path)
  pick(s,early)
  assert.equal(a.load,'protein')
  assert.deepEqual(a.path,path)
  assert.equal(a.haul,undefined)
  assert.equal(a.role,'scout')
  assert.match(pick(s,'opening:bring-0-17'),/out of reach/)
  assert.equal(s.foods[17].seen,false)
  wait(s,w,()=>scoutGoal(s,a)?.[2]?.startsWith('opening:bring-'))
  assert.equal(s.protein,1)
  assert.ok(s.foods[17].seen)
  const bring=scoutGoal(s,a)[2]
  delete site(w).sim
  const resumed=load(dump({s,realm:w})).s
  pick(resumed,bring)
  assert.equal(resumed.ants[0].haul.source,17)
  assert.equal(resumed.opening.active,false)
  assert.equal(resumed.firstTrip.source,0)
  assert.equal(resumed.firstTrip.repeat,true)
  assert.equal(resumed.ants[0].role,'general')
  site(w).sim=s
  wait(s,w,()=>scoutGoal(s,a)?.[2]!==bring)
  assert.match(pick(s,bring),/out of reach/)
  assert.equal(s.opening.active,true)
  assert.equal(a.haul,undefined)
})
