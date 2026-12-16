import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step,worker} from '../src/sim.js'
import {createLineage,lineageOrder} from '../src/lineage.js'
import {prepareHabitat} from '../src/ecology.js'
import {point,dist} from '../src/terrain.js'
import {guardPost,redLoss} from '../src/webs.js'
import {webHint} from '../src/mechanics/webs.view.js'
import {reservePause,explain} from '../src/reasons.js'
import {inspectorHTML} from '../src/roles.js'
import {groupOrder} from '../src/groups.js'
import {campaign,site} from '../src/campaign.js'
import {dump,load} from '../src/save.js'
import {broodClock,broodAlert} from '../src/brood-relief.js'

// Isolate the gate and silk position from the earned crossing. Only these
// unit cases place a web directly. The campaign replay waits for traffic.
function assign(s,w){
  const a=worker(s)
  Object.assign(a,point(w))
  command(s,{type:'role',id:a.id,role:'guard'})
  return a
}
function garden(){
  const s=createGame(3571893427,'oak',31598)
  prepareHabitat(s,'garden')
  s.web={x:1380.32,y:1156.16,source:17,born:0,ready:8,losses:0,clearing:0,last:0,ends:86}
  s.foods[0].seen=s.foods[17].seen=true
  command(s,{type:'food',id:0})
  const g=assign(s,s.web)
  return {s,g,b:s.ants[0],red:s.ants[1]}
}
const advance=(s,ticks)=>{for(let i=0;i<ticks;i++)step(s)}
const duty='Clearing silk'

test('one roving Guard holds contact and resumes an escort through a save',()=>{
  const {s,g,b}=garden(),other=assign(s,s.web)
  assert.equal(b.task,'forage')
  step(s)
  assert.equal(g.reason,duty)
  assert.equal(g.escortId,null)
  assert.equal(other.task,'escort')
  assert.equal(other.escortId,b.id)
  assert.equal(reservePause(s,g)?.label,duty)
  assert.match(explain(s,g),/helps Red/)
  const panel=inspectorHTML(s,g,(_key,label)=>label)
  assert.match(panel,/Guard · Clearing silk/)
  assert.equal(panel.match(/helps Red/g)?.length,1)
  assert.doesNotMatch(panel,/Awaiting a forager/)
  advance(s,65)
  assert.ok(s.web.clearing>=2)
  const copy=load(dump({s})).s
  assert.equal(copy.web.clearing,s.web.clearing)
  for(const game of [s,copy]){
    advance(game,110)
    assert.equal(game.web,null)
    assert.equal(game.spider.cleared,1)
    const actor=game.ants.find(a=>a.id===g.id)
    assert.equal(actor.task,'escort')
    assert.equal(actor.escortId,b.id)
    assert.equal(reservePause(game,actor),undefined)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(s)),JSON.parse(JSON.stringify(copy)))
})

test('escort danger, an injury or an urgent brood return takes precedence',()=>{
  const cases={
    alarm:({s})=>{s.foods[0].alarm=12},
    injured:({b})=>{b.health=.65},
    brood:({s,b})=>{Object.assign(b,{x:s.home.x+65,y:s.home.y,load:'protein',task:'home',
      job:'deposit',path:[point(s.home)],target:point(s.home)})},
    raid:({s})=>{s.incursion={entry:point(s.home),ends:20}},
    moving:({s})=>{
      const crew=['queen','brood','brood'].map(inspecting=>Object.assign(worker(s),{auto:false,inspecting}))
      s.searchNest={step:'escort',ids:crew.map(a=>a.id),start:0,goal:point(s.foods[0])}
    },
    red:({g,red})=>{Object.assign(red,{x:g.x+210,y:g.y,auto:false,visible:true})}
  }
  for(const [caseName,alter] of Object.entries(cases)){
    const state=garden(),{s,b,g}=state
    alter(state)
    step(s)
    assert.equal(g.task,'escort',caseName)
    assert.equal(g.escortId,b.id,caseName)
  }
  const {s,g,b}=garden()
  step(s)
  assert.equal(g.reason,duty)
  b.health=.65
  advance(s,14)
  assert.equal(g.task,'escort','a later injury interrupts the hold')
})

test('an actual brood relief alert leaves the first outbound protein escort in place',()=>{
  const {s,g,b}=garden()
  const w=campaign(createGame(42)),n=site(w,'garden')
  w.unlocked=true
  Object.assign(n,{owner:'us',sim:s})
  broodClock(w,n)
  w.time=90
  w.tick=2700
  assert.equal(broodAlert(w,n)?.kind,'brood')
  s.foods[1].seen=true
  command(s,{type:'food',id:1})
  assert.equal(s.foods[b.source].kind,'protein')
  step(s)
  assert.equal(g.task,'escort')
  assert.equal(g.escortId,b.id)
})

test('no stop on distant silk or a rival approach, and no reaction to unseen Red orders',()=>{
  const {s,g,red,b}=garden()
  const expected=guardPost(s,g,b)
  assert.equal(expected.label,duty)
  Object.assign(red,{visible:false,x:g.x+35,y:g.y,task:'forage',source:17})
  assert.equal(guardPost(s,g,b),expected)
  Object.assign(s.foods[b.source],{seen:false,kind:'protein',alarm:s.time+35})
  assert.equal(guardPost(s,g,b),expected)
  const original=point(s.web)
  g.x+=91
  assert.equal(guardPost(s,g,b),undefined)
  Object.assign(g,point(s.rival))
  Object.assign(s.web,point(s.rival))
  assert.equal(guardPost(s,g,b),undefined)
  s.shaft=original
  s.home.x-=500
  Object.assign(g,original)
  Object.assign(s.web,original)
  assert.equal(guardPost(s,g,b),expected)
})

test('a hand order, sister call, crew assignment or named tree patrol keeps its worker',()=>{
  const {s,g,b}=garden()
  step(s)
  assert.equal(g.reason,duty)
  command(s,{type:'help'})
  assert.equal(g.task,'assist')
  assert.ok(dist(g.target,b)<1)
  command(s,{type:'switch',id:g.id})
  command(s,{type:'move',...point(s.home)})
  step(s)
  assert.ok(!g.auto&&g.task==='move')
  const crew=garden()
  groupOrder(crew.s,'rally')
  assert.ok(crew.s.group.members.some(m=>m.id===crew.g.id))
  assert.equal(guardPost(crew.s,crew.g,crew.b),undefined)
  const tree=garden()
  tree.s.lineage=createLineage('guard',42)
  tree.s.foods[0].taught=true
  assert.match(lineageOrder(tree.s,'wood-0'),/Peach/)
  tree.g.health=.3
  lineageOrder(tree.s,'wood-relief')
  step(tree.s)
  assert.match(tree.g.reason,/Returning to rest/)
  assert.notEqual(tree.g.reason,duty)
  assert.ok(tree.s.wood?.id===tree.g.id)
})

test('manual contact, a retreat or a load never recruits another Guard to stand still',()=>{
  const {s,g,b}=garden()
  Object.assign(b,{...point(s.web),auto:false,task:'idle'})
  assert.equal(guardPost(s,g),undefined)
  b.inside=true
  assert.equal(guardPost(s,g)?.label,duty)
  for(const fields of [{load:'sugar'},{task:'flee'},{inside:true},{errand:'marker'},{role:'general'},{auto:false}]){
    assert.equal(guardPost(s,{...g,...fields}),undefined)
  }
})

test('a witnessed snag yields to a visible approach without guessing the rival assignment',()=>{
  const {s,b,red}=garden(),w=s.web
  s.time=12
  Object.assign(w,{losses:1,ready:28,strike:10})
  s.events.push({time:10,text:redLoss})
  Object.assign(b,point(w),{task:'idle',moving:false,auto:false})
  Object.assign(red,{x:b.x-240,y:b.y,moving:true,angle:0,visible:true,inside:false})
  const cue=()=>webHint(s)[1]
  assert.match(cue(),/heading toward you/)
  Object.assign(red,{target:point(s.home),source:3,task:'scout'})
  assert.match(cue(),/heading toward you/)
  const f=s.foods[w.source]
  Object.assign(f,{x:b.x+70,y:b.y,amount:4,seen:true})
  assert.match(cue(),/risk a pickup/)
  assert.equal(webHint(s)[2],'orders')
  f.seen=false
  assert.doesNotMatch(cue(),/pickup/)
  for(const change of [{visible:false},{moving:false},{angle:Math.PI},{inside:true},{visiting:true}]){
    const old={...red}
    Object.assign(red,change)
    assert.doesNotMatch(cue(),/heading toward you/)
    Object.assign(red,old)
  }
  b.x+=400
  red.x+=400
  assert.doesNotMatch(cue(),/heading toward you/)
  b.x-=400
  red.x-=400
  b.auto=true
  assert.doesNotMatch(cue(),/heading toward you/)
  b.auto=false
  s.events=[]
  assert.doesNotMatch(cue(),/heading toward you/)
})
