import test from 'node:test'
import assert from 'node:assert/strict'
import {placeStart,placeHTML} from '../src/place.js'
import {lakeNatoma} from '../src/geography.js'
import {shore, lakeFrame, muddy} from '../src/natoma.js'
import {createGame,command,step,worker} from '../src/sim.js'
import {createLineage,traits,lineageOrder} from '../src/lineage.js'
import {shorePlan} from '../src/shore-plan.js'
import {planRoute} from '../src/trail.js'

const {seed,mode}=placeStart('natoma')
test('shoreline, arrival camera and colony share public lake coordinates',()=>{
  assert.deepEqual({seed,mode},{seed:38642723,mode:'natoma'})
  const coords=lakeNatoma.match(/-?[\d.]+ -?[\d.]+/g).slice(420,435)
  assert.equal(shore.length,coords.length)
  for(const [i,[x,y]] of shore.entries()){
    const [u,v]=coords[i].split(' ').map(Number)
    assert.ok(Math.abs(lakeFrame.x+x*lakeFrame.scale-u)<1e-6)
    assert.ok(Math.abs(lakeFrame.y+y*lakeFrame.scale-v)<1e-6)
  }
  const s=createGame(seed,mode)
  assert.ok(!muddy(s.home.x,s.home.y))
  assert.ok(muddy(1380,770))
  assert.ok(!muddy(1650,805))
  assert.match(placeHTML('seed'),/grain only from dry/)
  assert.match(placeHTML('fungus'),/mold/)
})

function forage(id,detour=false){
  const s=createGame(seed,mode),f=s.foods[id]
  s.lineage=createLineage('seed')
  const run=ok=>{
    for(let i=0;i<3600&&!ok();i++){step(s);traits(s,1/30)}
    assert.ok(ok())
  }
  const scout=shorePlan(s)
  assert.ok(scout.scout&&!scout.food)
  const p=id===10?scout.scout:f
  command(s,{type:'move',x:p.x,y:p.y})
  run(()=>f.seen)
  const draft=shorePlan(s)
  const points=detour?draft.bridge.waypoints:[]
  if(id===10){
    const dry={...s,mode:'oak'}
    assert.ok(draft.direct.mud&&!draft.bridge.mud)
    assert.ok(draft.direct.seconds>draft.bridge.seconds)
    assert.ok(planRoute(dry,f).seconds<planRoute(dry,f,points.length?points:draft.bridge.waypoints).seconds)
  }
  command(s,{type:'trail',id,points})
  command(s,{type:'food',id})
  run(()=>s.stats.delivered)
  return {elapsed:s.time,grain:s.lineage.economy.grain,damp:s.lineage.economy.damp}
}
test('the long way around the point beats a sticky shortcut on real trips',()=>{
  const direct=forage(10),dry=forage(10,true)
  assert.ok(direct.elapsed>dry.elapsed+7)
  assert.equal(dry.grain,1)
  assert.equal(direct.grain,1)
})
test('harvesters still deliver wet fruit but only find grain on dry ground',()=>{
  const plum=forage(3),peach=forage(0)
  assert.equal(plum.damp,1)
  assert.equal(plum.grain,0)
  assert.equal(peach.grain,1)
  assert.ok(peach.elapsed<30)
})

test('the same damp bank helps small fungus beds but risks large ones',()=>{
  for(const start of ['natoma','oak']){
    const s=createGame(seed,start)
    s.lineage=createLineage('fungus')
    const e=s.lineage.economy
    e.garden=4
    Object.assign(worker(s),{role:'nurse',inside:true})
    const tick=n=>{for(let i=0;i<n*30;i++)traits(s,1/30)}
    tick(40)
    assert.equal(e.harvest,start==='natoma'?1:0)
    tick(20)
    assert.equal(e.harvest,1)
    assert.match(lineageOrder(s,'bed-start'),/planted/)
    tick(63)
    assert.equal(e.harvest,start==='natoma'?2:3)
  }
})
