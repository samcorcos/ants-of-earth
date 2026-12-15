import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {site,order,visit} from '../src/campaign.js'
import {lastShift} from '../src/last-shift.js'
function world(){
  const {s,realm:w}=JSON.parse(gunzipSync(readFileSync('src/turns/rose.json.gz')))
  site(w).sim=s
  return w
}
test('two aging workers with no space need an adult before the brood can emerge',()=>{
  const w=world(),n=site(w),s=n.sim
  assert.match(lastShift(w,n,true).actions,/digRoom:garden/)
  order(w,'feedBrood','garden','home')
  assert.ok(lastShift(w,n,true))
  s.brood[0]={stage:'pupa',progress:.6}
  assert.equal(lastShift(w,n,true),undefined)
})
test('a proposed permanent move must be paid for by its original donor and can only leave once',()=>{
  const w=world(),n=site(w),s=n.sim
  s.capacity+=3;s.rooms++
  const raw=lastShift(w,n,true).actions.match(/lastShift:garden:(\w+):(\d+)/)
  const pick={from:raw[1],id:Number(raw[2])}
  const src=site(w,pick.from),before=src.sim.sugar
  const worker=src.sim.ants.find(a=>a.id===pick.id)
  worker.auto=false
  order(w,'lastShift','garden',pick)
  assert.equal(src.sim.sugar,before)
  worker.auto=true
  order(w,'lastShift','garden',pick)
  order(w,'lastShift','garden',pick)
  assert.equal(w.active,'garden')
  assert.equal(src.sim.sugar,before-1)
  assert.equal(s.incoming,1)
  assert.equal(lastShift(w,n,true),undefined)
  visit(w,'home')
  assert.equal(w.trips.filter(t=>t.kind==='move').length,1)
})
