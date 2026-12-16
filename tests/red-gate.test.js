import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker,surface} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {rivalObserve} from '../src/rival.js'
import {queenEscort,moveHint} from '../src/exodus.js'
import {lowBank} from '../src/red-gate.js'
import {dist,point} from '../src/terrain.js'
import {riverWet} from '../src/locality.js'
import {prepareSunrise,deck,sweep} from '../src/sunrise.js'
import {reviewLoss} from '../src/tracememory.js'
import {entrance} from '../src/tunnels.js'

const restore=s=>JSON.parse(JSON.stringify(s))
function run(s,seconds,stop){
  for(let i=0;i<seconds*30;i++){
    step(s)
    tickHabitat(s)
    if(stop?.())break
  }
}

// Stage the last scout visit, then use normal perception, weather,
// growth, walking and digging. The scout can be delayed outside the gate.
function before(returned=true){
  const s=createGame(42),r=s.rival
  prepareHabitat(s,'creek')
  for(let i=0;i<2;i++)worker(s,true)
  const team=s.ants.filter(a=>a.rival)
  for(const b of team)Object.assign(b,{inside:true,auto:false,walked:[entrance]})
  const scout=team[0],f=s.foods[13]
  Object.assign(s,{time:86,tick:86*30})
  Object.assign(scout,point(f),{inside:false})
  rivalObserve(s)
  assert.equal(scout.reports[13].amount,f.amount)
  assert.equal(r.intel.board[13],undefined)
  Object.assign(s,{time:100-1/30,tick:2999})
  if(returned){
    Object.assign(scout,point(r))
    rivalObserve(s)
    scout.inside=true
  }
  Object.assign(r,{brood:[{stage:'pupa',progress:.31}],sugar:8})
  Object.assign(s.ecology,{secured:true,age:99,fraction:29/30})
  return s
}

const flood=s=>run(s,1/30)

test('water reaches Red storage only at high water. The same crew on a dry bank holds',()=>{
  const s=before(),r=s.rival,high=restore(s)
  assert.ok(lowBank(r))
  assert.ok(!riverWet(r))
  assert.ok(!riverWet({x:r.x,y:r.y+80},0))
  high.rival.y-=250
  assert.ok(!lowBank(high.rival))
  flood(high)
  flood(s)
  assert.equal(high.rival.sugar,8)
  assert.equal(high.rival.exodus,undefined)
  assert.equal(r.sugar,4)
  assert.equal(r.exodus.food,13)
  assert.ok(!lowBank(r.exodus.goal))
  assert.ok(dist(r.exodus.goal,s.foods[13])<180)
  assert.equal(s.ecology.loss,0,'the player secured her own bank')
  assert.deepEqual(s.events,high.events,'no unfounded report from a distant nest')
})

test('a flood alone cannot displace the queen without a fresh, viable report and escorts',()=>{
  const delayed=before(false)
  flood(delayed)
  assert.equal(delayed.rival.exodus,undefined)
  for(const [why,change] of [
    ['full stores',(_s,r)=>r.sugar=14],
    ['two young',(_s,r)=>r.brood.push({stage:'pupa',progress:0})],
    ['no nurse',s=>s.ants.filter(a=>a.rival).slice(1).forEach(a=>a.inside=false)],
    ['small patch',(_s,_r,p)=>p.amount=3],
    ['stale scout',(_s,_r,p)=>p.at=1],
    ['guarded fruit',(_s,_r,p)=>p.guarded=146],
    ['fresh defeat',(_s,_r,p)=>p.avoid=146],
    ['wet fruit',(s)=>Object.assign(s.foods[13],point(s.foods[6]))],
    ['dry fruit across floodwater',(s)=>Object.assign(s.foods[13],point(s.foods[12]))]
  ]){
    const s=before(),r=s.rival
    change(s,r,r.intel.board[13])
    flood(s)
    assert.equal(r.exodus,undefined,why)
  }
})

test('a guide discovers stripped fruit in person. Recovery takes a cycle and a new site',()=>{
  const s=before(),r=s.rival,f=s.foods[13]
  f.amount=0
  flood(s)
  const guide=s.ants.find(a=>a.id===r.exodus.guide)
  assert.equal(r.exodus.food,13,'the scout brought home a real but outdated count')
  run(s,24,()=>r.deferred)
  assert.equal(r.deferred.food,13)
  assert.ok(dist(guide,f)<180)
  assert.equal(guide.reports[13].amount,0)
  assert.ok(r.intel.board[13].amount>0,'the old gate has not heard from her yet')
  assert.ok(s.ants.every(a=>!a.emigrating))
  assert.ok(!s.events.some(e=>/Red/.test(e.text)))
  // Replay the next two floods with the same stores and willing guide.
  for(const t of [250,400]){
    const bank=before(),b=bank.rival
    Object.assign(bank,{time:t-1/30,tick:t*30-1})
    bank.ecology.age=t-1
    b.deferred=restore(r.deferred)
    b.intel.board[13].at=t-4
    b.intel.board[17]={amount:14,at:t-9}
    flood(bank)
    assert.equal(b.exodus?.food,t===250?undefined:17)
  }
})

test('the visible escort carries a pupa, survives saving and settles beyond the next high water',()=>{
  const s=before(),r=s.rival
  Object.assign(s.ants[0],{x:r.x-190,y:r.y})
  flood(s)
  assert.ok(s.events.some(e=>/Water reached the Red nest/.test(e.text)))
  assert.equal(moveHint(s),undefined)
  run(s,6,()=>queenEscort(s))
  assert.match(moveHint(s)[0],/Flood · Red queen/)
  assert.equal(r.exodus.ids.length,2)
  assert.ok(s.ants.some(a=>a.emigrating==='brood'))
  const restored=restore(s),old=point(r),brood=restore(r.brood)
  for(const board of [s,restored]){
    run(board,90,()=>!board.rival.exodus)
    const c=board.rival
    assert.deepEqual(c.moved.old,old)
    assert.equal(c.moved.food,13)
    assert.deepEqual(c.brood,brood)
    assert.ok(!lowBank(c))
    assert.ok(board.ants.every(a=>!a.emigrating))
    assert.equal(c.seen,false)
    assert.equal(queenEscort(board),undefined)
    assert.ok(!board.events.some(e=>/Red moved to the fruit/.test(e.text)))
  }
  assert.deepEqual(restore(s),restore(restored))
})

test('seeing the queen finish digging does not mark her gate from outside discovery range',()=>{
  const s=before(),r=s.rival
  flood(s)
  const p=r.exodus.goal
  Object.assign(s.ants[0],{x:p.x-245,y:p.y-110})
  run(s,90,()=>!r.exodus)
  assert.ok(r.moved)
  assert.equal(r.seen,false)
  assert.ok(s.events.some(e=>/queen went underground/.test(e.text)))
})

test('only a witness sees Red lose a load. Her own nest learns when she reaches home',()=>{
  for(const present of [false,true]){
    const s=before(),r=s.rival,a=s.ants[1]
    prepareSunrise(s)
    r.sugar=14
    if(present)Object.assign(s.ants[0],{x:2550,y:1110})
    Object.assign(a,{x:2800,y:922,inside:false,source:6,load:'sugar'})
    surface(s,a,r,'home','Returning to the gate')
    a.job='deposit'
    flood(s)
    assert.equal(a.load,null)
    assert.equal(a.job,'enter')
    assert.equal(a.reports[6].avoid,s.time+35)
    assert.equal(r.intel.board[6].avoid,undefined)
    assert.equal(s.foods[6].seen,false)
    assert.equal(s.ecology.loss,0)
    assert.equal(s.ecology.lastSweep,undefined)
    assert.equal(s.events.some(e=>/Red dropped/.test(e.text)),present)
    run(s,8,()=>r.intel.board[6].avoid)
    assert.ok(dist(a,r)<80)
    assert.equal(r.intel.board[6].avoid,135)
    assert.equal(r.stats.delivered,0)
  }
})

test('Red can cross on the same ledge. A visiting raider is outside the local economy',()=>{
  const s=before(),a=s.ants[1]
  prepareSunrise(s)
  for(const state of [{x:deck[0].x,y:1258},{x:2800,y:922,visiting:true}]){
    Object.assign(a,state,{inside:false,source:6,load:'sugar'})
    sweep(s,a,()=>assert.fail('No exposed resident'))
    assert.equal(a.load,'sugar')
    assert.equal(a.reports[6].avoid,undefined)
  }
})

test('a saved loss can release Focus only for the current patch at the active nest during an alarm',()=>{
  const s=before(),n={id:'creek',owner:'us',sim:s}
  const f=s.foods[13],r={fate:'Tie with Red · load lost',habitat:n.id,seed:s.seed,
    name:f.name,source:point(f),cargo:f.kind}
  f.seen=true
  s.focus=f.id
  const ordinary=reviewLoss(n,r,n.id)
  assert.equal(ordinary.balance,undefined)
  f.alarm=s.time+60
  const active=reviewLoss(n,r,n.id)
  assert.equal(active.balance,true)
  assert.match(active.note,/Focus.*alarm/)
  assert.deepEqual(reviewLoss(n,r,'home'),ordinary)
  assert.deepEqual(reviewLoss(n,{...r,seed:r.seed+1},n.id),{note:ordinary.note})
  assert.equal(s.focus,f.id,'review must never issue an order')
  s.focus=6
  assert.deepEqual(reviewLoss(n,r,n.id),ordinary)
  s.focus=f.id
  s.time=f.alarm
  assert.deepEqual(reviewLoss(n,r,n.id),ordinary)
})
