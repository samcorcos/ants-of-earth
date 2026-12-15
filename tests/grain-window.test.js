import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,command,worker,step} from '../src/sim.js'
import {heat} from '../src/terrain.js'
import {campaign,site} from '../src/campaign.js'
import {createLineage,inherit,lineageOrder,traits,founders} from '../src/lineage.js'
import {grainReady,grainClock,grainCrew,grainOutlook,grainReceipt} from '../src/grain-window.js'
import {holdAtGate} from '../src/harvester.js'
import {relocate,settle} from '../src/migration.js'
import {queenHTML,queenOrder} from '../src/queens.js'

function clock(s,t){
  s.tick=t*30
  s.time=t
  s.heat=heat(t)
}
function colony(choice,time){
  const s=createGame(42)
  s.lineage=inherit(createLineage('seed'),'garden',choice,42)
  s.habitat='garden'
  s.foods[0].seen=true
  clock(s,time)
  return s
}
const locals=s=>s.ants.filter(a=>!a.rival)
function firstTrip(s){
  const before=s.stats.delivered
  const end=s.tick+45*30
  while(s.stats.delivered===before&&s.tick<end){
    step(s)
    traits(s,1/30)
  }
  assert.equal(s.stats.delivered,before+1)
  return s.lineage.economy.grain
}
test('dry and wet daughters trade the same amount of gathering time across a day',()=>{
  const totals=[]
  for(const choice of ['sun','shade','mixed']){
    const s=colony(choice,0)
    const a=s.ants[0]
    let n=0
    for(let i=0;i<960;i++){
      clock(s,i)
      const ready=grainReady(s,a)
      n+=Number(ready)
      assert.equal(ready,grainReady(s,a,960))
      assert.equal(grainClock(s,a).includes('left'),ready)
    }
    totals.push(n)
  }
  assert.equal(new Set(totals).size,1)
  assert.ok(totals[0]>500&&totals[0]<700)
})
test('the same peach pays a seed to the dry line by morning and the wet line by evening',()=>{
  for(const t of [290,640])for(const choice of ['sun','shade']){
    const s=colony(choice,t)
    const paid=(t===290)===(choice==='sun')
    command(s,{type:'food',id:0})
    const count=firstTrip(s)
    assert.equal(count,Number(paid))
    assert.match(s.events.findLast(e=>e.kind==='delivery').text,paid?/\+1 seed/:/Gather seeds in/)
    assert.equal(s.sugar,6)
  }
})
test('a trained Carrier spends sugar for extra grain only in time and when both seeds fit',()=>{
  for(const [family,initial,grain,sugar,note] of [
    ['sun',0,2,8,/\+2 seeds · spent 1 sugar/],
    ['sun',7,1,9,/\+1 seed/],
    ['sun',8,0,9,/Granary full/],
    ['shade',0,0,9,/Gather seeds in/]
  ]){
    const s=colony(family,290)
    s.pathId='runners'
    s.pathEarned=true
    s.sugar=7
    s.lineage.economy.reserve=initial
    command(s,{type:'role',id:s.player,role:'carrier'})
    command(s,{type:'food',id:0})
    assert.equal(firstTrip(s),grain)
    assert.equal(s.sugar,sugar)
    assert.equal(s.lineage.economy.reserve,initial+grain)
    assert.match(s.events.findLast(e=>e.kind==='delivery').text,note)
  }
})
test('a seed receipt never overwrites a newer alert or claims a coincident delivery',()=>{
  const s=colony('sun',290),a=s.ants[0]
  const event=kind=>({kind,time:s.time,text:kind})
  s.events=[event('delivery'),event('delivery')]
  const before=s.message
  grainReceipt(s,a,1)
  assert.equal(s.events.at(-1).text,'delivery')
  s.events=[event('delivery'),event('alarm')]
  grainReceipt(s,a,1)
  assert.equal(s.events.at(-1).text,'alarm')
  assert.equal(s.message,before)
})
test('an in-flight load must reach the store before closing, including after a reload',()=>{
  const s=colony('sun',0)
  const a=s.ants[0]
  let end=0
  while(grainReady(s,a,end))end++
  clock(s,end-10)
  command(s,{type:'food',id:0})
  for(let i=0;i<9*30&&!a.load;i++){step(s);traits(s,1/30)}
  assert.ok(a.load&&grainReady(s,a))
  const restored=JSON.parse(JSON.stringify(s))
  for(const game of [s,restored]){
    assert.equal(firstTrip(game),0)
    assert.equal(game.sugar,6)
  }
})
function mixed(t){
  const source={id:'house',owner:'us',name:'Pantry Lane',sim:colony('sun',t)}
  const n={id:'garden',owner:'us',name:'Rose Garden',sim:colony('shade',t)}
  const candidate=worker(source.sim)
  worker(source.sim)
  const trip=relocate(source,n,1,candidate.id)
  trip.duration=40
  settle(source,n,JSON.parse(JSON.stringify(trip)))
  const s=n.sim
  for(const a of locals(s))command(s,{type:'role',id:a.id,role:'carrier'})
  command(s,{type:'assign',id:0})
  lineageOrder(s,'grain-pace')
  return s
}
test('a mixed crew’s 120s forecast matches the moments they could actually deposit',()=>{
  const s=mixed(0)
  for(const t of [0,191.2,270,303,320,398,535,614,720,958,1223]){
    clock(s,t)
    const open=locals(s).map(a=>{
      let seconds=0
      for(let i=1;i<=120;i++)seconds+=Number(grainReady(s,a,i))
      return seconds
    })
    const lo=Math.min(...open),hi=Math.max(...open)
    assert.equal(grainOutlook(s),(lo===hi?lo:lo+'–'+hi)+'s to gather per worker')
  }
})
test('at the same entrance a paced colony gives a named migrant the first morning trip, then a local sister in the evening',()=>{
  for(const t of [290,640]){
    const s=mixed(t)
    const [local,guest]=locals(s)
    assert.equal(guest.origin,'Pantry Lane')
    assert.match(grainCrew(s),/^1\/2/)
    step(s)
    traits(s,1/30)
    const pioneer=t===290?guest:local
    assert.equal(pioneer.task,'forage')
    if(pioneer===guest)assert.match(local.reason,/Yielding to Worker 2/)
    assert.equal(firstTrip(s),1)
    assert.equal(pioneer.career.delivered,1)
  }
})
test('a better grain forecast never commandeers a manual or occupied sister, nor delays emergency food',()=>{
  for(const change of [{auto:false},{task:'dig'},{role:'nurse'},{haul:{source:0}},{x:2100},{visiting:true}]){
    const s=mixed(290)
    const [a,b]=locals(s)
    Object.assign(b,change)
    assert.equal(holdAtGate(s,a,s.foods[0],0),false)
  }
  const s=mixed(290)
  const [a,b]=locals(s)
  s.sugar=2
  assert.equal(holdAtGate(s,a,s.foods[0],0),false)
  s.sugar=4
  command(s,{type:'switch',id:a.id})
  command(s,{type:'food',id:0})
  step(s)
  assert.equal(a.task,'forage')
  assert.equal(b.task,'idle')
  assert.equal(firstTrip(s),0)
})
test('selection changes the schedule only for later eggs and a colony can keep both shifts',()=>{
  const s=createGame(42),w=campaign(s,'seed')
  for(let i=0;i<5;i++)worker(s)
  s.stats.fed=10
  s.sugar=20
  s.protein=6
  assert.match(founders(s,'garden')[0].detail,/45s after heat/)
  assert.match(founders(s,'garden')[1].detail,/45s before heat/)
  assert.match(queenHTML(w,site(w)),/Seed gathering stops/)
  clock(s,310)
  const before=grainClock(s,s.ants[0])
  queenOrder(w,'0')
  assert.equal(grainClock(s,s.ants[0]),before)
  const oldEgg=worker(s,false,s.brood[0])
  assert.equal(grainClock(s,oldEgg),before)
  const newEgg=worker(s)
  assert.ok(grainReady(s,newEgg))
  lineageOrder(s,'canopy')
  lineageOrder(s,'era')
  assert.ok(grainReady(s,newEgg))
  assert.equal(grainClock(s,oldEgg),before)
})
