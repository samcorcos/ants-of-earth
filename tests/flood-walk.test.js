import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {recordTrace,reviewLoss} from '../src/tracememory.js'
import {dump,load} from '../src/save.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {pantryPath} from '../src/tunnels.js'
import {retrace} from '../src/old-trail.js'
import {crossingPreview} from '../src/flood-walk.js'
import {prepareSunrise,sunriseOptions} from '../src/sunrise.js'
import {point} from '../src/terrain.js'

// Isolate one idle pantry worker from other trips. The full earned campaign
// including a second hauler is exercised by tests/flood-walk-run.js.
function started(age,small=false){
  const s=createGame(42)
  prepareHabitat(s,'creek')
  prepareSunrise(s)
  s.time=s.ecology.age=age
  s.tick=age*30
  s.sugar=10
  const a=s.ants[0]
  s.ants=[a]
  Object.assign(a,{inside:true,walked:pantryPath.slice(),ux:pantryPath.at(-1).x,uy:pantryPath.at(-1).y})
  if(small)a.career.frame={size:-1}
  const f=s.foods[12]
  f.seen=true
  const {shelter,direct}=sunriseOptions(s)
  const n={id:'creek',owner:'us',sim:s}
  const r={seed:s.seed,groundSeed:s.groundSeed,habitat:n.id,rise:.6,source:point(f),
    worker:a.number,fate:'Delivered',cargo:f.kind,path:shelter.path.slice().reverse()}
  return {s,n,r,f,a,direct,shelter}
}

test('a forecast needs the same observed fruit and leaves the live worker and plan untouched',()=>{
  const {s,n,r,f,a,direct,shelter}=started(235)
  const saved=JSON.stringify(s),bend=JSON.stringify(r)
  const draft=retrace(n,r)
  assert.equal(draft.water.worker,1)
  assert.match(draft.note,/Direct flood risk/)
  assert.match(crossingPreview(s,f,direct).detail,/flood risk/)
  assert.match(crossingPreview(s,f,shelter).tip,/ledge protects/)
  assert.equal(JSON.stringify(s),saved)
  assert.equal(JSON.stringify(r),bend)
  a.auto=true
  assert.equal(retrace(n,r).water.worker,undefined)
  assert.equal(crossingPreview(s,f,direct),undefined)
  assert.match(crossingPreview(s,f,direct,false).detail,/Peach · carrier · flood risk/)
  assert.match(crossingPreview(s,f,shelter,false).tip,/ledge protects/)
  f.seen=false
  assert.equal(crossingPreview(s,f,direct,false),undefined)
  assert.equal(retrace(n,r).water,undefined)
  assert.equal(crossingPreview(s,f,direct),undefined)
  f.seen=true;f.amount=0
  assert.equal(retrace(n,r).water,undefined)
  f.amount=1
  assert.equal(retrace(n,{...r,groundSeed:39}),undefined)
  assert.equal(retrace(n,{...r,fate:'Load lost'}),undefined)
  s.sunrise=false
  assert.equal(retrace(n,r).water,undefined)
})

test('the rocks along an earlier direct return are not a second trail',()=>{
  const {n,r,direct}=started(235)
  const path=direct.path.slice().reverse().map(p=>({x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10}))
  const {water}=retrace(n,{...r,path})
  assert.equal(water.choice,'Direct again flood risk in ~25s')
})

test('manual projections match a real loaded crossing at low, rising and falling water, including hot pavement and a small carrier',()=>{
  for(const age of [200,235,270,280,320,365]){
    for(const small of [true,false])for(const straight of [true,false]){
      const {s,n,r,f,a}=started(age,small)
      const {points,water}=retrace(n,r)
      const forecast=straight?water.cut:water.old
      command(s,{type:'trail',id:f.id,points:straight?[]:points})
      command(s,{type:'food',id:f.id})
      let loaded=false
      for(let i=0;i<115*30;i++){
        step(s);tickHabitat(s)
        if(a.load)loaded=true
        else if(loaded)break
      }
      assert.ok(loaded)
      assert.equal(a.career.delivered,forecast.risk?0:1)
      const expected=forecast.risk?.in??forecast.seconds
      assert.ok(Math.abs((s.time-age)-expected)<1.1,[age,small,straight,expected,s.time-age].join(' '))
      if(!straight)assert.ok(forecast.ledge&&!forecast.risk)
    }
  }
})

test('a save on the flood tick keeps the drop point, the cause and a review of the current trail only',()=>{
  const {s,a,f}=started(235)
  const w=campaign(createGame(24))
  w.active='creek'
  const creek=site(w)
  Object.assign(creek,{owner:'us',sim:s})
  command(s,{type:'trail',id:f.id,points:[]})
  command(s,{type:'food',id:f.id})
  function tick(world){
    const n=site(world),sim=n.sim
    step(sim)
    world.time=sim.time
    world.tick=sim.tick
    recordTrace(world,n)
    tickHabitat(sim)
  }
  for(let i=0;i<40*30&&!s.traceRuns?.[a.id]?.fate;i++)tick(w)
  assert.equal(a.load,null)
  assert.equal(s.traceRuns[a.id].fate,'Sunrise flood · load lost')
  const point={x:Math.round(a.x*10)/10,y:Math.round(a.y*10)/10}
  const nodes=w.nodes.map(n=>n===creek?{...n,sim:undefined}:n)
  const saved=load(dump({s,realm:{...w,nodes}}))
  site(saved.realm).sim=saved.s
  for(const world of [w,saved.realm]){
    tick(world)
    const n=site(world),r=n.memories.at(-1)
    assert.equal(r.fate,'Sunrise flood · load lost')
    assert.deepEqual(r.path.at(-1),point)
    assert.equal(retrace(n,r),undefined)
    assert.match(reviewLoss(n,r).note,/Sunrise ledge/)
    assert.deepEqual(reviewLoss(n,r).points,[])
    n.sim.foods[12].amount=0
    assert.equal(reviewLoss(n,r).points,undefined)
  }
})
