import test from 'node:test'
import assert from 'node:assert/strict'
import {dump,load} from '../src/save.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {firstTripHTML} from '../src/first-trip.js'
import {changeLesson,compareLesson,lessonGoal,lessonPanel} from '../src/first-shortcut.js'
import {nurseryRuns,swapRuns} from '../src/nursery-runs.js'
import {reachRoom} from './nursery-runs.js'
import {tickWorld} from './first-scout-run.js'

function afterSwap(turn){
  const {s,realm:w}=load(reachRoom(42,turn)),a=s.ants[0]
  site(w).sim=s
  swapRuns(s,a,nurseryRuns(s,a)[2])
  while(!s.rooms){assert.ok(s.time<85);tickWorld(s,w)}
  delete site(w).sim
  return dump({s,realm:w})
}
const saved=afterSwap(1365)
function play(raw=saved){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  const send=(type,c)=>command(s,{type,...c})
  return {s,w,a:s.ants[0],f:s.foods[1],change:name=>changeLesson(s,'changeLesson:1:'+name,send)}
}

test('02 can copy a mid-trip redirect exactly, or take the marked shortcut after reload',()=>{
  const times=[]
  for(const option of ['keep','mark','restore']){
    const {s,w,a,f,change}=play(),line=structuredClone(f.line),job=structuredClone(a.haul)
    const offer=compareLesson(s)
    assert.equal(lessonGoal(s,a)[2],'compareLesson:1')
    assert.ok(offer.mine-offer.direct>=5)
    assert.match(lessonPanel(s),/Teach shortcut/)
    if(option!=='keep')assert.ok(change('mark'))
    if(option!=='mark')assert.ok(change(option))
    assert.equal(lessonGoal(s,a),undefined)
    assert.match(firstTripHTML(s,site(w)),/Compare Moth paths/)
    assert.deepEqual(a.haul,job)
    assert.deepEqual(f.line,line)
    delete site(w).sim
    const replay=play(dump({s,realm:w}))
    let east=0
    for(;;){
      assert.ok(replay.s.time<215)
      tickWorld(replay.s,replay.w)
      const b=replay.s.ants.find(a=>a.number===2&&!a.rival)
      if(!b)continue
      if(!b.load)east=Math.max(east,b.x)
      if(b.career.delivered){
        assert.equal(b.career.firstTrip.source,1)
        const elapsed=replay.s.time-180
        times.push(elapsed)
        assert.equal(Math.round(elapsed),option==='mark'?offer.direct:offer.mine)
        assert.equal(east>1350,option!=='mark')
        break
      }
    }
  }
  assert.ok(times[0]-times[1]>5)
  assert.equal(times[2],times[0])
})

test('no bogus shortcut on a direct walk, after a new order or on an unsafe trail',()=>{
  assert.equal(compareLesson(play(afterSwap()).s),undefined)
  for(const invalidate of [
    s=>{delete s.firstTrip},s=>{s.firstTrip.source=0},s=>{s.issued=2},
    s=>{s.foods[1].alarm=s.time+10},s=>{s.foods[1].amount=0},
    s=>{s.foods[1].seen=false},s=>{s.foods[1].fades=s.time+1},
    s=>{s.shaft={x:1270,y:1180}},s=>{s.mode='park'},
    s=>{command(s,{type:'trail',id:1,points:[{x:1010,y:990}]})}
  ]){
    const {s,f,change}=play()
    invalidate(s)
    const before=structuredClone(f)
    assert.equal(compareLesson(s),undefined)
    assert.equal(change('mark'),undefined)
    assert.deepEqual(f,before)
  }
})
