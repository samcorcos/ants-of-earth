import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker} from '../src/sim.js'
import {ageWorkers,ageInfo,cohortHTML,cohortOrder,succeedWorker} from '../src/cohorts.js'

const sisters=s=>s.ants.filter(a=>!a.rival)
const advance=(s,n)=>{for(let i=0;i<n*30;i++)step(s)}
const fail=()=>assert.fail('Premature loss or warning')
const tick=s=>{s.time++;ageWorkers(s,fail,fail)}

test('even uninterrupted field duty preserves the first 30 minutes',()=>{
  for(const seed of [0,42,111,123456789]){
    const s=createGame(seed)
    const a=s.ants[0]
    a.task='forage'
    for(let i=0;i<1800;i++)tick(s)
    assert.equal(ageInfo(s,a).field,1800)
    assert.equal(ageInfo(s,a).elder,false)
  }
})

test('actual work, not job titles, drives exposure and visible lifespan estimates',()=>{
  const s=createGame(),a=s.ants[0],b=worker(s)
  Object.assign(a,{inside:true,role:'carrier',task:'feed'})
  Object.assign(b,{role:'nurse',task:'forage'})
  a.career.life=b.career.life=4800
  for(let i=0;i<600;i++)tick(s)
  assert.equal(ageInfo(s,b).left,ageInfo(s,a).left-360)
  assert.match(cohortHTML(s,b),/10 min on field duty/)
  assert.match(cohortHTML(s,a),/0 min on field duty/)
  const restored=JSON.parse(JSON.stringify(s))
  tick(restored)
  tick(s)
  assert.deepEqual(restored.ants,s.ants)
})

test('legacy careers receive staggered lifespans, visiting raiders keep their own clocks',()=>{
  const s=createGame(),a=s.ants[0],b=worker(s)
  const visitor=worker(s,true)
  visitor.visiting=true
  visitor.career.life=1
  s.time=65000
  tick(s)
  assert.ok(ageInfo(s,a).left>=1440)
  assert.notEqual(ageInfo(s,a).left,ageInfo(s,b).left)
  assert.ok(s.ants.includes(visitor))
  assert.ok(!visitor.career.warned)
})

test('warning comes once, with a range that bounds both a hard trip and protected duty',()=>{
  for(const task of ['idle','forage']){
    const s=createGame(),a=s.ants[0]
    a.task=task
    a.career.life=721
    let warnings=0,lost
    const lose=(_,b,c,cause)=>{lost={b,c,cause}}
    for(let i=0;i<722&&!lost;i++){
      s.time++
      ageWorkers(s,lose,(_,msg,kind)=>{
        warnings++
        assert.match(msg,/Worker 01 aging · 7–12 min/)
        assert.equal(kind,'alarm')
      })
    }
    assert.equal(lost.c,s)
    assert.equal(lost.b,a)
    assert.equal(lost.cause,'old age')
    assert.equal(warnings,1)
    assert.equal(s.time,task==='idle'?721:451)
  }
})

test('vacancies never take the only independent worker away from essential food or brood jobs',()=>{
  const s=createGame()
  s.vacancies=['guard']
  const b=worker(s)
  succeedWorker(s,b)
  assert.equal(b.role,'general')
  const guard=worker(s)
  succeedWorker(s,guard)
  assert.equal(guard.role,'guard')
  s.vacancies=['guard']
  const next=worker(s)
  succeedWorker(s,next)
  assert.equal(next.role,'general')
  assert.deepEqual(s.vacancies,[])
  s.vacancies=['nurse']
  cohortOrder(s,'general')
  const recruit=worker(s)
  succeedWorker(s,recruit)
  assert.equal(recruit.role,'general')
  assert.deepEqual(s.vacancies,[])
  cohortOrder(s,'replace')
  assert.equal(s.succession,'replace')
})

test('turnover frees a real slot, preserving auto until a protein-fed successor emerges',()=>{
  const s=createGame(),a=s.ants[0]
  a.auto=true
  a.role='nurse'
  a.career.life=1
  worker(s)
  s.capacity=2
  s.lay=100
  s.sugar=50
  s.foods.forEach(f=>f.amount=0)
  s.brood=[]
  s.larvae=s.pupae=0
  advance(s,330)
  assert.equal(s.ageLosses,1)
  assert.equal(s.stats.lost,1)
  assert.equal(sisters(s).length,1)
  assert.equal(sisters(s)[0].auto,true)
  assert.equal(s.larvae,1)
  assert.match(cohortHTML(s),/Open posts · Nurse/)
  s.protein=1
  advance(s,350)
  assert.equal(s.stats.fed,1)
  assert.equal(s.protein,0)
  assert.equal(sisters(s).length,2)
  assert.equal(sisters(s)[1].role,'nurse')
  assert.equal(sisters(s)[1].auto,true)
})

test('rivals face the same turnover without advancing the player’s loss counter',()=>{
  const s=createGame()
  s.ants.find(a=>a.rival).career.life=1
  advance(s,2)
  assert.equal(s.rival.stats.lost,1)
  assert.equal(s.rival.ageLosses,1)
  assert.equal(s.stats.lost,0)
})

test('the final worker can still die of age in a neglected nest',()=>{
  const s=createGame()
  s.ants[0].career.life=1
  advance(s,3)
  assert.equal(s.over,true)
  assert.match(s.message,/old age/)
})

test('succession advice distinguishes a confirmed emergence from a brood gap',()=>{
  const s=createGame(),a=s.ants[0]
  a.career.life=100
  s.brood=[{stage:'pupa',progress:.75}]
  assert.match(cohortHTML(s),/60s · ahead of turnover/)
  s.brood[0].progress=.5
  assert.match(cohortHTML(s),/120s · expect a gap/)
  s.brood=[]
  s.protein=1
  s.capacity=1
  s.larvae=0
  assert.match(cohortHTML(s),/Dig a chamber/)
  s.rooms++
  s.capacity+=3
  assert.match(cohortHTML(s),/Room ready/)
})
