import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step,worker} from '../src/sim.js'
import {recruitOrder,recruitHTML,recruitSense,sampleTrails} from '../src/recruit.js'
import {windfall} from '../src/windfall.js'

// A timing probe. Let the same two workers return the same reports,
// then vary only whether a new fruit occupies the old peach site.
function fallWindow(depleted=true){
  const s=createGame(42),[a,red,other]=s.ants
  const b=worker(s),c=worker(s),peach=s.foods[0],plum=s.foods[3]
  b.auto=red.auto=other.auto=false
  s.sugar=0
  peach.seen=plum.seen=true
  recruitOrder(s,'gate')
  function sight(observer,p,time){
    Object.assign(observer,{x:p.x,y:p.y})
    s.time=time
    sampleTrails(s)
  }
  sight(a,peach,1740)
  sight(a,s.home,1750)
  sight(red,plum,1760)
  sight(b,plum,1770)
  sight(red,s.rival,1780)
  sight(b,s.home,1790)
  if(depleted)peach.amount=0
  s.time=1801
  s.tick=30*s.time
  return {s,a,c,peach,plum,sight}
}

test('an old report cannot block the last tester when a new fruit reuses a site',()=>{
  const {s,c,peach,plum}=fallWindow()
  // Remote depletion alone does not change the report.
  assert.match(recruitHTML(s),/Recruits try another trail/)
  assert.equal(recruitSense(s,c).get(plum.id).amount,0)
  windfall(s)
  assert.equal(peach.fell,1801)
  assert.equal(peach.seen,false)
  assert.match(recruitHTML(s),/No safer fruit reported/)
  assert.equal(recruitSense(s,c).get(plum.id).amount,1)
  step(s)
  assert.equal(c.source,plum.id)
  assert.equal(c.task,'forage')
})

test('seeing replacement fruit cannot restore a previous report before a new visit home',()=>{
  const {s,a,c,peach,plum,sight}=fallWindow()
  windfall(s)
  peach.seen=true
  sight(a,peach,1803)
  assert.equal(recruitSense(s,c).get(plum.id).amount,1)
  assert.equal(recruitSense(s,c).get(peach.id).amount,0)
  sight(a,s.home,1813)
  assert.equal(recruitSense(s,c).get(plum.id).amount,0)
  assert.equal(recruitSense(s,c).get(peach.id).amount,1)
})

test('a real clash can close the only reported alternative to a disputed fruit',()=>{
  const {s,a,c,peach,plum}=fallWindow(false),red=s.ants.find(b=>b.rival)
  c.auto=false
  Object.assign(a,{x:peach.x,y:peach.y})
  Object.assign(red,{x:peach.x+10,y:peach.y})
  assert.match(recruitHTML(s),/Recruits try another trail/)
  command(s,{type:'food',id:peach.id})
  for(let i=0;i<6;i++)step(s)
  assert.equal(a.task,'flee')
  assert.ok(peach.alarm>s.time&&peach.amount)
  assert.ok(!s.recruit.reports[peach.id].redAt)
  command(s,{type:'role',id:c.id,role:'general'})
  assert.match(recruitHTML(s),/No safer fruit reported/)
  step(s)
  assert.equal(c.task,'forage')
  assert.equal(c.source,plum.id)
})
