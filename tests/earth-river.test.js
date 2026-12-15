import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {placeStart} from '../src/place.js'
import {fairOaks,homeAnchor,projected,riverPlan} from '../src/river-plan.js'
import {americanRiver} from '../src/geography.js'
import {river,riverWet,onBridge} from '../src/locality.js'

function board(seed=42){
  const s=createGame(seed)
  s.sugar=5
  s.protein=1
  prepareHabitat(s,'creek')
  return s
}
function play(s,time){
  for(let i=0;i<30*time;i++){
    step(s)
    tickHabitat(s,1/30)
  }
}

test('all 59 hydrography coordinates line up through the atlas descent',()=>{
  const points=Array.from(americanRiver.matchAll(/[ML]([-.0-9]+) ([-.0-9]+)/g),m=>[+m[1],+m[2]])
  assert.equal(river.length,59)
  for(const [x,y] of river){
    const u=fairOaks.x+x*fairOaks.scale,v=fairOaks.y+y*fairOaks.scale
    const [a,b]=points.find(([a,b])=>Math.hypot(a-u,b-v)<.14)
    for(const t of [0,.25,.5,.75,1]){
      const k=.162/fairOaks.scale,r=1+t*(k-1)
      const dx=325-.162*1600-k*fairOaks.x,dy=198-.162*1100-k*fairOaks.y
      const x0=t*dx+r*a,y0=t*dy+r*b
      const x1=t*dx+r*(325+.162*(x-1600)-dx)/k
      const y1=t*dy+r*(198+.162*(y-1100)-dy)/k
      assert.ok(Math.hypot(x0-x1,y0-y1)<.24)
    }
  }
})

test('an unloaded worker can scout the south bank without revealing unseen patches',()=>{
  for(const [name,i] of [['bend',8],['hook',25],['reach',44]]){
    const start=placeStart(name)
    assert.deepEqual(homeAnchor(start),projected(...river[i]))
    const s=createGame(start.seed,start.mode)
    assert.equal(riverPlan(s),null)
    assert.ok(Math.hypot(...homeAnchor(start).map((v,j)=>v-projected(1150,1200)[j]))>48)
  }
  const home=createGame(42)
  assert.equal(riverPlan(home),null)
  for(const seed of [0,1,42,997,4294967295]){
    const s=board(seed)
    const p=riverPlan(s)
    assert.deepEqual(p,{phase:'Flood in 100s',scout:{x:910,y:1750}})
    command(s,{type:'move',...p.scout})
    play(s,12)
    const result=riverPlan(s)
    assert.equal(result.food,'Cricket')
    assert.equal(result.bridge.waypoints.length,2)
    assert.ok(result.bridge.waypoints.every(onBridge))
    assert.equal(riverWet(p.scout),false)
    assert.ok(result.direct.seconds<result.bridge.seconds)
    s.foods[11].amount=0
    assert.equal(riverPlan(s).spent,true)
  }
})

function deliver(phase,choice){
  const s=board()
  play(s,phase)
  const f=s.foods[11]
  f.seen=true
  const p=riverPlan(s)
  command(s,{type:'trail',id:p.id,points:p[choice].waypoints})
  command(s,{type:'food',id:p.id})
  let arrival
  for(let i=0;i<34;i++){
    play(s,1)
    if(s.stats.delivered&&!arrival)arrival=i+1
  }
  assert.equal(s.stats.delivered,1)
  return {arrival,protein:s.protein,sugar:s.sugar,alarm:f.alarm>s.time}
}

test('direct route wins dry. The log keeps recruitment open and earns sugar in flood',()=>{
  const quick=deliver(0,'direct'),long=deliver(0,'bridge')
  assert.ok(quick.arrival<long.arrival)
  assert.equal(quick.sugar,long.sugar)
  assert.equal(quick.protein,long.protein)
  assert.equal(quick.alarm,false)
  const wet=deliver(100,'direct'),dry=deliver(100,'bridge')
  assert.equal(wet.alarm,true)
  assert.equal(dry.alarm,false)
  assert.equal(dry.protein,wet.protein)
  assert.equal(dry.sugar,wet.sugar+1)
})
