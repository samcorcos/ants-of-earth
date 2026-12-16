import test from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,apply,advance,register,snapshot,migrate} from '../server/region.js'
import {spot,habitat} from '../server/habitat.js'

const restore=w=>migrate(JSON.parse(JSON.stringify(w)))
test('a restored AI-only field still settles its cargo and retires its worker',()=>{
  // Simulate an old active field on a server with only computer colonies.
  const w=createRegion(72),n=w.nodes[0],p=w.players[n.owner-1]
  assert.ok(w.players.every(p=>p.ai))
  const {local,i}=spot(w,n)
  const {x,y}=habitat(local.code).crops[1]
  apply(w,p,{type:'forage',to:n.id,ground:local.id,action:'move',x,y})
  const one=restore(w)
  advance(one,60)
  advance(w,13)
  const worker=w.grounds[local.id].workers[i]
  assert.equal(worker.earned,1)
  assert.equal(worker.away,false)
  advance(w,2)
  assert.equal(w.grounds[local.id].workers[i],null)
  advance(w,45)
  assert.deepEqual(restore(w),restore(one))
  assert.equal(w.grounds[local.id],undefined)
})

test('empty-world replay, private reports and the first landing match across restore',()=>{
  const day=createRegion(72)
  let parts=restore(day)
  advance(day,136)
  advance(parts,120)
  parts=restore(parts)
  advance(parts,16)
  assert.deepEqual(restore(day),restore(parts))
  for(const w of [day,parts]){
    const p=register(w)
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    const preview=snapshot(w,p,'home')
    const to=preview.me.landing?.id??preview.nodes.find(n=>!n.owner).id
    apply(w,p,{type:'found',to})
    advance(w,94)
  }
  assert.deepEqual(restore(day),restore(parts))
  assert.deepEqual(snapshot(day,day.players.at(-1),'home'),snapshot(parts,parts.players.at(-1),'home'))
})
