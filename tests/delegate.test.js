import test from 'node:test'
import assert from 'node:assert/strict'
import {recordHistory} from '../src/history.js'
import {campaign,site,order,visit,advance} from '../src/campaign.js'
import {prepareHabitat} from '../src/ecology.js'
import {command,createGame,worker,step} from '../src/sim.js'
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
test('new care survives a save and keeps the same dispatch clock during visits',()=>{
  const w=yard(),n=site(w,'creek')
  order(w,'delegate',n.id)
  tick(w)
  const restored=JSON.parse(JSON.stringify(w)),m=site(restored,'creek')
  const previous=structuredClone(m.sim.care)
  assert.match(caretakerHTML(restored,m),/Delegated care/)
  visit(restored,'creek')
  tick(restored,m)
  assert.deepEqual(m.sim.care,previous)
  assert.equal(m.sim.reserve,32)
  order(restored,'delegate','creek')
  assert.equal(m.sim.care.active,false)
  assert.equal(m.sim.reserve,undefined)
})

test('older saves retain away-only care until the player opts in again',()=>{
  const w=yard(),n=site(w,'creek')
  tick(w)
  assert.equal(n.sim.care,undefined)
  assert.match(delegateHTML(w,n),/Delegate care/)
  n.delegated=true
  tick(w)
  assert.match(delegateHTML(w,n),/only while away/)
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

test('care leaves a manual trip, a Repeat worker and an existing queued feed alone',()=>{
  const w=yard(),n=site(w,'creek'),s=n.sim
  visit(w,n.id)
  order(w,'delegate',n.id)
  s.foods[0].seen=true
  const [a,b]=s.ants.filter(a=>!a.rival)
  command(s,{type:'repeat',id:0})
  command(s,{type:'switch',id:b.id})
  command(s,{type:'move',x:1000,y:1200})
  const before=structuredClone([a,b])
  tick(w)
  assert.deepEqual([a,b],before)
  assert.equal(s.player,b.id)
  assert.ok(!b.auto&&a.haul)
  const fresh=yard(),c=site(fresh,'creek').sim
  visit(fresh,'creek')
  order(fresh,'delegate','creek')
  c.ants[0].load='sugar'
  c.protein=1
  command(c,{type:'feed'})
  tick(fresh)
  assert.equal(c.ants[0].afterDrop.type,'feed')
  assert.ok(!c.ants.some(a=>a.job==='feed'||a.task==='feed'))
})

test('focus and a short pantry block weather spending until both clear',()=>{
  const w=yard(),n=site(w,'creek'),s=n.sim
  prepareHabitat(s,'creek')
  visit(w,n.id)
  s.ecology.age=85
  s.foods[0].seen=true
  command(s,{type:'assign',id:0})
  order(w,'delegate',n.id)
  tick(w)
  assert.equal(s.sugar,10)
  assert.equal(s.reserve,undefined)
  command(s,{type:'assign',id:-1})
  s.sugar=6 // two sugar on a dam would leave under 50 seconds of food
  w.time+=9
  tick(w)
  assert.equal(s.sugar,6)
  assert.equal(s.ecology.secured,false)
  s.sugar=10
  w.time+=9
  tick(w)
  assert.equal(s.sugar,8)
  assert.ok(s.ecology.secured)
})


test('watching a hot granary cannot change when the heat challenge samples its pantry',()=>{
  const w=campaign(createGame(42),'seed'),s=site(w).sim
  for(let i=0;i<7;i++)worker(s)
  const house=site(w,'house')
  Object.assign(house,{owner:'us',sim:site(campaign(createGame(73),'seed')).sim})
  Object.assign(s,{time:450,tick:450*30,heat:1,sugar:6})
  Object.assign(s.history,{holding:true,wasHot:true})
  s.lineage.economy.reserve=5
  command(s,{type:'auto'})
  order(w,'defend','home')
  assert.equal(s.sugar,2)
  const remote=structuredClone(w)
  visit(remote,'house')
  for(const world of [w,remote]){
    const here=site(world).sim
    step(here)
    recordHistory(here)
    advance(world,1/30)
    const granary=site(world,'home').sim
    assert.equal(granary.sugar,6)
    assert.equal(granary.history.holding,false)
  }
  assert.deepEqual(site(remote,'home').sim.history,s.history)
})
