import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker,command} from '../src/sim.js'
import {createLineage} from '../src/lineage.js'
import {prepareHabitat,tickHabitat,ecologyOrder,ecologyView} from '../src/ecology.js'
import {stepWeb} from '../src/webs.js'
import {satelliteOrder} from '../src/satellite.js'
import {windfall} from '../src/windfall.js'

function garden(kind='trail',guard=true){
  const s=createGame(42)
  s.lineage=createLineage(kind)
  prepareHabitat(s,'garden')
  if(guard){
    worker(s)
    ecologyOrder(s,'policy')
  }
  s.sugar=12
  s.protein=1
  return s
}
function until(s,test,limit=100){
  for(let i=0;i<limit*30&&!test();i++){step(s);tickHabitat(s)}
  assert.ok(test(),'Expected condition by '+s.time)
}
function first(s,t){
  const f=s.foods[3]
  until(s,()=>s.ecology.age===t)
  command(s,{type:'move',x:f.x,y:f.y})
  until(s,()=>f.seen)
  command(s,{type:'food',id:3})
  until(s,()=>s.ants[0].source===3&&s.ants[0].load)
}
const restore=s=>JSON.parse(JSON.stringify(s))

test('an initial drop stays ordinary even if the aphids replenish before the worker gets home',()=>{
  for(const kind of ['trail','guard','seed','fungus']){
    const early=garden(kind)
    first(early,18)
    assert.ok(!early.ecology.dew)
    const s=restore(early)
    until(s,()=>s.ecology.age===51)
    assert.equal(s.ants[0].career.delivered,1)
    assert.ok(s.ecology.rose.fresh)
    assert.equal(s.ecology.success,false)
    assert.match(ecologyView(s).detail,/Fresh drop ready/)
    command(s,{type:'food',id:3})
    until(s,()=>s.ants[0].roseDrop)
    assert.equal(s.ecology.success,false)
    assert.match(ecologyView(s).detail,/Fresh drop on the way/)
    const loaded=restore(s)
    until(loaded,()=>loaded.ecology.success)
    assert.equal(loaded.ants[0].career.delivered,2)
  }
})

test('a spider can take the fresh drop, leaving ordinary sugar without mastery',()=>{
  const s=garden()
  first(s,41)
  const a=s.ants[0]
  assert.equal(a.roseDrop,true)
  s.web={x:a.x,y:a.y,ready:s.time,last:s.time,ends:s.time+150,losses:0}
  stepWeb(s)
  assert.equal(a.load,null)
  assert.ok(!a.roseDrop)
  until(s,()=>s.ecology.age===90)
  assert.equal(s.ecology.success,false)
  assert.equal(a.career.delivered,0)
})

test('aphids can excrete a drop without a guard. A dry stem cannot turn into fruit',()=>{
  const s=garden('trail',false),stem=s.foods[3]
  stem.amount=0
  until(s,()=>stem.amount>0)
  assert.equal(stem.amount,1)
  assert.ok(!s.ecology.rose.fresh)
  assert.ok(!s.ecology.guarded)
  assert.ok(!s.ecology.success)
  stem.amount=0
  s.time=1801
  windfall(s)
  assert.equal(stem.amount,0)
})

test('a renewed drop earns credit only when the relay porter delivers it',()=>{
  const s=garden(),stem=s.foods[3]
  until(s,()=>s.ecology.rose?.fresh)
  Object.assign(stem,{seen:true,taught:true})
  worker(s)
  worker(s)
  assert.match(satelliteOrder(s,3),/picks fruit/)
  until(s,()=>s.satellite?.loads.some(x=>x.roseDrop))
  assert.ok(!s.ecology.success)
  assert.match(ecologyView(s).detail,/Fresh drop at relay/)
  const t=restore(s),porter=t.ants.find(a=>a.id===t.satellite.inner)
  until(t,()=>t.ecology.success)
  assert.ok(porter.career.delivered)
})
