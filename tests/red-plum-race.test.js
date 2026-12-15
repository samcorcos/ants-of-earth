import assert from 'node:assert/strict'
import test from 'node:test'
import {act,play,start} from './border-run.js'
import {blocked,launch,order,site} from '../src/campaign.js'
import {borderHTML} from '../src/border.js'
import {redCache} from '../src/red-flight.js'
import {redRaceNote} from '../src/red-region.js'
import {command} from '../src/sim.js'

function preparing(seed){
  const w=start(seed),s=site(w).sim
  for(let t=0;t<1300&&!redCache(s);t++){act(w,t);play(w,1)}
  assert.match(redCache(s).text,/Pantry Lane/)
  return w
}

function race(w,delay,pass=false){
  play(w,delay)
  const s=site(w).sim,h=site(w,'house')
  const before=[s.sugar,s.protein],ready=w.time+145
  assert.match(launch(w,h.id,2,pass),/Queen in flight/)
  assert.deepEqual([s.sugar,s.protein],[before[0]-10,before[1]-2])
  assert.equal(site(w).ready,ready)
  play(w,36)
  return h.owner
}

test('only exposed stores warn of a possible shortcut, never the hidden report or chosen route',()=>{
  const w=preparing(90477),s=site(w).sim,n=site(w,'house')
  play(w,39)
  const note=()=>redRaceNote(w,n,35),alert=note()
  assert.match(alert,/If Red.*27s.*risks all/)
  assert.equal(redRaceNote(w,site(w,'garden'),35),'')
  s.rival.flight.shortcut=false
  delete s.border.red
  assert.equal(note(),alert)
  s.rival.seen=false
  assert.equal(note(),'')
})

test('a player launch cannot cancel a prepared rival flight; first departure takes an arrival tie',()=>{
  const w=preparing(90477)
  // Both arrive 66 seconds after preparation starts at this boundary.
  assert.equal(race(structuredClone(w),31),'us')
  assert.equal(race(structuredClone(w),32),'red')
  const shortcut=structuredClone(w)
  assert.equal(race(shortcut,39,true),'us')
  assert.match(borderHTML(shortcut,site(shortcut,'house')),/Both queens took the 26s shortcut/)
  play(w,39)
  const s=site(w).sim,h=site(w,'house')
  const before=[s.rival.sugar,s.rival.protein]
  launch(w,h.id,2)
  const reload=JSON.parse(JSON.stringify(w))
  for(const fork of [w,reload]){
    play(fork,1)
    const r=site(fork).sim.rival
    assert.ok(fork.trips.some(t=>t.kind==='red'&&t.shortcut&&t.duration===26))
    assert.deepEqual([r.sugar,r.protein],[before[0]-10,before[1]-2])
    play(fork,35)
    assert.equal(site(fork,'house').owner,'red')
    assert.match(fork.log.at(-1).text,/Flight failed/)
  }
  assert.deepEqual(w.log,reload.log)
  assert.match(order(w,'raid','house'),/contesting/)
  play(w,24)
  assert.equal(h.owner,'wild')
  assert.match(blocked(w,h),/Next queen/)
  play(w,86)
  assert.equal(race(w,0),'us')
})

test('a worker stealing an actual protein parcel rescues a late regular launch',()=>{
  const w=preparing(15),s=site(w).sim
  assert.equal(race(structuredClone(w),39),'red')
  const free=s.ants.find(a=>!a.rival&&!a.load)
  command(s,{type:'switch',id:free.id})
  command(s,{type:'move',...redCache(s).point})
  play(w,20)
  assert.ok(s.rival.flight.raided)
  assert.equal(free.load,'protein')
  assert.equal(race(w,19),'us')
})
