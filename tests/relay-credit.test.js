import assert from 'node:assert/strict'
import test from 'node:test'
import {command,createGame,step,surface,worker} from '../src/sim.js'
import {createLineage,traits} from '../src/lineage.js'
import {satelliteOrder,shuttle} from '../src/satellite.js'
import {roadDelivery,roadStatus} from '../src/living-road.js'
import {dump,load} from '../src/save.js'
import {point} from '../src/terrain.js'

const mark={x:1240,y:1020},other={x:1220,y:1015}
const change=(s,points)=>command(s,{type:'trail',id:17,points})
function yard(points,turn=false,flat=false){
  const s=createGame(3571893427,'oak',31598)
  s.ants=s.ants.filter(a=>!a.rival)
  s.lineage=createLineage('trail')
  s.sugar=20
  worker(s);worker(s)
  const f=s.foods[17]
  if(flat)Object.assign(f,{x:1600,y:1200})
  f.seen=f.taught=true
  if(points)change(s,points)
  satelliteOrder(s,turn?'17-at-1':'17')
  assert.equal(s.satellite?.source,17)
  return s
}
function pass(s){
  const r=s.satellite,a=s.ants.find(b=>b.id===r.inner)
  r.loads.push({})
  Object.assign(a,point(r.cache))
  assert.ok(shuttle(s,a,surface))
  assert.equal(a.load,'sugar')
  traits(s,1/30)
  return a
}

test('a delayed mark cannot stamp a different relay path during the same paused tick',()=>{
  const s=yard()
  change(s,[mark])
  assert.equal(s.foods[17].planned.placed,s.satellite.start)
  assert.equal(pass(s).tripRecord.marked,false)
  const moved=yard([mark],true)
  change(moved,[other])
  assert.equal(pass(moved).tripRecord.marked,false)
})

test('a true split, marked turn and snapped turn all still match on reload',()=>{
  for(const [points,turn] of [[[],false],[[mark],false],[[mark],true],[[{x:1290,y:1120}],true]]){
    const start=yard(points,turn)
    if(turn){
      const snapped=start.foods[17].planned.points[0]
      assert.deepEqual(start.satellite.cache,snapped)
      if(points[0]!==mark)assert.notDeepEqual(snapped,points[0])
    }
    const {s}=load(dump({s:start}))
    assert.equal(pass(s).tripRecord.marked,true)
  }
})

test('an off-line turn or reverse cannot disappear when a direct route replaces it',()=>{
  for(const turn of [{x:1250,y:1260},{x:1030,y:1200}]){
    const s=yard([turn],true,true)
    assert.equal(s.foods[17].planned.path.length,3)
    change(s,[])
    assert.equal(s.foods[17].planned.path.length,2)
    assert.equal(pass(s).tripRecord.marked,false)
  }
})

test('a mismatched porter still gets the real pantry receipt, without a trail bonus or road proof',()=>{
  for(const policy of ['trunk','mesh'])for(const matches of [false,true]){
    const s=yard(matches?[mark]:[])
    if(!matches)change(s,[mark])
    const e=s.lineage.economy
    e.policy=policy
    e.previous=policy==='trunk'?17:0
    s.road={run:'walk',patches:{}}
    s.pathId='mesh'
    s.pathStarted=7
    const a=pass(s)
    // Repainting after pickup must neither invent nor remove the receipt.
    change(s,[])
    for(let i=0;i<20*30&&!a.career.delivered;i++){step(s);traits(s,1/30)}
    assert.equal(a.career.delivered,1)
    assert.equal(e.bonus,Number(matches))
    assert.equal(e.runs,Number(matches))
    assert.equal(!!s.road.patches[17],matches)
    assert.equal(!!s.trailPractice?.loads?.length,matches)
  }
})

test('the same patch can pay ordinary workers on the new line while the old relay is active',()=>{
  for(const marked of [false,true]){
    const s=yard([mark]),a=s.ants[0],f=s.foods[17]
    change(s,marked?[other]:null)
    Object.assign(a,point(f))
    command(s,{type:'food',id:17})
    step(s);traits(s,1/30)
    assert.equal(a.load,'sugar')
    assert.equal(a.tripRecord.marked,marked)
    change(s,marked?null:[other])
    step(s);traits(s,1/30)
    assert.equal(a.tripRecord.marked,marked)
  }
})

test('a picker who is free during wind-down can use the new route herself',()=>{
  for(const closing of [false,true]){
    const s=yard([]),r=s.satellite,a=s.ants.find(b=>b.id===r.outer),f=s.foods[17]
    change(s,[mark])
    if(closing){
      r.loads.push({})
      satelliteOrder(s,'stop')
    }
    Object.assign(a,point(f),{source:f.id,task:'forage',target:point(f),path:[point(f)]})
    step(s);traits(s,1/30)
    assert.equal(a.load,'sugar')
    assert.equal(a.tripRecord.marked,closing)
    assert.deepEqual(a.target,point(closing?s.home:r.cache))
  }
})

test('a cache handoff cannot act as a fresh pickup, even if the relay ends before delivery',()=>{
  const s=yard([mark]),r=s.satellite,f=s.foods[17]
  s.road={run:'walk',patches:{}}
  roadDelivery(s,s.ants[0],{road:'walk',source:f.id,marked:true,placed:f.planned.placed,repeat:true,pickup:0})
  s.time++
  const carrier=pass(s)
  assert.ok(carrier.tripRecord.marked)
  satelliteOrder(s,'stop')
  assert.ok(!s.satellite)
  const {s:v}=load(dump({s}))
  const note=()=>roadStatus({nodes:[{owner:'us',sim:v}],finale:{road:'walk'}}).rows[0].note
  assert.match(note(),/send a sister/)
  const picker=v.ants.find(a=>a.id===r.outer)
  command(v,{type:'switch',id:picker.id})
  const porter=v.ants.find(a=>a.id===r.inner)
  const advance=()=>{step(v);traits(v,1/30)}
  for(let i=0;i<20*30&&!porter.career.delivered;i++)advance()
  assert.equal(porter.career.delivered,1)
  assert.ok(!v.road.shared)
  command(v,{type:'food',id:f.id})
  for(let i=0;i<25*30&&!picker.load;i++)advance()
  assert.match(note(),/bringing/)
  assert.ok(!v.road.shared)
  for(let i=0;i<30*30&&!v.road.shared;i++)advance()
  assert.equal(v.road.shared,'Plum #18 · #1 then #'+picker.number)
})
