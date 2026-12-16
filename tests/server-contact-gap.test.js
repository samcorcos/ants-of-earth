import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,createRegion,register,snapshot} from '../server/region.js'

// A synthetic client loses Fern hollow while its expedition is in transit.
// Sable is still carrying fruit back from a genuine contested harvest.
function lastNest(type,to){
  const w=createRegion(45),p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to:11})
  advance(w,15)
  apply(w,w.players[1],{type:'claim',from:12,to:11})
  advance(w,2)
  apply(w,p,{type,from:11,to})
  advance(w,9)
  assert.equal(w.tick,26)
  assert.equal(w.nodes.some(n=>n.owner===p.id),false)
  assert.equal(w.routes[0].type,type)
  assert.equal(w.grounds[3].workers[5].load,1)
  const restored=JSON.parse(JSON.stringify(w))
  // Starting the second slice after any new owner is present gives an
  // independent reference for the one long step through the loss.
  advance(w,4)
  advance(w,60)
  advance(restored,64)
  assert.equal(JSON.stringify(restored),JSON.stringify(w))
  assert.deepEqual(snapshot(restored,restored.players[p.id-1],'home'),snapshot(w,p,'home'))
  return {w,p}
}

test('an orphaned claim reopens contact before the next harvest',()=>{
  const {w,p}=lastNest('claim',7)
  assert.equal(w.nodes[6].owner,p.id)
  const workers=w.grounds[3].workers.filter(Boolean)
  assert.deepEqual(workers.map(a=>[a.site,a.leg.start]),[[11,90],[12,90]])
  assert.deepEqual([w.nodes[10].guard,w.nodes[11].guard],[6,11])
})

test('a last raid leaves no resident but the loaded worker still finishes',()=>{
  const {w,p}=lastNest('raid',12)
  assert.equal(w.nodes.some(n=>n.owner===p.id),false)
  assert.equal(w.grounds[3],undefined)
  assert.equal(w.nodes[10].owner,2)
  assert.equal(p.milestones.defeat.tick,26)
})
