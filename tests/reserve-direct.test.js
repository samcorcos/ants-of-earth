import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {gunzipSync} from 'node:zlib'
import {campaign,order,site} from '../src/campaign.js'
import {caretakerStep} from '../src/caretaker.js'
import {reserveControls} from '../src/expedition.js'
import {dump,load} from '../src/save.js'
import {command,createGame,worker} from '../src/sim.js'

const turn=gunzipSync(readFileSync(new URL('../src/turns/heat.json.gz',import.meta.url))).toString()
function heat(){
  const {s,realm:w}=load(turn)
  site(w).sim=s
  return w
}
const view=w=>reserveControls(site(w))

test('one low target click matches two paused clicks and preserves trips, Focus and the save',()=>{
  const w=heat(),s=site(w).sim
  assert.ok(s.ants.some(a=>!a.rival&&a.load))
  command(s,{type:'assign',id:12})
  assert.equal(s.focus,12)
  assert.match(view(w),/Fix at 32 sugar · Less buffer.*reserve12:home.*Fix at 12 sugar · ~90s of upkeep/)
  const before=structuredClone(w),cycle=structuredClone(w)
  order(cycle,'reserve','home')
  assert.match(view(cycle),/Fix at 12 sugar · Less buffer/)
  order(cycle,'reserve','home')
  assert.match(order(w,'reserve12','home'),/Focus still takes priority/)
  assert.deepEqual(w,cycle)
  assert.equal(s.reserve,12)
  assert.doesNotMatch(view(w),/reserve12:home/)
  assert.match(view(w),/Fix at 32 sugar · More trips.*Resume Auto \(36\)/)
  order(w,'reserve12','home')
  assert.deepEqual(w,cycle)
  const realm={...w,nodes:w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)}
  assert.equal(load(dump({s,realm})).s.reserve,12)
  order(w,'autoReserve','home')
  assert.deepEqual(w,before)
})

test('the 12 sugar estimate uses current staffing, and a direct order ends delegated stocking',()=>{
  const s=createGame(42)
  for(let i=1;i<6;i++)worker(s)
  const w=campaign(s)
  assert.match(view(w),/Fix at 12 sugar · ~150s of upkeep/)
  s.climate={extra:25}
  assert.match(view(w),/Fix at 12 sugar · ~120s of upkeep/)
  worker(s) // Routine caretaker stocking begins at seven.
  order(w,'delegate','home')
  caretakerStep(w,site(w),()=>{})
  assert.ok(s.care.stocking)
  assert.match(view(w),/Delegated target 32 sugar.*Fix at 12 sugar/)
  assert.doesNotMatch(view(w),/reserve12:home/)
  order(w,'reserve12','home')
  assert.equal(s.care.stocking,false)
  assert.match(view(w),/Fixed target 12 sugar/)
  order(w,'reserve','home')
  assert.equal(s.reserve,32)
  order(w,'reserve','home')
  assert.equal(s.reserve,12)
})

test('a smaller colony can keep twelve pinned after growth, without claiming a larger buffer now',()=>{
  const w=campaign(createGame(42))
  assert.match(view(w),/Auto target 12 sugar.*Fix at 12 sugar · Will not grow with the colony/)
  order(w,'reserve12','home')
  assert.match(view(w),/Resume Auto \(12\) · Grows with the colony/)
})
