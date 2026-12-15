import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step,worker} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {createLineage,lineageOrder,traits} from '../src/lineage.js'
import {endingOrder,endingStep,endingsHTML} from '../src/endings.js'
import {windfall} from '../src/windfall.js'
import {dist} from '../src/terrain.js'

const reload=w=>JSON.parse(JSON.stringify(w))
const wash=w=>w.nodes[1].sim
function colony(){
  const nodes=['home','desert'].map((id,i)=>{
    const sim=createGame(42+i)
    sim.lineage=createLineage('guard')
    sim.sugar=25
    sim.protein=8
    return {sim,name:id,id,owner:'us',defense:0}
  })
  const s=nodes[1].sim
  prepareHabitat(s,'desert')
  for(let i=0;i<2;i++)command(s,{type:'role',id:worker(s).id,role:'guard'})
  return {nodes,time:0,tick:0,species:'guard',active:'desert',qualified:true,log:[]}
}
function run(w,seconds){
  const s=wash(w)
  for(let i=0;i<seconds*30;i++){
    step(s)
    traits(s,1/30)
    tickHabitat(s)
    w.tick++
    w.time=w.tick/30
    if(w.tick%30===0)endingStep(w)
  }
}

test('a wild stem spends its guard post but stays undiscovered until a sister visits',()=>{
  const w=colony(),s=wash(w)
  w.nodes[1].defense=1
  endingOrder(w,'guard')
  const m=s.mesquite,f=s.foods[m.id]
  assert.equal(w.nodes[1].defense,0)
  assert.equal(s.sugar,25)
  assert.equal(f.seen,false)
  assert.equal(m.report,undefined)
  endingOrder(w,'watch-2')
  assert.ok(!f.seen)
  run(w,20)
  assert.ok(f.seen)
  assert.match(m.report.witness,/Worker/)
  assert.equal(m.report.guards,2)
  assert.equal(s.ants.filter(a=>!a.inside&&!a.rival&&dist(a,f)<90).length,2)
  const midway=reload(w)
  run(midway,70)
  assert.ok(midway.won)
  assert.equal(wash(midway).mesquite.rose.repelled,2)
  assert.match(endingsHTML(midway),/The wild stem/)
  lineageOrder(wash(midway),'wood-watch-0')
  assert.equal(wash(midway).mesquite.posts,0)
})

test('idle failure keeps the expense, empty stems do not spawn fruit, retry reuses the footprint',()=>{
  const w=colony(),s=wash(w)
  const before=s.foods.length
  endingOrder(w,'guard')
  assert.equal(s.sugar,21)
  run(w,120)
  assert.equal(w.finale.status,'failed')
  assert.equal(s.mesquite.open,false)
  assert.equal(s.mesquite.rose.aphids,0)
  assert.equal(s.mesquite.report,undefined)
  assert.equal(s.foods[before].amount,0)
  s.time=1801
  windfall(s)
  assert.equal(s.foods[before].amount,0)
  const balance=s.sugar
  endingOrder(w,'guard')
  assert.equal(s.sugar,balance-4)
  assert.equal(s.foods.length,before+1)
  assert.equal(s.foods[before].seen,false)
  endingOrder(w,'watch-1')
  endingOrder(w,'withdraw')
  assert.equal(s.mesquite.posts,0)
  assert.equal(s.sugar,balance-4)
  assert.equal(s.mesquite.open,false)
})

test('lost territory and a new queen cannot inherit the original patrol',()=>{
  for(const lose of [w=>w.nodes[1].owner='kin',w=>wash(w).seed++]){
    const w=colony()
    endingOrder(w,'guard')
    lose(w)
    endingStep(w)
    assert.equal(w.finale.status,'failed')
  }
})

test('a previous night watch keeps the original defenses through a reload',()=>{
  const w=colony()
  w.nodes[1].id='house'
  for(const n of w.nodes)n.defense=3
  endingOrder(w,'guard')
  w.nodes[1].id='desert'
  const old=reload(w)
  assert.ok(!old.finale.watch)
  for(let i=0;i<3;i++){
    old.tick+=1200
    endingStep(old)
  }
  assert.ok(old.won)
  assert.equal(old.nodes[1].defense,1)
  assert.match(endingsHTML(old),/Three waves repelled/)
})
