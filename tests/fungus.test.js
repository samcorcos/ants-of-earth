import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker} from '../src/sim.js'
import {createLineage,lineageHTML,lineageOrder,traits} from '../src/lineage.js'
import {nestTargets,nestClick} from '../src/nest.js'

function colony(habitat='home',staff=1){
  const s=createGame(42)
  s.habitat=habitat
  s.lineage=createLineage('fungus')
  s.lineage.economy.garden=3
  for(let i=0;i<staff;i++)Object.assign(worker(s),{role:'nurse',inside:true})
  return s
}
const reload=s=>JSON.parse(JSON.stringify(s))
function grow(s,seconds){
  for(let i=0;i<seconds*30;i++)traits(s,1/30)
}
function plant(s){
  assert.match(lineageOrder(s,'bed-start'),/planted/)
}

test('only Leafcutters can commit three spare leaves, with real staff underground',()=>{
  const s=colony('home',0)
  const e=s.lineage.economy
  const nurse=worker(s)
  nurse.role='nurse'
  assert.match(lineageOrder(s,'bed-start'),/Nurse/)
  nurse.inside=true
  nurse.auto=false
  assert.match(lineageOrder(s,'bed-start'),/Nurse/)
  nurse.auto=true
  e.garden=2
  assert.match(lineageOrder(s,'bed-start'),/three leaves/)
  e.garden=6
  plant(s)
  assert.equal(e.garden,3)
  assert.match(lineageOrder(s,'bed-start'),/current bed/)
  assert.equal(e.garden,3)
  for(const species of ['trail','seed','guard']){
    s.lineage=createLineage(species)
    s.lineage.economy.garden=6
    assert.match(lineageOrder(s,'bed-start'),/No living/)
    assert.equal(s.lineage.economy.garden,6)
    assert.ok(!lineageHTML(s).includes('bed-start'))
    assert.ok(!nestTargets(s,1280,800).some(t=>t.type==='lineages'))
  }
})

test('mold and the harvest forecast agree across three habitats with a single nurse',()=>{
  for(const [site,crops,seconds] of [['forest',1,25],['home',2,62],['desert',3,108]]){
    const s=colony(site)
    const e=s.lineage.economy
    assert.ok(lineageHTML(s).includes('in '+seconds+'s at this staffing'))
    plant(s)
    grow(s,seconds-1)
    assert.ok(e.deep)
    grow(s,1)
    assert.ok(!e.deep)
    assert.equal(e.harvest,crops)
    assert.equal(s.protein,2*crops)
    assert.equal(e.garden,0)
  }
})

test('a leaf can be cut out once, saving a second forest crop',()=>{
  const s=colony('forest')
  plant(s)
  grow(s,12)
  const e=s.lineage.economy
  const before=e.deep.progress
  const avoid=reload(s)
  assert.match(lineageOrder(s,'bed-trim'),/Cut out/)
  assert.equal(e.deep.progress,before)
  assert.equal(e.deep.remaining,2)
  assert.match(lineageOrder(s,'bed-trim'),/No leaf/)
  const saved=reload(s)
  for(const garden of [s,saved,avoid])grow(garden,30)
  assert.equal(e.harvest,2)
  assert.equal(avoid.lineage.economy.harvest,1)
  assert.deepEqual(e,saved.lineage.economy)
})

test('leaving the chamber stops growth and loses only the committed leaves',()=>{
  const s=colony()
  const e=s.lineage.economy
  Object.assign(e,{garden:7,progress:.85})
  plant(s)
  s.ants.at(-1).inside=false
  grow(s,46)
  assert.equal(e.progress,.85)
  assert.equal(e.garden,4)
  assert.equal(e.harvest,0)
  assert.ok(!e.deep)
  assert.match(e.lastBed,/3 leaves lost/)
  assert.equal(s.events.filter(a=>a.text.startsWith('Mold in')).length,1)
})

test('a second nurse weeds instead of doubling growth. A live bed keeps its policy',()=>{
  const s=colony('home',2),e=s.lineage.economy
  Object.assign(s,{rooms:2,sugar:0})
  Object.assign(e,{garden:5,progress:.75})
  lineageOrder(s,'energy')
  plant(s)
  lineageOrder(s,'brood')
  grow(s,23)
  assert.equal(e.harvest,0)
  grow(s,49)
  assert.equal(s.sugar,9)
  assert.equal(s.protein,0)
  assert.equal(e.harvest,3)
  assert.equal(e.progress,.75)
  assert.equal(e.garden,2)
  grow(s,8)
  assert.equal(s.protein,2)
})

test('the fungus chamber stays clickable alongside other nest targets',()=>{
  for(const [w,h] of [[1440,900],[1280,720],[1024,640],[800,600],[600,768],[390,844],[740,375]]){
    const s=colony()
    for(let rooms=0;rooms<=4;rooms++){
      s.rooms=rooms
      const targets=nestTargets(s,w,h)
      assert.ok(targets.find(t=>t.type==='lineages'))
      for(const t of targets){
        assert.equal(nestClick(s,t.x,t.y,w,h)?.type,t.labelAction||t.type)
        if(t.type==='lineages')assert.equal(nestClick(s,t.cx,t.cy,w,h)?.type,'lineages')
      }
    }
  }
})
