import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seedRace} from '../src/frontier-flight.js'

const seed={x:712,y:205,ready:0}
const ledge={x:712,y:107}
const trip=(owner,end,to=seed)=>({owner,away:true,leg:{end,to}})
function view(){
  return {tick:63,i:0,f:{
    workers:[{...trip(1,66),steps:[ledge]},trip(2,66),null],
    crops:[{x:450,y:195,ready:0},{x:190,y:205,ready:0},{...seed}]
  }}
}

test('a seed contest needs two actual approaches to a visible collectible cache',()=>{
  const v=view()
  assert.equal(seedRace(v),'East seed · You in 3s · Rival in 3s. Tied approach. Pickup priority rotates.')
  for(const change of [
    a=>{a.away=false},a=>{a.load=3},a=>{a.leg=null},a=>{a.leg.end=63},
    a=>{a.leg.to=ledge},a=>{a.leg.blocked=true},a=>{a.leg.wait=true}
  ]){
    for(let i=0;i<2;i++){
      const next=view()
      change(next.f.workers[i])
      assert.equal(seedRace(next),undefined)
    }
  }
  for(const change of [
    f=>{f.workers[0].returning=true},
    f=>{f.workers[1].owner=1},
    f=>{f.crops[2].ready=67},
    f=>{f.crops[2].until=70},
    f=>{f.workers[1].leg.to=f.crops[1]},
    f=>{for(const a of f.workers.slice(0,2))a.leg.to=f.crops[0]}
  ]){
    const next=view()
    change(next.f)
    assert.equal(seedRace(next),undefined)
  }
})

test('only the nearest public approach matters, including old fractional destinations',()=>{
  const v=view(),f=v.f
  f.workers[2]=trip(3,64,{x:712.5,y:205.3})
  assert.match(seedRace(v),/Rival in 1s\. Home calls her back.*Teach keeps a detour/)
  f.workers[0].auto=true
  assert.match(seedRace(v),/Recall stops repeats/)
  for(const a of f.workers.slice(1))for(const k of ['route','queue','auto','report','returning','cohort','steps']){
    Object.defineProperty(a,k,{get(){throw new Error('Private worker information read')}})
  }
  f.crops[2].ready=65
  assert.equal(seedRace(v),undefined)
  f.workers[2].leg.to=ledge
  assert.match(seedRace(v),/Tied approach/)
  f.workers[1].leg.end=67
  assert.match(seedRace(v),/Rival in 4s\. First pickup/)
  f.workers[0].leg.to=f.workers[1].leg.to=f.crops[1]
  assert.match(seedRace(v),/^West seed/)
})
