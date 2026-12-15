import test from 'node:test'
import assert from 'node:assert/strict'
import {endingOrder,endingStep,endingsHTML} from '../src/endings.js'
import {roadDelivery,roadStatus} from '../src/living-road.js'
import {createGame,worker} from '../src/sim.js'
import {createLineage} from '../src/lineage.js'

function trial(){
  const nodes=['garden','house'].map((id,i)=>{
    const s=createGame(42+i)
    s.lineage=createLineage('trail')
    s.sugar=24
    worker(s)
    return {id,name:id,owner:'us',sim:s}
  })
  const w={nodes,species:'trail',qualified:true,adaptationRecord:{},tick:0,log:[]}
  endingOrder(w,'roads')
  return w
}
function deliver(s,a,options){
  const t={road:s.road.run,source:0,placed:0,pickup:s.time,marked:true,repeat:true,...options}
  s.time++
  roadDelivery(s,a,t)
}

test('only a fresh pickup after a Repeat receipt can share the same unedited route',()=>{
  const w=trial(),s=w.nodes[0].sim
  const [a,b]=s.ants.filter(a=>!a.rival)
  deliver(s,a,{road:'stale'})
  deliver(s,a,{marked:false})
  assert.deepEqual(s.road.patches,{})
  deliver(s,a)
  deliver(s,b,{pickup:1})
  deliver(s,a)
  deliver(s,b,{placed:1})
  assert.ok(!s.road.shared)
  deliver(s,b,{placed:1})
  a.load='sugar'
  a.tripRecord={road:s.road.run,pickup:s.time,source:0,placed:1,marked:true}
  assert.match(roadStatus(w).rows[0].note,/bringing/)
  assert.ok(!s.road.shared)
  a.load=null
  deliver(s,a,{placed:1,repeat:false})
  assert.ok(s.road.shared)
  assert.equal(roadStatus(w).rows[0].ready,false)
  deliver(s,a,{source:1})
  assert.equal(roadStatus(w).rows[0].ready,true)
  endingOrder(w,'withdraw')
  assert.ok(w.nodes.every(n=>!n.sim.road))
})

test('two shared roads survive a reload and pay real sugar at each checkpoint',()=>{
  let w=trial()
  for(const {sim:s} of w.nodes){
    const [a,b]=s.ants.filter(a=>!a.rival)
    deliver(s,a)
    deliver(s,a,{source:1})
    deliver(s,b,{repeat:false})
  }
  assert.match(endingsHTML(w),/2\/2 nests ready/)
  w=JSON.parse(JSON.stringify(w))
  for(let i=1;i<=3;i++){
    w.tick=i*1200
    endingStep(w)
  }
  assert.ok(w.won)
  assert.match(w.finale.record,/then #/)
  assert.ok(w.nodes.every(n=>!n.sim.road&&n.sim.sugar===16))
})
