import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker} from '../src/sim.js'
import {createLineage,inherit,lineageHTML,lineageOrder,traits} from '../src/lineage.js'
import {endingOrder,endingStep,endingsHTML} from '../src/endings.js'
import {bedLabel} from '../src/fungus.js'
import {bloomPair} from '../src/culture.js'

const restore=value=>JSON.parse(JSON.stringify(value))
const addNurse=s=>Object.assign(worker(s),{inside:true,role:'nurse'})
const e=s=>s.lineage.economy
function nest(id){
  const sim=createGame(42)
  sim.lineage=createLineage('fungus')
  sim.habitat=id
  e(sim).garden=8
  addNurse(sim)
  return {sim,id,name:id,owner:'us'}
}
function world(){
  return {species:'fungus',qualified:true,tick:0,time:0,active:'forest',nodes:['desert','forest','house','creek'].map(nest),log:[]}
}
function play(w,time){
  for(let i=0;i<time*30;i++){
    for(const n of w.nodes)traits(n.sim,1/30)
    w.tick++
    w.time=w.tick/30
    endingStep(w)
  }
}

test('first garden stays quiet and mixed until the first harvest, daughter inherits only the variety',()=>{
  const s=nest('forest').sim
  assert.doesNotMatch(lineageHTML(s),/bed-line-/)
  traits(s,40)
  assert.equal(e(s).harvest,1)
  assert.match(lineageHTML(s),/bed-line-/)
  traits(s,20)
  assert.equal(e(s).progress,.5)
  lineageOrder(s,'bed-line-wet')
  assert.equal(e(s).garden,5)
  assert.equal(e(s).progress,0)
  traits(s,20)
  assert.equal(e(s).harvest,2)
  const child=inherit(restore(s.lineage),'desert')
  assert.equal(child.economy.culture,'wet')
  assert.equal(child.economy.garden,0)
  assert.equal(child.economy.harvest,0)
  lineageOrder(s,'bed-line-mixed')
  assert.equal(e(s).culture,undefined)
  assert.equal(child.economy.culture,'wet')
})

test('drought changes a creek crop without erasing progress, with labor also reserved in deep beds',()=>{
  const s=nest('creek').sim
  lineageOrder(s,'bed-line-wet')
  traits(s,15)
  assert.equal(e(s).progress,.5)
  s.climate={event:'drought'}
  traits(s,40)
  assert.equal(e(s).progress,.5)
  assert.match(bedLabel(s)[1],/Needs 2 Nurses/)
  assert.match(lineageHTML(s),/a second Nurse/)
  assert.match(lineageOrder(s,'bed-start'),/second Nurse/)
  addNurse(s)
  traits(s,30)
  assert.equal(e(s).harvest,1)
  lineageOrder(s,'bed-start')
  assert.match(lineageOrder(s,'bed-line-dry'),/Finish/)
  assert.match(lineageHTML(s),/With three Nurses/)
  traits(s,10)
  assert.equal(e(s).deep.mold,22.5)
  delete s.climate
  traits(s,10)
  assert.equal(e(s).harvest,2)
})

test('a shared variety costs both or neither and cannot be changed away and back for credit',()=>{
  const w=world(),[desert,forest]=w.nodes.map(n=>n.sim)
  e(forest).garden=1
  assert.match(endingOrder(w,'garden'),/two loose leaves/)
  assert.equal(w.finale,undefined)
  assert.equal(e(desert).garden,8)
  e(forest).garden=8
  endingOrder(w,'garden')
  assert.equal(e(desert).garden,6)
  assert.equal(e(forest).garden,6)
  lineageOrder(forest,'bed-line-mixed')
  lineageOrder(forest,'bed-line-dry')
  endingStep(w)
  assert.equal(w.finale.status,'failed')
  endingOrder(w,'garden')
  assert.equal(e(desert).garden,6)
  assert.equal(e(forest).garden,2)
  forest.seed++
  endingStep(w)
  assert.equal(w.finale.status,'failed')
  w.nodes[0].owner='red'
  w.nodes[1].owner='kin'
  assert.deepEqual(bloomPair(w).map(n=>n.id),['house','creek'])
})

test('one extra Nurse reverses a failed harvest, with the chosen line and deadline intact across reload',()=>{
  const w=world()
  endingOrder(w,'garden-wet')
  play(w,30)
  assert.match(endingsHTML(w),/Needs 2 Nurses/)
  const retry=restore(w)
  play(w,90)
  assert.equal(w.finale.status,'failed')
  assert.equal(e(w.nodes[0].sim).culture,'wet')
  assert.equal(e(w.nodes[0].sim).harvest,0)
  addNurse(retry.nodes[0].sim)
  play(retry,90)
  assert.equal(retry.won,true)
  assert.equal(retry.finale.elapsed,120)
  assert.match(endingsHTML(retry),/wet variety/)
})

test('saved pre-variety campaign keeps the original spore showers and five-crop target',()=>{
  const w=world()
  const rim=w.nodes.splice(0,2)
  endingOrder(w,'garden')
  w.nodes.push(...rim)
  const old=restore(w)
  assert.equal(old.finale.bloom,undefined)
  assert.match(endingsHTML(old),/five fresh crops/)
  play(old,120)
  assert.equal(old.finale.status,'failed')
  assert.equal(old.finale.events.filter(x=>x.includes('Spoiled leaves')).length,2)
  assert.match(old.finale.reason,/4\/5/)
})
