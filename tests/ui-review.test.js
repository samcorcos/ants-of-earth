import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign} from '../src/campaign.js'
import {mature} from './mature.js'
import {ordersHTML} from '../src/orders.js'
import {openingHTML} from '../src/opening.js'
import {trafficHTML} from '../src/traffic.js'

const fixture=mature().s
campaign(fixture)

test('a lone sugar source surfaces after any focus without changing patch numbers',()=>{
  const s=structuredClone(fixture)
  const fruit=s.foods.findLast(f=>f.kind==='sugar')
  for(const f of s.foods){
    f.seen=f===fruit||f.kind==='protein'
    f.amount=3
  }
  const patches=structuredClone(s.foods)
  const rows=()=>Array.from(ordersHTML(s,()=>'').matchAll(/data-site="(\d+)"/g),m=>Number(m[1]))
  s.focus=-1
  assert.equal(rows()[0],fruit.id)
  assert.match(ordersHTML(s,()=>''),/Only known sugar/)
  const prey=s.foods.findLast(f=>f.kind==='protein')
  s.focus=prey.id
  assert.deepEqual(rows().slice(0,2),[prey.id,fruit.id])
  assert.deepEqual(s.foods,patches)
  s.foods.find(f=>f!==fruit&&f.kind==='sugar').seen=true
  assert.doesNotMatch(ordersHTML(s,()=>''),/Only known sugar/)
})

test('mature Orders keeps old reports accessible while foregrounding active work',()=>{
  const s=structuredClone(fixture)
  assert.match(openingHTML(s),/<details><summary>Assign a two-minute shift/)
  s.opening={number:2,role:'scout',start:s.time,active:true,finds:1}
  assert.doesNotMatch(openingHTML(s),/<details>/)
  Object.assign(s.opening,{active:false,ended:s.time,sugarBefore:s.sugar,reason:'Shift complete',fed:2})
  assert.doesNotMatch(openingHTML(s),/<details>/)
  s.time+=46
  assert.match(openingHTML(s),/<details><summary>Last shift report.*Shift complete/)
  s.queue={last:s.time,peak:3,delay:.5,active:0,cause:'Narrow trail'}
  assert.match(trafficHTML(s),/<details><summary>Traffic cleared.*Narrow trail/)
  s.queue.active=1
  assert.doesNotMatch(trafficHTML(s),/<details>/)
  assert.match(trafficHTML(s),/yielding now/)
})
