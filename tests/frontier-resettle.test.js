import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createRegion,register,snapshot} from '../server/region.js'
import {cropName,gateGroups,habitat,ordinary,spot} from '../server/habitat.js'
import {recoveryGround} from '../src/frontier-resettle.js'

test('the public entrances reproduce each ordinary field without a resident’s worker data',()=>{
  const w=createRegion(42),p=register(w)
  for(const r of w.regions){
    const s=snapshot(w,p,r.id)
    const nodes=s.nodes.filter(n=>n.region===r.id)
    const grouped=gateGroups(nodes)
    for(const n of nodes){
      const g=grouped.find(g=>g.sites.includes(n.id))
      if(!ordinary(n)){assert.equal(g,undefined);continue}
      const {local}=spot(w,w.nodes[n.id-1])
      assert.deepEqual(g,{id:local.id,sites:local.sites})
      assert.equal(cropName(r.climate),habitat(local.code).crops[0].name)
    }
  }
})

test('extra gates cannot move an old entrance or join a crowded field',()=>{
  const fake=Array.from({length:13},(_,i)=>({id:900+i,x:12,region:2}))
  const groups=gateGroups(fake)
  assert.deepEqual(groups.map(g=>g.sites.length),[6,6,1])
  assert.deepEqual(groups[0],gateGroups(fake.slice(0,6))[0])
})

function fixture(){
  const w=createRegion(42),s=snapshot(w,register(w),9)
  const at=id=>s.nodes.find(n=>n.id===id)
  // Public UI fixture. The day experiment earns both offers in full.
  s.me.grants=[111,120].map((id,i)=>{
    at(id).owner=20+i
    return {id,host:20+i}
  })
  Object.defineProperty(s,'grounds',{get(){throw Error('read a worker')}})
  for(const n of s.nodes)Object.defineProperty(n,'guard',{get(){throw Error('read a guard')}})
  return {s,at}
}

test('show the crop two offers share, then compare the actual public player before other offers',()=>{
  const {s,at}=fixture()
  assert.match(recoveryGround(s,at(120)),/Share the seed head with Azores Pool/)
  at(113).owner=999
  s.players.push({id:999,name:'Public neighbor'})
  assert.match(recoveryGround(s,at(120)),/separate patch from Azores Verge/)
  at(111).owner=999
  s.me.grants.shift()
  assert.match(recoveryGround(s,at(120)),/Share the seed head with Azores Pool/)
})

test('do not compare incomplete regions, changed grants, remote entrances or the only offer',()=>{
  for(const change of [
    (s,at)=>{s.region=2},
    (s,at)=>{at(120).owner=0},
    (s,at)=>{s.nodes=s.nodes.filter(n=>n.id!==112)},
    s=>{s.me.grants.shift()},
    s=>{s.me.grants.pop()},
    s=>{delete s.me.grants}
  ]){
    const {s,at}=fixture()
    change(s,at)
    assert.equal(recoveryGround(s,at(120)),undefined)
  }
})
