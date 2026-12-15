import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame} from '../src/sim.js'
import {createLineage} from '../src/lineage.js'
import {endingOrder,endingStep,endingsHTML} from '../src/endings.js'

function world(species){
  const nodes=['home','house','creek'].map((id,i)=>{
    const sim=createGame(40+i)
    sim.lineage=createLineage(species)
    sim.rooms=2
    sim.sugar=20
    sim.protein=4
    sim.ants[0].health=.7
    Object.assign(sim.lineage.economy,{runs:9,escorts:9,grain:12,reserve:12,harvest:9,garden:10})
    return {id,name:id,owner:'us',sim,defense:3}
  })
  return {species,tick:0,time:0,log:[],active:'home',qualified:true,won:false,deliveries:5,nodes}
}
function seconds(w,amount){
  for(let i=0;i<amount;i++){
    w.time++
    w.tick+=30
    endingStep(w)
  }
}
const stock=n=>n.sim.lineage.economy

test('only qualified campaigns can choose the two paths for their species',()=>{
  const w=world('trail')
  w.qualified=false
  endingOrder(w,'relay')
  assert.equal(endingsHTML(w),'')
  assert.ok(!w.finale)
  w.qualified=true
  endingOrder(w,'guard')
  assert.ok(!w.finale)
  assert.match(endingsHTML(w),/ending:relay/)
  assert.match(endingsHTML(w),/ending:roads/)
  endingOrder(w,'relay')
  seconds(w,20)
  endingOrder(w,'roads')
  assert.equal(w.finale.id,'relay')
  assert.equal(w.finale.elapsed,20)
  endingOrder(w,'withdraw')
  assert.equal(w.finale.status,'failed')
  assert.match(endingsHTML(w),/Retry/)
  endingOrder(w,'roads')
  assert.equal(w.finale.attempt,2)
  assert.equal(w.finale.elapsed,0)
})

for(const [species,id,metric,total] of [
  ['trail','roads','runs',8],['guard','escort','escorts',8],
  ['seed','sow','grain',6],['fungus','garden','harvest',5]
])test(id+' counts new work by living nests, preserves the timer across saves and pays only once',()=>{
  let w=world(species)
  endingOrder(w,id)
  stock(w.nodes[0])[metric]+=total
  seconds(w,60)
  assert.match(endingsHTML(w),/1 qualifying nest/)
  const single=structuredClone(w)
  seconds(single,60)
  assert.equal(single.finale.status,'failed')
  const lost=structuredClone(w)
  stock(lost.nodes[1])[metric]+=total
  lost.nodes[1].sim.seed++
  seconds(lost,60)
  assert.equal(lost.finale.status,'failed')
  w=JSON.parse(JSON.stringify(w))
  stock(w.nodes[1])[metric]+=2
  seconds(w,59)
  assert.equal(w.won,false)
  seconds(w,1)
  assert.equal(w.won,true)
  assert.match(endingsHTML(w),/VICTORY/)
  const prize=structuredClone(w.nodes)
  endingOrder(w,id)
  seconds(w,120)
  assert.deepEqual(w.nodes,prize)
})

test('relief counts landed convoys and requires reserves at each checkpoint',()=>{
  const w=world('trail')
  endingOrder(w,'relay')
  seconds(w,120)
  assert.equal(w.won,false)
  endingOrder(w,'relay')
  w.deliveries+=3
  w.nodes[0].sim.sugar=w.nodes[1].sim.sugar=4
  seconds(w,40)
  assert.equal(w.finale.status,'failed')
  w.nodes[0].sim.sugar=5
  endingOrder(w,'relay')
  w.deliveries+=3
  seconds(w,120)
  assert.equal(w.won,true)
  assert.equal(w.nodes[0].sim.sugar,11)
})

test('night watch must defend two gates in each wave. Repairs between waves count',()=>{
  const w=world('guard')
  w.nodes[1].defense=1
  w.nodes[2].defense=0
  endingOrder(w,'guard')
  seconds(w,40)
  assert.deepEqual(w.nodes.map(n=>n.defense),[2,0,0])
  seconds(w,40)
  assert.equal(w.finale.status,'failed')
  endingOrder(w,'guard')
  w.nodes[2].defense=3
  seconds(w,80)
  w.nodes[1].defense=1
  seconds(w,40)
  assert.equal(w.won,true)
  assert.deepEqual(w.nodes.map(n=>n.defense),[1,1,1])
})

test('granaries have real opportunity costs even on withdrawal or failure',()=>{
  const w=world('seed')
  endingOrder(w,'mill')
  seconds(w,40)
  assert.deepEqual(w.nodes.map(n=>stock(n).reserve),[9,9,12])
  endingOrder(w,'withdraw')
  endingOrder(w,'sow')
  assert.deepEqual(w.nodes.map(n=>stock(n).reserve),[5,9,8])
  endingOrder(w,'withdraw')
  endingOrder(w,'mill')
  seconds(w,120)
  assert.equal(w.won,true)
  assert.ok(w.nodes.every(n=>stock(n).reserve<=16))
})

test('cuttings need distinct living donors at three different showers',()=>{
  const w=world('fungus')
  endingOrder(w,'graft')
  endingOrder(w,'cut-home')
  endingOrder(w,'cut-house')
  assert.equal(w.finale.donors.length,1)
  assert.equal(stock(w.nodes[0]).garden,6)
  assert.equal(w.nodes[0].sim.sugar,17)
  seconds(w,40)
  endingOrder(w,'cut-home')
  assert.equal(w.finale.donors.length,1)
  endingOrder(w,'cut-house')
  seconds(w,40)
  endingOrder(w,'cut-creek')
  const lost=structuredClone(w)
  lost.nodes[0].owner='kin'
  seconds(lost,40)
  assert.equal(lost.won,false)
  seconds(w,40)
  assert.equal(w.won,true)
  assert.equal(stock(w.nodes[0]).garden,12)
})

test('switching to Shelter after an escort cannot claim earlier Patrol bonuses again',()=>{
  const w=world('guard')
  endingOrder(w,'escort')
  for(const n of w.nodes){
    stock(n).escorts+=6
    stock(n).bonus+=6
    stock(n).policy='shelter'
  }
  seconds(w,120)
  assert.equal(w.won,false)
  assert.match(w.finale.reason,/0\/8 sheltered loads/)
})

test('regional Shelter escorts count managed wet and dry branches separately',()=>{
  const w=world('guard')
  w.adaptationRecord={time:0}
  assert.match(endingsHTML(w),/four loads home in wet territory/)
  endingOrder(w,'escort')
  const [oak,dry,wet]=w.nodes
  stock(oak).escorts+=12
  stock(dry).escorts+=5
  stock(dry).bonus+=2
  stock(wet).escorts+=5
  seconds(w,40)
  assert.match(endingsHTML(w),/5\/4 wet · 3\/4 dry/)
  assert.match(endingsHTML(w),/data-act="visit:house"/)
  const recovered=JSON.parse(JSON.stringify(w))
  seconds(w,80)
  assert.equal(w.finale.status,'failed')
  assert.match(w.finale.reason,/dry branch/)
  stock(recovered.nodes[1]).escorts++
  seconds(recovered,80)
  assert.equal(recovered.won,true)
  assert.match(recovered.finale.record,/5\/4 wet · 4\/4 dry/)
  endingOrder(w,'escort')
  for(const branch of [wet,dry])stock(branch).escorts+=4
  seconds(w,120)
  assert.equal(w.won,true)
})

test('a legacy Shelter run keeps its original conditions across updates',()=>{
  const w=world('guard')
  endingOrder(w,'escort')
  w.adaptationRecord={time:1}
  stock(w.nodes[0]).escorts+=7
  stock(w.nodes[1]).escorts++
  seconds(w,120)
  assert.equal(w.won,true)
})
