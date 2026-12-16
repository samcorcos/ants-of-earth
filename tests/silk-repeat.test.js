import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step,worker} from '../src/sim.js'
import {recruitOrder} from '../src/recruit.js'
import {createLineage,species} from '../src/lineage.js'
import {prepareHabitat} from '../src/ecology.js'
import {dump,load} from '../src/save.js'
import {point} from '../src/terrain.js'
import {avoidsSilk,stepWeb,webRisk} from '../src/webs.js'
import {webHint,webHTML} from '../src/mechanics/webs.view.js'
import {routeReport} from '../src/haul.js'
import {planRoute} from '../src/trail.js'

// Isolate the shared Peach and Plum crossing from rose-spillover.js.
// The warning and the new job must concern the actual worker and load.
const marker={x:1240,y:1020}
function crossing(){
  const s=createGame(3571893427,'oak',31598)
  prepareHabitat(s,'garden')
  for(const a of s.ants)if(a.rival)a.auto=false
  s.sugar=4
  s.protein=8
  s.foods[17].seen=true
  s.web={x:1380.32,y:1156.16,source:17,born:0,ready:0,last:0,ends:86,losses:0,clearing:0}
  command(s,{type:'repeat',id:17})
  const a=s.ants[0]
  assert.equal(a.haul.source,17)
  Object.assign(a,point(s.web),{task:'home',load:'sugar',job:'deposit',
    path:[point(s.home)],target:point(s.home)})
  return s
}
function ready(){
  const s=crossing()
  stepWeb(s)
  Object.assign(s.ants[0],point(s.home),{role:'carrier',task:'idle',path:[],target:null,wait:0,source:-1})
  return s
}

test('the returning worker takes precedence over a different outward planner',()=>{
  const s=crossing(),b=worker(s)
  s.foods[0].seen=true
  Object.assign(b,{task:'forage',source:0})
  assert.match(webHint(s)[1],/Worker 01 is returning with plum/)
  assert.match(webHTML(s),/A snag ends her Repeat/)
  s.foods[17].seen=false
  assert.doesNotMatch(webHTML(s),/Follow Worker 01|Plum|her Repeat/)
})

test('a snag releases only the named repeated load, preserving the standing role and other orders',()=>{
  const s=crossing(),a=s.ants[0],b=worker(s)
  a.role='carrier'
  Object.assign(b,{role:'carrier',haul:{source:17,loads:3},task:'forage',source:17})
  stepWeb(s)
  assert.equal(a.role,'carrier')
  assert.ok(a.auto&&!a.haul&&!a.load)
  assert.equal(s.lastHaul.worker,1)
  assert.equal(s.lastHaul.loads,0)
  assert.match(routeReport(s),/Silk caught the load/)
  assert.equal(s.foods[17].alarm||0,0)
  assert.deepEqual(b.haul,{source:17,loads:3})
  assert.ok(!avoidsSilk(s,b,s.foods[17]))
  assert.match(s.message,/Worker 01.*Repeat ended/)
  const ordinary=crossing()
  delete ordinary.ants[0].haul
  stepWeb(ordinary)
  assert.equal(ordinary.lastHaul,undefined)
  const outside=crossing()
  outside.habitat='home'
  stepWeb(outside)
  assert.equal(outside.ants[0].haul.source,17)
})

test('a selected sister keeps her own hand-assigned Repeat in every lineage',()=>{
  for(const {id} of species){
    const s=crossing(),a=s.ants[0]
    s.lineage=createLineage(id,s.seed)
    const b=worker(s)
    command(s,{type:'follow',id:b.id})
    command(s,{type:'repeat',id:17})
    const original={...b.haul}
    assert.equal(original.source,17,id)
    stepWeb(s)
    assert.equal(s.player,b.id,id)
    assert.deepEqual(b.haul,original,id)
    assert.ok(!a.haul&&a.auto&&avoidsSilk(s,a,s.foods[17]),id)
    assert.ok(!avoidsSilk(s,b,s.foods[17]),id)
    // Only the latest Repeat receipt is remembered. Explicitly ending
    // the second run replaces the first worker's temporary warning.
    command(s,{type:'repeat',id:17})
    assert.equal(s.lastHaul.worker,b.number,id)
    assert.ok(!avoidsSilk(s,a,s.foods[17]),id)
  }
})

test('after reload she tries a safe source and accepts a detour or a deliberate override',()=>{
  const start=dump({s:ready()})
  for(const override of ['other','trail','repeat','focus','hand']){
    const {s}=load(start),a=s.ants[0]
    s.foods[0].seen=true
    assert.ok(avoidsSilk(s,a,s.foods[0]))
    assert.ok(avoidsSilk(s,a,s.foods[17]))
    if(override==='other'){
      s.foods[3].seen=true
      assert.ok(!webRisk(s,planRoute(s,s.foods[3]).path))
    }
    if(override==='trail')command(s,{type:'trail',id:17,points:[marker]})
    if(override==='focus')command(s,{type:'assign',id:17})
    if(override==='repeat')command(s,{type:'repeat',id:17})
    if(override==='hand')command(s,{type:'food',id:17})
    step(s)
    assert.equal(a.task,'forage',override)
    assert.equal(a.source,override==='other'?3:17,override)
    if(override==='repeat')assert.equal(a.haul.source,17)
    if(override==='hand')assert.equal(a.auto,false)
  }
})

test('out of sight only the recent failed trip is known, whether the silk remains or disappears',()=>{
  const s=ready(),a=s.ants[0]
  a.inside=true
  const original=s.web
  for(const web of [null,original]){
    s.web=web
    s.time=10
    assert.equal(avoidsSilk(s,a,s.foods[17]),true)
    assert.equal(avoidsSilk(s,a,s.foods[0]),false)
    s.time=19
    assert.equal(avoidsSilk(s,a,s.foods[17]),false)
  }
})

test('a remote witness cannot update the failed worker until they can share at a gate',()=>{
  for(const mode of ['old','discovery','gate']){
    const s=ready(),a=s.ants[0],b=worker(s),peach=s.foods[0]
    recruitOrder(s,mode)
    peach.seen=true
    a.inside=true
    s.time=10
    Object.assign(b,point(s.web))
    assert.ok(webRisk(s,planRoute(s,peach).path),mode)
    assert.ok(!avoidsSilk(s,a,peach),mode)
    assert.ok(avoidsSilk(s,a,s.foods[17]),mode)
    Object.assign(b,point(s.home))
    assert.ok(avoidsSilk(s,a,peach),mode)
    b.visiting=true
    assert.ok(!avoidsSilk(s,a,peach),mode)
    b.visiting=false
    Object.assign(a,{inside:false,x:500,y:700})
    assert.ok(!avoidsSilk(s,a,peach),mode)
  }
})

test('a full pantry can wait out the old web, then a real Auto trip resumes as stores fall',()=>{
  const s=crossing(),a=s.ants[0]
  s.sugar=13
  // Leave just one available route. No nearby peach or new daughter
  // should be able to bring a different load in before the test ends.
  for(const f of s.foods)if(f.id!==17)f.amount=0
  s.brood=[]
  s.larvae=s.pupae=0
  a.role='carrier'
  stepWeb(s)
  for(let i=0;i<230*30&&!a.career.delivered;i++)step(s)
  assert.equal(s.spider.lost,1)
  assert.equal(s.spider.abandoned,1)
  assert.ok(s.time>28&&a.auto&&!a.haul)
  assert.equal(a.career.delivered,1)
  assert.equal(s.foods[17].taught,true)
})
