import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {initHistory} from '../src/history.js'
import {tick,pack,restore} from './relay-yard.js'
import {spareTrip,spareGoal,shortenGoal,reviewFruit} from '../src/next-fruit.js'

function before(){
  const s=createGame(42,'oak'),w=campaign(s)
  initHistory(s)
  for(let i=0;i<30*286;i++){
    const peach=s.foods[0]
    if(i===60)command(s,{type:'move',x:peach.x,y:peach.y,scentId:peach.id,repeat:true})
    tick(w)
  }
  return pack(w)
}
const same=before()
const crew=s=>s.ants.filter(a=>!a.rival)
function run(w,t){
  const s=site(w).sim
  while(s.tick<30*t)tick(w)
  return s
}

test('full founding nest proves one new trail, then leaves a sugar or space decision',()=>{
  const w=restore(same),s=run(w,300),a=s.ants[0],plum=s.foods[3]
  assert.equal(s.focus,-1)
  assert.equal(s.stats.delivered,20)
  assert.ok(crew(s).every(b=>b.task==='scout'&&b.role==='general'))
  assert.equal(spareGoal(s,a)[2],'dig')
  run(w,327)
  assert.ok(plum.seen&&!plum.taught)
  assert.equal(spareGoal(s,a)[0],'Worker 02 carries Plum')
  const next=restore(pack(w)),p=run(next,350)
  run(w,350)
  assert.equal(s.stats.delivered,21)
  assert.ok(plum.taught)
  assert.deepEqual(spareGoal(p,p.ants[0]),spareGoal(s,a))
  assert.equal(spareGoal(s,a)[2],'splitFruit:3:3:0')
  command(p,{type:'dig',queue:true})
  run(next,370)
  assert.equal(p.rooms,1)
  command(s,{type:'repeat',id:plum.id})
  run(w,440)
  assert.equal(a.haul?.loads,1)
  run(w,470)
  assert.ok(a.haul?.loads>=2)
  assert.equal(s.rooms,0)
  assert.equal(s.focus,-1)
})

test('a fixed target or dedicated carriers can still leave food in the ground',()=>{
  for(const policy of ['fixed','carriers']){
    const w=restore(same),s=site(w).sim
    if(policy==='fixed')s.reserve=12
    else for(const a of crew(s))command(s,{type:'role',role:'carrier',id:a.id})
    run(w,310)
    assert.ok(crew(s).every(a=>a.task!=='scout'))
    assert.ok(!s.foods[3].seen)
    assert.ok(!spareGoal(s,s.ants[0]))
  }
})

test('no fresh fruit by rumor, no second tester or interruption of another job',()=>{
  const w=restore(same),s=run(w,300),[a,b]=crew(s),fruit=s.foods[3]
  const clues=new Map(),routes=new Map()
  const next=()=>spareTrip(s,a,crew(s),routes,clues)
  b.task='idle'
  a.task='idle'
  fruit.seen=true
  assert.equal(next(),'scout')
  clues.set(fruit.id,{amount:0})
  assert.equal(next(),'scout')
  clues.set(fruit.id,{amount:1})
  assert.equal(next(),fruit)
  routes.set(fruit.id,1)
  assert.equal(next(),undefined)
  routes.clear()
  b.load='sugar'
  assert.equal(next(),undefined)
  b.load=null
  fruit.alarm=s.time+3
  assert.equal(next(),'scout')
  fruit.alarm=0
  for(const field of ['haul','errand','visiting']){
    a[field]=true
    assert.equal(next(),undefined)
    delete a[field]
  }
  a.auto=false
  assert.equal(next(),undefined)
  a.auto=true
  s.focus=1
  assert.equal(next(),undefined)
})

test('the two sisters divide labor and only a later trip uses a shortcut',()=>{
  const w=restore(same),s=run(w,349),[a,b]=crew(s)
  const key=spareGoal(s,a)[2]
  command(s,{type:'splitFruit',key})
  assert.equal(a.job,'dig')
  assert.equal(b.haul.source,3)
  assert.equal(s.player,a.id)
  run(w,370)
  const q=shortenGoal(s,a)
  assert.match(q[1],/56s.*34s/)
  const copy=restore(pack(w)),original=structuredClone(b.path)
  assert.equal(reviewFruit(s,a,'cutFruit:0:3:0'),undefined)
  assert.equal(reviewFruit(s,a,q[2]).current.seconds,56)
  assert.equal(shortenGoal(s,a),undefined)
  command(s,{type:'trail',id:3,points:[]})
  assert.deepEqual(b.path,original)
  run(w,446)
  const other=run(copy,446)
  assert.equal(b.haul.loads,2)
  assert.equal(crew(other)[1].haul.loads,1)
  assert.equal(s.focus,-1)
  assert.equal(s.rooms,1)
  assert.equal(s.foods[3].planned.points.length,0)
})

test('a stale handoff cannot dismiss a worker, charge for a room or lose a trip',()=>{
  const base=restore(same)
  run(base,349)
  const raw=pack(base)
  for(const change of ['worker','fruit','role','alarm','order','last']){
    const s=site(restore(raw)).sim,[a,b]=crew(s),f=s.foods[3]
    const key=spareGoal(s,a)[2]
    if(change==='worker')s.player=b.id
    if(change==='fruit')f.amount=0
    if(change==='role')b.role='nurse'
    if(change==='alarm')f.alarm=s.time+10
    if(change==='order')command(s,{type:'move',x:1000,y:1200})
    if(change==='last')f.amount=1
    const before=structuredClone([a,b,s.sugar,s.rooms])
    command(s,{type:'splitFruit',key})
    assert.deepEqual([a,b,s.sugar,s.rooms],before,change)
  }
})
