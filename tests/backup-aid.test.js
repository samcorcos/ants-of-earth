import test from 'node:test'
import assert from 'node:assert/strict'
import {pantryHTML,pantryOrder} from '../src/pantry.js'
import {interruption,warningHTML} from '../src/backup-aid.js'
import {reliefStep} from '../src/relief.js'

function drought(){
  const nodes=['home','garden','house','creek','desert','forest','coast'].map(id=>({
    id,name:id,owner:'us',sim:{time:700,sugar:27,energy:0,
      ants:Array.from({length:7},(_,id)=>({id})),lineage:{recognition:100},
      foods:[{id:0,name:'Plum',amount:0}]}
  }))
  const w={nodes,active:'creek',time:4550,tick:4550*30,bypass:['forest','desert'],trips:[],log:[],climateStart:4500}
  nodes[3].sim.pledge={to:'desert',source:0,kind:'sugar',needed:6,packed:2,state:'dry'}
  return w
}

test('a failing pledge reveals competing backup routes before peak without sending free aid',()=>{
  let w=drought()
  const initial=structuredClone(w)
  const text=pantryHTML(w)
  assert.match(text,/Peak in 310s.*Plum #1 ran dry · 2\/6 packed/)
  assert.match(text,/garden · 27 stored · 6 in 50s/)
  assert.match(text,/forest · 27 stored · 6 in 25s/)
  assert.deepEqual(w,initial)
  const start='pantries:backup:desert:garden'
  pantryOrder(w,start)
  w=JSON.parse(JSON.stringify(w))
  assert.equal(w.nodes[1].respond,true)
  assert.equal(w.active,'creek')
  assert.equal(w.trips.length,0)
  assert.equal(w.nodes[1].sim.sugar,27)
  assert.equal(w.nodes[3].sim.pledge.packed,2)
  assert.match(pantryOrder(w,start),/changed/)
  assert.equal(w.nodes[1].respond,true)
  w.nodes[4].sim.sugar=1
  reliefStep(w,(_,a,n,kind,time)=>w.trips.push([a.id,n.id,kind,time]))
  assert.deepEqual(w.trips,[['garden','desert','supply',50]])
  assert.equal(w.nodes[1].sim.sugar,21)
  pantryOrder(w,'pantries:unback:desert:garden')
  assert.equal(w.nodes[1].respond,false)
})

test('backups respect dedicated supply, hidden weather and expired interruptions',()=>{
  const w=drought(),key='pantries:backup:desert:garden'
  w.nodes[1].aid='house'
  assert.doesNotMatch(warningHTML(w),/pantries:backup:desert:garden/)
  assert.match(pantryOrder(w,key),/changed/)
  assert.equal(w.nodes[1].aid,'house')
  w.nodes[3].sim.pledge.state='transit'
  assert.equal(interruption(w),undefined)
  w.nodes[3].sim.pledge.state='reserve'
  assert.match(warningHTML(w),/six-sugar reserve/)
  w.tick=5500*30
  w.time=5500
  assert.equal(interruption(w),undefined)
})
