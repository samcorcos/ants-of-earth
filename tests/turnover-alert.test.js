import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {site,order} from '../src/campaign.js'
import {lastShift,mealWindow} from '../src/last-shift.js'
import {broodAlert} from '../src/brood-relief.js'

function rose(){
  const {s,realm:w}=JSON.parse(gunzipSync(readFileSync('src/turns/rose.json.gz')))
  const n=site(w)
  n.sim=s
  return {w,n,s}
}

test('Rose gives a lower bound before and after committing protein, with the dig still available',()=>{
  const {w,n}=rose()
  const frozen=structuredClone(w)
  const alert=broodAlert(w,n,true)
  assert.deepEqual(w,frozen)
  assert.match(alert.detail,/271s .*25s travel .*6s feeding .*240s pupation/)
  assert.match(alert.detail,/Field duty may leave a gap/)
  order(w,'feedBrood','garden','home')
  const shift=lastShift(w,n,true)
  assert.match(shift.actions,/digRoom:garden/)
  assert.match(shift.detail,/Protein on the way.*271s/)
  assert.equal(broodAlert(w,n,true),undefined)
})

test('A shorter field life triggers the warning before sheltered life falls to six minutes',()=>{
  const {w,n,s}=rose()
  const crew=s.ants.filter(a=>!a.rival)
  const remaining=seconds=>{
    for(const a of crew)a.career.life=s.time-a.career.born+.6*a.career.fieldSeconds+seconds
  }
  remaining(675)
  assert.match(lastShift(w,n,true).status,/left/)
  assert.match(mealWindow(n,25),/allow time for nursing/)
  remaining(205)
  assert.match(mealWindow(n,25),/Too late/)
  s.brood[0]={stage:'pupa',progress:.8}
  assert.equal(lastShift(w,n,true),undefined)
  assert.equal(mealWindow(n,25),'')
})

test('A sugar pledge cannot substitute for larval protein',()=>{
  const {w,n,s}=rose()
  site(w,'home').sim.pledge={to:n.id,kind:'sugar'}
  assert.match(broodAlert(w,n,true).detail,/Oak Hollow pledges sugar only/)
  site(w,'home').sim.pledge.kind='protein'
  assert.doesNotMatch(broodAlert(w,n,true).detail,/sugar only/)
  s.ants=s.ants.filter(a=>a.rival||a.id===s.player)
  assert.match(broodAlert(w,n,false).status,/1 worker$/)
})
