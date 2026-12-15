import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,createRegion,snapshot,register,migrate} from '../server/region.js'

function qualify(w) {
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    apply(w,p,{type:'yard',action})
  return p
}

function settle(w,p) {
  const s=snapshot(w,p,'home')
  const to=s.me.landing?.id??w.nodes.find(n=>!n.owner).id
  apply(w,p,{type:'found',to})
  return to
}

test('growth requires both population and pressure. New land connects to existing ports without reassigning IDs.',()=>{
  const w=createRegion()
  const residents=Array.from({length:146},()=>qualify(w))
  assert.equal(w.regions.length,16)
  for(let i=0;i<144;i++)settle(w,residents[i])
  assert.equal(w.nodes.length,192)
  const old=w.nodes.map(n=>({id:n.id,name:n.name,region:n.region,owner:n.owner,links:n.links.slice()}))
  const site=settle(w,residents[144])
  assert.equal(w.nodes.length,204)
  assert.equal(w.regions[16].name,'Oaxaca')
  assert.equal(w.regions[16].links.length,2)
  for(const before of old) {
    const n=w.nodes[before.id-1]
    assert.equal(n.name,before.name)
    assert.equal(n.region,before.region)
    assert.equal(n.owner,n.id===site?residents[144].id:before.owner)
    assert.ok(before.links.every(id=>n.links.includes(id)))
  }
  const p=residents[145],candidate=snapshot(w,p,0).me.landing
  assert.ok(candidate.expand)
  const local=snapshot(w,p,candidate.region)
  assert.ok(local.nodes.some(n=>n.id===candidate.id && !n.owner))
  const target=settle(w,p)
  assert.equal(target,candidate.id)
  assert.equal(snapshot(w,p,'home').me.landing,undefined)
  assert.throws(()=>apply(w,qualify(w),{type:'found',to:target}),/occupied/)
})

test('256 profiles retain a connected, bounded geography after sustained settlement and saved replay',()=>{
  const w=createRegion(71)
  for(let i=0;i<256;i++) {
    const p=qualify(w)
    settle(w,p)
    apply(w,p,{type:'outpost',enabled:true})
    if((i+1)%8===0)advance(w,120)
  }
  const old=migrate(JSON.parse(JSON.stringify(w)))
  advance(w,1200)
  for(let i=0;i<20;i++) advance(old,60)
  assert.deepEqual(JSON.parse(JSON.stringify(w)),JSON.parse(JSON.stringify(old)))
  assert.ok(w.regions.length>16 && w.regions.length<=48)
  assert.ok(w.nodes.length<=2*w.players.length+6)
  assert.ok(w.nodes.some(n=>!n.owner))
  const reached=new Set([1])
  for(const id of reached) {
    const n=w.nodes[id-1]
    for(const other of n.links) {
      reached.add(other)
      const to=w.nodes[other-1]
      assert.ok(to.links.includes(id))
      if(to.region!==n.region) assert.ok(w.regions[n.region].links.includes(to.region))
    }
  }
  assert.equal(reached.size,w.nodes.length)
  for(const r of w.regions) for(const id of r.links) {
    assert.ok(w.regions[id].links.includes(r.id))
  }
})

test('a legacy seed bank remains reachable when the next district opens',()=>{
  const w=createRegion()
  const n={id:193,name:'Seed bank 181',region:0,x:8,y:8,yield:1,owner:0,guard:0,links:[1,2]}
  w.nodes.push(n)
  for(const id of n.links) w.nodes[id-1].links.push(n.id)
  for(let i=0;i<149;i++)settle(w,qualify(w))
  assert.equal(w.nodes[192],n)
  assert.equal(w.nodes[193].region,16)
  assert.equal(w.regions[16].name,'Oaxaca')
  assert.ok(n.links.every(id=>w.nodes[id-1].links.includes(n.id)))
})

test('a marked raider passes up a lone capture but challenges linked territory',()=>{
  const w=createRegion()
  for(let i=0;i<150;i++) {
    const p=qualify(w)
    apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
  }
  let loneRaid=false,linkedClaim=false
  for(let i=0;i<60;i++) {
    const departed=new Set(w.routes)
    advance(w,30)
    const view=snapshot(w,w.players.at(-1))
    for(const r of w.routes) {
      if(departed.has(r) || !view.players.find(p=>p.id===r.owner)?.raider) continue
      const n=w.nodes[r.to-1]
      if(!n.owner || n.owner===r.owner) continue
      const linked=n.links.some(id=>w.nodes[id-1].owner===n.owner)
      if(r.type==='claim') {
        assert.ok(linked)
        linkedClaim=true
      }
      if(!linked && r.type==='raid' && n.guard<5) loneRaid=true
    }
  }
  assert.ok(loneRaid && linkedClaim)
})
