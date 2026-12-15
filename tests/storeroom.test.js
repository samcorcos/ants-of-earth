import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step} from '../src/sim.js'
import {createLineage,lineageHTML,lineageOrder,traits} from '../src/lineage.js'
import {endingOrder,endingStep,endingsHTML} from '../src/endings.js'
import {rationStatus} from '../src/storeroom.js'

const reload=x=>JSON.parse(JSON.stringify(x))
const stock=s=>s.lineage.economy
function granary(seed=42){
  const s=createGame(seed)
  s.lineage=createLineage('seed',seed)
  s.rooms=1
  s.sugar=20
  stock(s).reserve=12
  return s
}
function world(){
  const nodes=['home','creek','desert'].map((id,i)=>({name:id,id,owner:'us',sim:granary(42+i)}))
  return {species:'seed',qualified:true,nodes,tick:0,time:0,active:'home',log:[]}
}
function upkeep(s,count){
  for(let i=0;i<count;i++){
    s.energy=75
    step(s)
  }
}

test('shelf stocks occupy their original slots, even across a delivery and a reload',()=>{
  const s=granary(),a=s.ants[0]
  s.rooms=0
  assert.match(lineageOrder(s,'shelf-6'),/Dig/)
  s.rooms=1
  s.sugar=2
  assert.match(lineageOrder(s,'shelf-6'),/one sugar/)
  s.sugar=20
  assert.match(lineageOrder(s,'shelf-6'),/moved/)
  assert.match(lineageOrder(s,'shelf-3'),/first/)
  assert.equal(stock(s).reserve,6)
  a.career??={}
  a.career.delivered=1
  a.tripRecord={before:0,kind:'sugar',source:0}
  traits(s,1)
  assert.equal(stock(s).grain,0)
  const restored=reload(s)
  lineageOrder(restored,'shelf-return')
  assert.equal(stock(restored).reserve,12)
  assert.equal(restored.sugar,18)
  assert.ok(!stock(restored).tray)
  assert.match(lineageOrder(restored,'shelf-return'),/Only/)
})

test('sprouts feed only real upkeep, cannot be milled or shipped and spoil after 60 seconds',()=>{
  const s=granary()
  lineageOrder(s,'shelf-6')
  s.sugar=0
  lineageOrder(s,'mill')
  assert.equal(s.sugar,6)
  lineageOrder(s,'reserve')
  traits(s,48)
  assert.ok(stock(s).tray.ripe)
  assert.match(lineageOrder(s,'shelf-return'),/Only/)
  upkeep(s,3)
  const restored=reload(s)
  upkeep(restored,1)
  assert.equal(restored.sugar,6)
  assert.equal(stock(restored).meals,4)
  traits(restored,60)
  assert.match(stock(restored).lastTray,/4 meals eaten · 8 spoiled/)
  upkeep(restored,1)
  assert.equal(restored.sugar,5)
  assert.equal(stock(restored).meals,4)
})

test('heat and drought change ripening time and a ready shelf interrupts hunger, independently of the rival',()=>{
  const s=granary()
  s.climate={event:'drought'}
  lineageOrder(s,'shelf-6')
  assert.match(lineageHTML(s),/about 160s/)
  traits(s,159)
  assert.ok(!stock(s).tray.ripe)
  traits(s,1)
  s.sugar=0
  s.hungry=119.99
  const red=s.rival.sugar
  s.rival.energy=75
  upkeep(s,1)
  assert.equal(s.rival.sugar,red-1)
  assert.equal(s.sugar,0)
  assert.equal(s.hungry,0)
  assert.equal(stock(s).tray.left,11)
  assert.equal(s.stats.lost,0)
  const hot=granary()
  hot.time=450
  lineageOrder(hot,'shelf-6')
  traits(hot,95)
  assert.ok(!stock(hot).tray.ripe)
  traits(hot,1)
  assert.ok(stock(hot).tray.ripe)
})

test('a current trial admits one batch per site, respects returns and ignores other meals',()=>{
  const w=world()
  endingOrder(w,'mill')
  endingOrder(w,'tray-creek-6')
  assert.match(endingOrder(w,'tray-creek-3'),/One shelf/)
  assert.match(endingOrder(w,'tray-home-6'),/Nine/)
  lineageOrder(w.nodes[1].sim,'shelf-return')
  assert.equal(rationStatus(w).left,9)
  endingOrder(w,'tray-home-6')
  endingOrder(w,'tray-creek-3')
  lineageOrder(w.nodes[2].sim,'shelf-3')
  for(const n of w.nodes)traits(n.sim,48)
  upkeep(w.nodes[0].sim,8)
  upkeep(w.nodes[1].sim,5)
  upkeep(w.nodes[2].sim,6)
  assert.equal(rationStatus(w).total,13)
  const restored=reload(w)
  upkeep(restored.nodes[1].sim,1)
  endingStep(restored)
  assert.ok(restored.won)
  assert.match(endingsHTML(restored),/25s/)
  w.nodes[0].sim.seed++
  assert.equal(rationStatus(w).total,5)
  endingOrder(w,'withdraw')
  endingOrder(w,'mill')
  assert.equal(rationStatus(w).total,0)
})

test('a legacy dry winds save stays on its original three checkpoints',()=>{
  const w=world(),rim=w.nodes.pop()
  endingOrder(w,'mill')
  w.nodes.push(rim)
  const old=reload(w)
  assert.equal(old.finale.rations,undefined)
  for(let i=0;i<3;i++){
    old.tick+=1200
    endingStep(old)
  }
  assert.ok(old.won)
  assert.match(old.finale.record,/Eighteen seeds/)
})
