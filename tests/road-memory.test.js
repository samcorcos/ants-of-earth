import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createGame,worker,command,step} from '../src/sim.js'
import {createLineage,traits} from '../src/lineage.js'
import {recordTrace,replayList} from '../src/tracememory.js'
import {startRoad,closeRoad} from '../src/living-road.js'
import {roadReplays,releaseRoadBook} from '../src/road-memory.js'

// One controlled site. The last checkpoint is injected after ordinary
// pickup and pantry processing. An earned campaign checks the two-site win.
function returns(mode){
  const s=createGame(42)
  s.lineage=createLineage('trail')
  s.sugar=25
  const n={id:'home',name:'Oak Hollow',owner:'us',sim:s}
  const f={id:'roads',attempt:1,status:'running',start:0,duration:120}
  const w={tick:0,time:0,nodes:[n],active:n.id,finale:f}
  startRoad(f,[n])
  if(mode==='legacy')delete f.roadBook
  for(const id of [0,1]){
    s.foods[id].seen=true
    command(s,{type:'trail',id,points:id?[]:[{x:1220,y:850}]})
  }
  const until=done=>{
    for(let i=0;i<70*30&&!done();i++){
      step(s)
      w.time=++w.tick/30
      recordTrace(w,n)
      traits(s,1/30)
    }
    assert.ok(done())
  }
  for(const number of [1,2]){
    if(number===2)command(s,{type:'switch',id:worker(s).id})
    command(s,{type:'repeat',id:0})
    const a=s.ants.find(a=>a.id===s.player)
    until(()=>!!a.load)
    if(number===2){
      if(mode==='gate'){until(()=>a.inside);break}
      if(mode==='diverted')command(s,{type:'home'})
      if(mode==='edit')command(s,{type:'trail',id:0,points:[]})
    }
    until(()=>a.career.delivered===1)
    command(s,{type:'releaseHaul',id:a.id})
  }
  f.elapsed=f.duration
  if(s.road.shared)f.record=s.road.shared
  closeRoad(w)
  f.status=f.record?'won':'failed'
  return {w,n,f}
}
const pinned=n=>replayList(n).filter(m=>m.roadReturn)

test('both recorded walks survive another plan and a pinned export of the same receipt',()=>{
  const {n,w,f}=returns('edit')
  assert.match(f.record,/#1 then #2/)
  const list=pinned(n)
  assert.deepEqual(list.map(m=>m.roadReturn.role),['first','next'])
  assert.ok(list[0].end<list[1].start)
  assert.ok(list.every(m=>m.path.some(p=>p.x===1220&&p.y===850)))
  n.exportTrip={...list[0],destination:'house'}
  delete n.exportTrip.roadReturn
  assert.equal(pinned(n).length,2)
  assert.match(roadReplays(w),/roadReplay:home:next/)
})

test('arrival at the gate cannot create a receipt or a second replay',()=>{
  const {n,w,f}=returns('gate')
  assert.deepEqual(f.roadMiss,{site:'home',worker:2,phase:'gate'})
  assert.deepEqual(pinned(n).map(m=>m.worker),[1])
  assert.match(roadReplays(w),/Allow about/)
})

test('a shortcut preserves the real comparison until the retry',()=>{
  const {n,w,f}=returns('diverted')
  assert.equal(f.roadMiss.phase,'diverted')
  const list=pinned(n)
  assert.deepEqual(list.map(m=>m.roadReturn.role),['first','diverted'])
  assert.ok(!list[1].path.some(p=>p.x===1220&&p.y===850))
  releaseRoadBook(w)
  assert.equal(pinned(n).length,0)
  assert.equal(roadReplays(w),'')
})

test('an older active challenge keeps its original score without inventing replays',()=>{
  const {n,w,f}=returns('legacy')
  assert.match(f.record,/#1 then #2/)
  assert.equal(pinned(n).length,0)
  assert.equal(roadReplays(w),'')
})
