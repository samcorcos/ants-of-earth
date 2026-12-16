import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign} from '../src/campaign.js'
import {groupOrder,groupHTML,stepGroup} from '../src/groups.js'
import {openingOrder} from '../src/opening.js'
import {command,createGame,step,worker} from '../src/sim.js'

// Take a real loss on one route while a second worker begins a different
// assignment. A retry promises a free escort. A direct field order can
// deliberately replace a shift.
function crossing(){
  const s=createGame(42),[a,red,other]=s.ants
  campaign(s)
  const carrier=worker(s),f=s.foods[3]
  s.foods[0].seen=f.seen=true
  Object.assign(a,{x:f.x,y:f.y,source:f.id,load:'sugar'})
  Object.assign(red,{x:f.x+10,y:f.y,auto:false,task:'idle',load:'protein'})
  other.auto=false
  openingOrder(s,'carrier-'+carrier.id+'-0',command)
  for(let i=0;i<6;i++){step(s);stepGroup(s)}
  assert.equal(s.clash.ours,s.clash.theirs)
  assert.equal(carrier.task,'forage')
  assert.ok(s.opening.active)
  return {s,carrier}
}

test('regroup cannot end the short shift it treats as unavailable',()=>{
  const {s,carrier}=crossing()
  assert.doesNotMatch(groupHTML(s),/group:retry/)
  assert.match(groupOrder(s,'retry'),/Wait for a free escort/)
  assert.ok(s.opening.active)
  const spare=worker(s)
  assert.match(groupHTML(s),/group:retry/)
  groupOrder(s,'retry')
  assert.deepEqual(s.group.members.map(m=>m.id),[spare.id])
  assert.ok(s.opening.active)
  assert.equal(carrier.role,'carrier')
  assert.equal(carrier.source,0)
})

test('a deliberate follow order can still replace the short shift',()=>{
  const {s,carrier}=crossing()
  groupOrder(s,'follow')
  assert.equal(s.opening.active,false)
  assert.equal(s.group.members[0].id,carrier.id)
  assert.equal(s.group.members[0].role,'general')
})
