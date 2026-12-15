import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,advance,launch,order} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {groupOrder} from '../src/groups.js'
import {mature} from '../src/mature.js'

const colony=mature().s
function run(w,seconds){
  for(let i=0;i<seconds*30;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}
function raid(){
  // Isolate the rally and posted guards. Keep spare workers on carrier
  // duty so an autonomous scouting party cannot intercept first.
  const w=campaign(structuredClone(colony))
  const s=site(w).sim
  for(const a of s.ants)if(!a.rival&&a.id!==s.player)command(s,{type:'role',id:a.id,role:'carrier'})
  command(s,{type:'home'})
  Object.assign(site(w,'garden'),{owner:'red',stores:0,defense:2})
  w.trips.push({kind:'theft',field:true,from:'garden',to:'home',start:w.time,duration:45,progress:0})
  run(w,26)
  assert.equal(site(w).sim.ants.filter(a=>a.visiting).length,3)
  return w
}
test('a personal rally stops the same incursion that would steal eight sugar',()=>{
  const w=raid(),idle=structuredClone(w),s=site(w).sim
  groupOrder(s,'size-4')
  assert.match(groupOrder(s,'rally'),/assigned/)
  run(w,20)
  run(idle,20)
  assert.match(idle.log.at(-1).text,/took 8 sugar/)
  assert.match(w.log.at(-1).text,/scattered Red/)
  assert.equal(s.ants.some(a=>a.visiting),false)
  assert.equal(s.incursion,undefined)
  assert.equal(s.rival.issued,site(idle).sim.rival.issued)
})
test('posted guard survives reload and is consumed only on breakthrough',()=>{
  const w=raid()
  order(w,'defend','home')
  const copy=JSON.parse(JSON.stringify(w))
  for(const world of [w,copy]){
    run(world,20)
    assert.match(world.log.at(-1).text,/Guards repelled/)
    assert.equal(site(world).defense,0)
  }
  assert.deepEqual(w.log,copy.log)
})
test('last worker death preserves a founding flight but cannot leapfrog Red',()=>{
  for(const rival of [true,false]){
    const w=campaign(structuredClone(colony))
    launch(w,'garden',0)
    if(rival)w.trips.push({kind:'red',from:'home',to:'garden',start:w.time,duration:20,progress:0})
    site(w).sim.over=true
    advance(w,1/30)
    assert.equal(w.trips.length,0)
    assert.equal(site(w,'garden').owner,rival?'red':'us')
    assert.equal(site(w).sim.over,rival)
    assert.ok(w.time-colony.time>=35)
  }
})
test('a released branch can rejoin without losing its own history',()=>{
  const w=campaign(structuredClone(colony))
  launch(w,'garden',0)
  run(w,36)
  const n=site(w,'garden'),seed=n.sim.seed,sugar=n.sim.sugar
  order(w,'split','garden')
  assert.equal(n.owner,'kin')
  order(w,'reunite','garden')
  assert.equal(n.owner,'kin')
  assert.equal(n.sim.sugar,sugar)
  const noArrival=structuredClone(w)
  noArrival.trips=[]
  run(w,25)
  run(noArrival,25)
  assert.equal(n.owner,'us')
  assert.equal(n.sim.seed,seed)
  assert.equal(n.sim.sugar,site(noArrival,'garden').sim.sugar+6)
})

test('keep the daughter branch, release the parent, return to surviving kin after a collapse',()=>{
  const w=campaign(structuredClone(colony))
  launch(w,'garden',0)
  run(w,36)
  const original=site(w).sim
  w.active='garden'
  order(w,'split','home')
  assert.equal(site(w,'home').owner,'kin')
  const before=original.time
  run(w,2)
  assert.ok(original.time>before)
  site(w).sim.over=true
  advance(w,1/30)
  assert.equal(w.active,'home')
  assert.equal(site(w).owner,'us')
  assert.equal(site(w).sim,original)
  assert.ok(w.ledger.at(-1).ended)
  assert.match(w.log.at(-1).text,/Kin at Oak Hollow/)
})
