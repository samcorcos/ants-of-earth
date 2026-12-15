import {test} from 'node:test'
import assert from 'node:assert/strict'
import {flight} from './daughter-run.js'
import {start,play} from './border-run.js'
import {command,worker} from '../src/sim.js'
import {site,visit,launch,order} from '../src/campaign.js'
import {inboundSugar} from '../src/border.js'
import {daughterCard} from '../src/daughter.js'
import {habitatView} from '../src/mechanics/view.js'

const runway=flight()
function arrive(){
  const w=structuredClone(runway),m=site(w).sim
  assert.match(launch(w,'house',2,true),/flight/)
  assert.equal(m.sugar,0)
  assert.match(inboundSugar(m),/Worker 02 and 2 more/)
  play(w,27)
  assert.ok(visit(w,'house'))
  return w
}
function select(w,key){
  const s=site(w).sim
  return habitatView(s).fieldOrder(s,'jam').run(w,s,key,id=>{
    const f=s.foods[id]
    command(s,{type:'move',x:f.x,y:f.y})
    for(let t=0;t<240&&!f.seen;t++)play(w,1/30)
    command(s,{type:'food',id})
  },type=>command(s,{type}),order)
}
function firstJam(w){
  const s=site(w).sim
  play(w,16)
  assert.match(daughterCard(w,s),/Follow sweet scent/)
  select(w,'give')
  assert.equal(w.trips.length,0)
  select(w,'lead')
  for(let t=0;t<25&&!s.ecology.harvest;t++)play(w,1)
  assert.match(daughterCard(w,s),/Send 6/)
  assert.equal(s.sugar,8)
  assert.equal(s.ants[0].auto,false)
}

test('a sixth worker during flight or without stores does not report a ready queen',()=>{
  const w=arrive(),m=site(w,'home').sim
  assert.ok(m.sugar>0)
  assert.equal(w.unlocked,true)
  assert.ok(!w.log.some(e=>e.text.includes('queen can fly')))
  const poor=start(),home=site(poor).sim
  for(let i=0;i<5;i++)worker(home)
  home.sugar=1
  play(poor,1)
  assert.ok(poor.unlocked)
  assert.match(poor.log.at(-1).text,/check flight requirements/)
})

test('Auto alone misses this kitchen. A worker can lead and keep the first stores',()=>{
  const w=arrive(),s=site(w).sim
  const baseline=structuredClone(w)
  play(baseline,118)
  assert.equal(site(baseline).sim.ecology.harvest,0)
  assert.equal(site(baseline).sim.ecology.success,false)
  firstJam(w)
  select(w,'keep')
  assert.equal(s.sugar,8)
  assert.equal(w.trips.length,0)
  select(w,'north')
  assert.ok(s.ants[0].auto)
  play(w,85)
  assert.ok(s.ecology.success)
})

test('six supplies arrive once via normal freight, survive reload and leave two in the kitchen',()=>{
  const w=arrive(),s=site(w).sim
  firstJam(w)
  const before=site(w,'home').sim.sugar
  select(w,'give')
  assert.equal(site(w,'home').sim.sugar,before)
  assert.equal(s.sugar,2)
  assert.equal(s.ants[0].auto,false)
  assert.equal(w.trips.length,1)
  assert.equal(w.trips[0].duration,25)
  assert.deepEqual(w.trips[0].route,['house','home'])
  const saved=JSON.parse(JSON.stringify(w))
  for(const world of [w,saved]){
    const h=site(world).sim
    select(world,'give')
    assert.equal(world.trips.length,1)
    select(world,'north')
    assert.equal(h.ants[0].auto,true)
    assert.equal(daughterCard(world,h),'')
    play(world,24)
    assert.ok(!world.deliveries)
    play(world,2)
    assert.equal(world.deliveries,1)
    assert.ok(world.log.some(e=>e.text.includes('Oak Hollow received six sugar')))
    play(world,60)
    assert.equal(h.ecology.success,true)
  }
  assert.deepEqual(saved.log,w.log)
})

test('dismissal and conflicting shipments do not move a worker or spend another load',()=>{
  const w=arrive(),s=site(w).sim
  firstJam(w)
  order(w,'supply','home')
  assert.doesNotMatch(daughterCard(w,s),/Send 6/)
  select(w,'give')
  select(w,'dismiss')
  assert.equal(daughterCard(w,s),'')
  select(w,'north')
  assert.equal(s.ants[0].auto,false)
  assert.equal(s.sugar,2)
  assert.equal(w.trips.length,1)
})

test('paying for the convoy can turn a safe direct route into a failed breakfast',()=>{
  const w=arrive()
  firstJam(w)
  for(const choice of ['keep','give']){
    const world=structuredClone(w),s=site(world).sim
    select(world,choice)
    select(world,'dismiss')
    command(s,{type:'auto'})
    play(world,85)
    assert.equal(s.ecology.success,choice==='keep')
    assert.equal(s.ecology.swept,choice==='give')
  }
})
