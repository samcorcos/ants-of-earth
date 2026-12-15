import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker} from '../src/sim.js'
import {createLineage,lineageHTML,lineageOrder} from '../src/lineage.js'
import {pantryPath} from '../src/tunnels.js'
import {cropReceipt,cropPause} from '../src/crop.js'

function pantry(){
  const s=createGame(42)
  s.lineage=createLineage('guard')
  const a=s.ants[0],b=worker(s)
  const bin=pantryPath.at(-1)
  for(const ant of [a,b]){
    Object.assign(ant,{auto:true,inside:true,ux:bin.x,uy:bin.y,source:0,load:'sugar'})
  }
  s.focus=0
  s.sugar=12
  lineageOrder(s,'wood-crop')
  return {s,a,b}
}
test('wood Focus can pause on contact with a full sister in the pantry',()=>{
  const {s,a,b}=pantry()
  b.ux+=80
  cropReceipt(s,a)
  assert.equal(s.crop.contacts,0)
  b.ux-=80
  b.load=null
  cropReceipt(s,a)
  assert.equal(s.crop.contacts,0)
  b.load='sugar'
  cropReceipt(s,b)
  b.load=null
  cropReceipt(s,a)
  assert.equal(s.sugar,12)
  assert.equal(s.crop.contacts,2)
  assert.match(lineageHTML(s),/Worker 1 met #2/)
  const loaded=JSON.parse(JSON.stringify(s))
  assert.ok(cropPause(loaded,loaded.ants[0]))
  loaded.time+=90
  assert.ok(!cropPause(loaded,loaded.ants[0]))
  s.sugar--
  assert.ok(!cropPause(s,a))
  lineageOrder(s,'wood-crop')
  assert.equal(b.tasted,undefined)
  assert.equal(s.crop,undefined)
})
test('a different focus, explicit work or a low pantry preserves the trip',()=>{
  for(const change of [
    ({s})=>s.reserve=32,
    ({s})=>s.focus=1,
    ({s})=>s.pledge={state:'packing'},
    ({a})=>a.haul={source:0},
    ({a})=>a.auto=false,
    ({a})=>a.errand=true,
    ({a})=>a.load='protein',
    ({b})=>b.visiting=true,
    ({b})=>b.rival=true
  ]){
    const fixture=pantry()
    change(fixture)
    cropReceipt(fixture.s,fixture.a)
    assert.equal(fixture.s.crop.contacts,0)
  }
})
test('other species do not acquire a wood ant setting',()=>{
  for(const kind of ['seed','trail','fungus']){
    const s=createGame(42)
    s.lineage=createLineage(kind)
    lineageOrder(s,'wood-crop')
    assert.equal(s.crop,undefined)
    assert.doesNotMatch(lineageHTML(s),/Full crops/)
  }
})
