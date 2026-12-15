import test from 'node:test'
import assert from 'node:assert/strict'
import {mature} from './mature.js'
import {advance,campaign,order,site,workers} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {muster} from '../src/foray.js'
import {freeSpaces} from '../src/migration.js'

const start=mature().s
function contested(){
  const w=campaign(structuredClone(start))
  Object.assign(site(w,'garden'),{owner:'red',defense:2,stores:5})
  return w
}
function run(w,n){
  for(let i=0;i<n*30;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}
test('a contest sends named sisters away and reserves their chamber spaces on both legs',()=>{
  let w=contested()
  const s=site(w).sim
  const {party}=muster(site(w))
  assert.equal(party.length,3)
  const ids=party.map(a=>a.id)
  const spaces=freeSpaces(s)
  order(w,'raid','garden')
  assert.equal(s.sugar,start.sugar-5)
  assert.equal(workers(s),7)
  assert.ok(!s.ants.some(a=>ids.includes(a.id)))
  assert.equal(freeSpaces(s),spaces)
  run(w,10)
  w=JSON.parse(JSON.stringify(w))
  run(w,13)
  assert.equal(site(w,'garden').owner,'wild')
  assert.equal(site(w).sim.outgoing,3)
  assert.equal(w.trips[0].kind,'return')
  assert.equal(w.trips[0].spoils,2)
  assert.equal(workers(site(w).sim),7)
  const red=site(w,'house')
  Object.assign(red,{owner:'red',defense:2,stores:4})
  assert.match(order(w,'raid','house'),/away/)
  w=JSON.parse(JSON.stringify(w))
  run(w,22)
  const home=site(w).sim
  assert.equal(home.outgoing,0)
  assert.equal(workers(home),10)
  for(const a of party){
    const survivors=home.ants.filter(b=>b.id===a.id)
    assert.equal(survivors.length,1)
    assert.equal(survivors[0].career.born,a.career.born)
    assert.equal(survivors[0].role,a.role)
  }
  assert.equal(w.trips.length,0)
})
test('an unavailable crew cannot spend sugar, and field parties stay on duty',()=>{
  const w=contested(),s=site(w).sim
  const crew=s.ants.filter(b=>!b.rival&&b.id!==s.player)
  for(const a of crew)a.auto=false
  crew[0].auto=true
  s.group={members:[{id:crew[0].id}]}
  crew[1].auto=true;crew[1].load='sugar'
  assert.match(order(w,'raid','garden'),/healthy/)
  assert.equal(w.trips.length,0)
  assert.equal(s.sugar,start.sugar)
})
test('repelled raiders weaken Red, earn no refund and can return after their target changes hands',()=>{
  const w=contested()
  const n=site(w,'garden')
  n.defense=5
  order(w,'raid','garden')
  run(w,23)
  assert.equal(n.defense,2)
  assert.equal(n.owner,'red')
  assert.equal(w.trips[0].spoils,0)
  n.owner='wild'
  run(w,22)
  assert.equal(workers(site(w).sim),10)
  assert.equal(w.trips.length,0)
})
