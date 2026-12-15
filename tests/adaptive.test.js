import {test} from 'node:test'
import assert from 'node:assert/strict'
import {searchOrder,searchTarget,searchHTML,observeHarvest,recordSearch} from '../src/search.js'
import {createGame,step,command,worker} from '../src/sim.js'

function yard(count=3){
  const s=createGame()
  s.ants=s.ants.filter(a=>!a.rival)
  s.rival.brood=[]
  s.brood=[]
  s.capacity=2
  s.protein=10
  s.sugar=6
  s.reserve=32
  for(const f of s.foods)f.amount=0
  Object.assign(s.foods[0],{x:1580,y:1200,amount:count,seen:true})
  searchOrder(s,'adapt')
  return s
}
function until(s,done,seconds=60){
  for(let i=0;i<seconds*30&&!done();i++)step(s)
  assert.ok(done())
}
function train(count){
  const s=yard(count)
  for(let n=1;n<=3;n++){
    command(s,{type:'food',id:0})
    until(s,()=>s.stats.delivered===n)
  }
  return s
}
function timed(s,mode,x,y){
  const copy=structuredClone(s)
  copy.foods[0].amount=0
  Object.assign(copy.foods[3],{x,y,amount:15,seen:false})
  searchOrder(copy,mode)
  command(copy,{type:'auto'})
  for(let i=1;i<=300*30;i++){
    step(copy)
    if(copy.stats.delivered>3)return Math.round(i/30)
  }
  return 301
}

test('an empty-patch report can beat every fixed sweep or postpone a new nearby windfall',t=>{
  const dry=train(3),rich=train(10)
  // In rich the observed source disappears after the last load. In dry
  // the last carrier actually saw the exhaustion. Next fruit is identical.
  for(const x of [220,2900]){
    const times=['classic','fan','return','adapt'].map(m=>timed(dry,m,x,1200))
    const richTime=timed(rich,'adapt',x,1200)
    t.diagnostic('x='+x+' · Roam, Fan out, Retrace, Adapt after depletion, Adapt after theft (301 = cutoff) '+[...times,richTime].join(', '))
    const [roam,fan,retrace,adapt]=times
    if(x===220)assert.ok(adapt+60<Math.min(roam,fan,retrace,richTime))
    else assert.ok(adapt>Math.max(retrace,richTime)+120)
  }
})

test('the pickup report travels with the load and survives a save. Empty ground cannot teach a remote nest',()=>{
  const s=yard(1)
  command(s,{type:'food',id:0})
  until(s,()=>s.ants[0].load)
  assert.equal(s.harvestReports,undefined)
  const restored=JSON.parse(JSON.stringify(s))
  for(const world of [s,restored]){
    world.foods[0].amount=10
    until(world,()=>world.stats.delivered===1)
    assert.equal(world.harvestReports.sugar[0].left,0)
    assert.match(searchHTML(world),/Look beyond east/)
    assert.deepEqual(world.harvestReports.protein,{})
    command(world,{type:'food',id:0})
    until(world,()=>world.stats.delivered===2)
    assert.match(searchHTML(world),/Favor east/)
    world.time+=181
    assert.doesNotMatch(searchHTML(world),/Favor east/)
  }
  assert.deepEqual(restored.harvestReports,s.harvestReports)
})

test('a scout learns only at the entrance. A slower return cannot supersede a newer observation',()=>{
  const s=train(5),scout=worker(s)
  searchTarget(s,scout)
  assert.equal(scout.briefing.sugar[0].left,2)
  Object.assign(scout,{x:200,y:1800})
  const a=s.ants[0],f=s.foods[0],later=worker(s)
  for(const carrier of [a,later]){
    Object.assign(carrier,{load:'sugar',source:0})
    s.time++
    f.amount--
    observeHarvest(s,carrier,f)
  }
  recordSearch(s,later)
  recordSearch(s,a)
  assert.equal(s.harvestReports.sugar[0].left,0)
  const far=s.foods[6]
  Object.defineProperty(far,'amount',{get(){throw Error('Read distant stocks')}})
  Object.defineProperty(s,'surveyed',{get(){throw Error('Read colony survey')}})
  searchTarget(s,scout)
  assert.equal(scout.briefing.sugar[0].left,2)
  Object.assign(scout,{x:s.home.x,y:s.home.y})
  searchTarget(s,scout)
  assert.equal(scout.briefing.sugar[0].left,0)
})

test('dropped cargo cannot broadcast a report',()=>{
  const s=yard(1),a=s.ants[0]
  command(s,{type:'food',id:0})
  until(s,()=>a.load)
  const b=worker(s,true)
  Object.assign(b,{x:a.x,y:a.y,auto:false})
  until(s,()=>a.task==='flee',2)
  assert.equal(a.searchSample,null)
  assert.equal(s.harvestReports,undefined)
})
