import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,step,worker,command} from '../src/sim.js'
import {campaign,site,advance,order} from '../src/campaign.js'
import {seasonStep,seasonHTML} from '../src/seasons-long.js'
import {satelliteOrder} from '../src/satellite.js'
import {markerOrder,waitForTrail} from '../src/markers.js'
import {pledgeOrder} from '../src/pledge.js'

function world(){
  const w=campaign(createGame(64))
  for(const [i,id] of ['home','house','creek','coast'].entries()){
    const n=site(w,id)
    n.owner='us'
    const s=n.sim??=createGame(64+i)
    if(i)campaign(s)
    s.habitat=id
    s.sugar=id==='coast'?12:30
    for(let j=1;j<7;j++)worker(s)
    for(const a of s.ants){a.auto=true;a.wait=50}
    for(const f of s.foods)f.seen=true
  }
  w.won=true
  w.unlocked=true;w.redAt=1e7
  w.climateStart=4500
  const s=site(w).sim
  pledgeOrder(w,'coast',0)
  s.pledge.packed=6
  s.pledge.last={number:1}
  s.sugar-=6
  return w
}
function time(w,t){
  w.time=t;w.tick=t*30
  seasonStep(w,()=>{})
}
function tick(w,seconds){
  for(let i=0;i<seconds*30;i++){step(site(w).sim);advance(w,1/30)}
}
test('only preannounced storms after victory wash out long sugar pledges',()=>{
  const w=world(),n=site(w,'coast')
  w.won=false
  time(w,5940)
  assert.ok(!n.wetTrail)
  w.won=true
  w.unlocked=true;w.redAt=1e7
  time(w,6811)
  assert.ok(!n.wetTrail)
  time(w,6900)
  tick(w,1)
  assert.equal(w.trips[0].duration,75)
  assert.ok(!w.trips[0].washout)
})
test('markers actually walk to the dry forks, hold and return after a reload',()=>{
  let w=world()
  time(w,5940)
  assert.match(seasonHTML(w),/markers:home:2/)
  markerOrder(w,'home',2)
  time(w,6900)
  tick(w,1)
  let run=site(w).sim.pledge.washout
  assert.equal(w.trips.length,0)
  assert.equal(run.workers.length,2)
  assert.equal(site(w).sim.sugar,22)
  tick(w,14)
  assert.ok(run.workers.every(m=>m.until>w.time))
  assert.equal(run.saved,0)
  w=JSON.parse(JSON.stringify(w))
  tick(w,32)
  assert.equal(w.trips[0].duration,75)
  const report=site(w).sim.pledge.lastRain
  assert.ok(report.wait>=18&&report.wait<37)
  assert.equal(report.wait+report.saved,75)
  assert.equal(site(w).sim.ants.filter(a=>a.errand==='marker').length,0)
})
test('leaving a fork cancels the marker and keeps orders intact',()=>{
  const w=world(),s=site(w).sim
  time(w,6000)
  markerOrder(w,'home',2)
  time(w,6900)
  tick(w,14)
  const run=s.pledge.washout
  const m=run.workers[0],a=s.ants.find(x=>x.id===m.id)
  s.player=a.id;a.auto=false
  command(s,{type:'move',x:s.home.x,y:s.home.y})
  tick(w,32)
  assert.equal(a.errand,undefined)
  assert.equal(run.saved,38)
  assert.equal(s.pledge.lastRain.wait,37)
  assert.equal(w.trips[0].duration,75)
})
test('manual aid and one-leg or protein shipments keep their advertised ETAs',()=>{
  const w=world(),s=site(w).sim,n=site(w,'coast')
  time(w,6500)
  markerOrder(w,'home',2)
  time(w,6900)
  order(w,'supply','coast')
  assert.equal(w.trips[0].duration,75)
  assert.ok(!w.trips[0].washout)
  const start=site(w),route=['home','house','creek','coast']
  for(const extra of [{route,cargo:'protein'},{route},{route:['home','coast'],cargo:'sugar'}]){
    assert.equal(waitForTrail(w,start,n,{kind:extra.cargo,packed:6},extra.route),false)
  }
  n.sim.ants=n.sim.ants.slice(0,3)
  assert.equal(waitForTrail(w,start,n,s.pledge,route),false)
  assert.equal(s.sugar,18)
})

test('a held basket leaves the lanes free for aid and can be unpacked once',()=>{
  const w=world(),s=site(w).sim
  time(w,6000)
  markerOrder(w,'home',2)
  time(w,6900)
  tick(w,14)
  assert.ok(s.pledge.washout)
  assert.equal(w.trips.length,0)
  order(w,'supply','coast')
  assert.equal(w.trips[0].duration,75)
  assert.equal(s.ants.filter(a=>a.errand==='marker').length,2)
  const left=s.sugar
  pledgeOrder(w,'stop')
  assert.equal(s.ants.filter(a=>a.errand==='marker').length,0)
  assert.equal(s.sugar,left+6)
  pledgeOrder(w,'stop')
  assert.equal(s.sugar,left+6)
})

test('a pledged marker can finish unloading before taking an open fork, including after reload',()=>{
  let w=world()
  time(w,6000)
  markerOrder(w,'home',2)
  time(w,6900)
  const n=site(w),to=site(w,'coast'),route=['home','house','creek','coast']
  const team=n.sim.ants.filter(a=>!a.rival)
  for(const a of team)a.load='sugar'
  const sugar=n.sim.sugar
  assert.ok(waitForTrail(w,n,to,n.sim.pledge,route,()=>assert.fail(),()=>{}))
  assert.equal(n.sim.pledge.washout.workers.length,0)
  assert.equal(n.sim.sugar,sugar)
  w=JSON.parse(JSON.stringify(w))
  const from=site(w),s=from.sim,p=s.pledge
  const free=s.ants.filter(a=>!a.rival)
  const sent=[]
  const check=()=>waitForTrail(w,from,site(w,'coast'),p,route,(_,a)=>sent.push(a.id),()=>{})
  w.time+=10
  free[0].load=null
  check()
  check()
  assert.deepEqual(sent,[free[0].id])
  assert.equal(s.sugar,sugar-1)
  free[1].load=null
  check()
  assert.deepEqual(sent,[free[0].id,free[1].id])
  assert.equal(s.sugar,sugar-2)
  assert.equal(p.washout.start,w.time-10)
})

test('late requests respect the time left, local reserve and three remaining workers',()=>{
  const w=world()
  time(w,6000)
  time(w,6900)
  const n=site(w),s=n.sim,p=s.pledge
  const sent=[]
  const check=()=>waitForTrail(w,n,site(w,'coast'),p,['home','house','creek','coast'],(_,a)=>sent.push(a.id),()=>{})
  check()
  markerOrder(w,'home',2)
  s.sugar=8
  check()
  assert.deepEqual(sent,[])
  s.sugar=12
  s.ants=s.ants.filter(a=>!a.rival).slice(0,4)
  check()
  check()
  assert.equal(sent.length,1)
  worker(s)
  w.time+=37
  check()
  assert.equal(sent.length,1)
  assert.equal(s.sugar,11)
})

test('renewing a trail cannot take the relay porter on her unloading tick',()=>{
  function first(delay){
    const w=world(),s=site(w).sim,p=s.pledge
    p.packed=0
    delete p.last
    s.foods[p.source].taught=true
    for(const a of s.ants)if(!a.rival)a.auto=[2,3].includes(a.number)
    time(w,5940)
    markerOrder(w,'home',1)
    time(w,6900)
    tick(w,delay/30)
    assert.match(satelliteOrder(s,p.source),/picks fruit/)
    const r=s.satellite,b=s.ants.find(a=>a.id===r.inner)
    for(let i=0;i<45*30&&!b.career.delivered;i++)tick(w,1/30)
    assert.equal(b.career.delivered,1)
    assert.equal(p.packed,2)
    return {w,s,p,r,b}
  }
  // The long-distance pledge checks only once a second. Align a real
  // handoff with that check by changing when the player starts the crew.
  const delay=(30-first(0).w.tick%30)%30
  const {w,s,p,r,b}=first(delay)
  assert.equal(w.tick%30,0)
  assert.deepEqual(p.washout.workers,[])
  assert.equal(b.errand,undefined)
  const before=s.sugar
  command(s,{type:'auto'})
  tick(w,1)
  assert.deepEqual(p.washout.workers.map(m=>m.id),[s.player])
  assert.equal(s.sugar,before-1)
  assert.equal(s.satellite,r)
  tick(w,15)
  assert.ok(p.washout.workers[0].until>w.time)
  assert.ok(b.career.delivered>1)
})
