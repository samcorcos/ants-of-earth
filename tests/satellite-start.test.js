import test from 'node:test'
import assert from 'node:assert/strict'
import {windows,windowGrid,nearWindow} from '../src/cover.js'
import {patchRoutes} from '../src/patch-routes.js'
import {parkAnchor,green} from '../src/park.js'
import {createGame,step,command} from '../src/sim.js'
import {placeName} from '../src/place.js'

test('the selectable Fair Oaks windows round-trip coordinates, field and Atlas without water',()=>{
  const all=windows()
  assert.equal(all.length,771)
  assert.equal(new Set(all.map(x=>x.seed)).size,all.length)
  let faster=0
  for(const p of all){
    assert.deepEqual(parkAnchor(1150,1200,p.seed),[p.x,p.y])
    assert.deepEqual(nearWindow(p.x,p.y),p)
    assert.match(placeName(p.seed),/^Fair Oaks/)
    for(const [j,row] of windowGrid(p.seed).entries())for(const [i,n] of row.entries()){
      assert.ok(Number.isFinite(n))
      assert.equal(green(1150+i*80,1120+j*80,p.seed),n)
    }
    const r=patchRoutes(p.seed)
    assert.ok(r.direct>0&&r.direct<90&&r.detour>0&&r.detour<100)
    if(r.direct>r.detour)faster++
  }
  assert.equal(faster,110)
})

function walk(seed,start,rim){
  let s=createGame(seed,'park')
  for(let i=0;i<start*30;i++)step(s)
  command(s,{type:'trail',id:0,points:rim?patchRoutes(seed).way:[]})
  command(s,{type:'food',id:0})
  for(let i=0;i<2400&&!s.stats.delivered;i++){
    step(s)
    if(i===200)s=JSON.parse(JSON.stringify(s))
  }
  assert.equal(s.stats.delivered,1)
  return Number((s.time-start).toFixed(2))
}
test('same load changes fastest trail across neighborhoods, then across light conditions',()=>{
  for(const [seed,t,sign] of [[1800001334,0,1],[1800001479,0,-1],[1800001334,60,-1]]){
    const direct=walk(seed,t,false),detour=walk(seed,t,true)
    console.log({seed,t,direct,detour})
    assert.ok(sign*(direct-detour)>(t===0?12:2))
  }
})
