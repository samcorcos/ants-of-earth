import test from 'node:test'
import assert from 'node:assert/strict'
import {endingOrder,endingStep,endingsHTML} from '../src/endings.js'
import {coolSeconds} from '../src/seed-rescue.js'
import {createGame} from '../src/sim.js'
import {createLineage} from '../src/lineage.js'

function start(){
  const nodes=['home','garden','house'].map((id,i)=>{
    const sim=createGame(42+i)
    sim.lineage=createLineage('seed')
    sim.lineage.economy.reserve=6+i
    return {id,sim,name:id,owner:'us'}
  })
  return {nodes,species:'seed',active:'home',time:0,tick:0,log:[],qualified:true,adaptationRecord:{}}
}
const economy=(w,i)=>w.nodes[i].sim.lineage.economy
function finish(w){
  for(let i=0;i<120;i++){
    w.tick+=30
    endingStep(w)
  }
  return w.finale.status
}
test('compare cool windows, select and withdraw without spending, reject duplicate stores',()=>{
  const w=start()
  assert.equal(coolSeconds({time:320}),0)
  assert.equal(coolSeconds({time:720}),120)
  assert.equal(coolSeconds({time:240}),62)
  endingOrder(w,'store-home')
  assert.match(endingsHTML(w),/home selected/)
  endingOrder(w,'store-clear')
  assert.equal(w.firstStore,undefined)
  for(const action of ['sow','sow-home-home','sow-home-missing','sow-home-garden-house']){
    endingOrder(w,action)
    assert.ok(!w.finale)
    assert.equal(economy(w,0).reserve,6)
  }
  economy(w,1).reserve=3
  endingOrder(w,'sow-home-garden')
  assert.equal(economy(w,0).reserve,6)
})

test('rain rescue counts only the two chosen cohorts even after restore',()=>{
  const w=start()
  endingOrder(w,'sow-home-garden')
  endingOrder(w,'sow-home-garden')
  assert.deepEqual(w.nodes.map(n=>n.sim.lineage.economy.reserve),[2,3,8])
  economy(w,0).grain+=4
  economy(w,1).grain+=3
  economy(w,2).grain+=10
  const won=structuredClone(w),lost=structuredClone(w)
  assert.equal(finish(w),'failed')
  assert.match(endingsHTML(w),/garden 3\/4/)
  economy(won,1).grain++
  assert.equal(finish(won),'won')
  lost.nodes[1].sim.seed++
  economy(lost,1).grain++
  assert.equal(finish(lost),'failed')
  assert.match(endingsHTML(lost),/lost its granary/)
})
