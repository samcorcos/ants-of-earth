import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,order,visit} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {caretakerStep,delegateHTML,caretakerHTML} from '../src/caretaker.js'
function yard(){
  const w=campaign(createGame()),n=site(w,'creek'),s=site(campaign(createGame(73))).sim
  w.unlocked=true
  Object.assign(n,{owner:'us',sim:s})
  for(let i=0;i<6;i++)worker(s)
  s.sugar=10
  return w
}
const tick=(w,n=site(w,'creek'))=>caretakerStep(w,n,()=>{})
test('delegation can start remotely, survive a save and yield to a personal visit',()=>{
  const w=yard(),n=site(w,'creek')
  tick(w)
  assert.equal(n.sim.care,undefined)
  assert.match(delegateHTML(w,n),/Delegate care/)
  order(w,'delegate',n.id)
  tick(w)
  assert.equal(n.sim.reserve,32)
  const copy=JSON.parse(JSON.stringify(w)),m=site(copy,'creek')
  assert.match(caretakerHTML(copy,m),/While you are away/)
  visit(copy,'creek')
  assert.equal(m.sim.reserve,undefined)
  assert.equal(m.sim.care.active,false)
  tick(copy,m)
  assert.equal(m.sim.care.active,false)
  visit(copy,'home')
  tick(copy,m)
  assert.equal(m.sim.care.active,true)
  order(copy,'delegate','creek')
  assert.equal(m.sim.care.active,false)
  assert.equal(m.sim.reserve,undefined)
  assert.equal(m.owner,'us')
})
test('care respects a player reserve and cannot be toggled on a released branch',()=>{
  const w=yard(),n=site(w,'creek')
  n.sim.reserve=12
  order(w,'delegate','creek')
  tick(w)
  assert.equal(n.sim.reserve,12)
  order(w,'split','creek')
  assert.equal(n.delegated,undefined)
  assert.equal(n.sim.care.active,false)
  tick(w)
  assert.equal(n.sim.care.delegated,false)
  assert.match(caretakerHTML(w,n),/Independent decisions/)
  assert.equal(delegateHTML(w,n),'')
  order(w,'delegate','creek')
  assert.equal(n.delegated,undefined)
  assert.equal(n.sim.reserve,12)
})
