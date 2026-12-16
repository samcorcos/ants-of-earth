import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,command} from '../src/sim.js'
import {campaign,visit,site} from '../src/campaign.js'
import {replayList,reviewLoss,traceHTML,recordTrace} from '../src/tracememory.js'
import {retrace} from '../src/old-trail.js'
import {load} from '../src/save.js'
import {chase,silk,run,save} from './away-loss-run.js'

function restore(w){
  const {s,realm}=load(save(w))
  site(realm).sim=s
  return realm
}

test('a background Red tie marks the actual drop even with another sister selected',()=>{
  const w=chase()
  assert.equal(w.active,'home')
  const restored=restore(w),watch=restore(w)
  visit(watch,'garden')
  for(const state of [w,restored,watch]){
    run(state,80)
    const n=site(state,'garden'),s=n.sim
    const trip=n.memories.find(m=>m.worker===1)
    assert.equal(s.clash,undefined,'personal debrief belongs to the selected worker only')
    assert.equal(s.ants[0].career.escapes,1)
    assert.equal(trip.fate,'Tie with Red · load lost')
    assert.deepEqual(trip.path.at(-1),{x:1694.4,y:1149})
    assert.equal(Math.round(trip.end*10),764)
    assert.match(traceHTML(state,'garden'),/Worker 1 · Peach · Tie with Red/)
    assert.equal(s.foods[6].amount,0)
    assert.equal(reviewLoss(n,trip).points,undefined)
    assert.equal(JSON.stringify(n.memories),JSON.stringify(site(w,'garden').memories))
  }
  const early=chase(false)
  run(early,80)
  const first=site(early,'garden').memories.find(m=>m.worker===1)
  assert.equal(first.fate,'Delivered')
  assert.equal(reviewLoss(site(early,'garden'),first),undefined)
})

test('the same staffed route loses sugar to silk unless bent before the snag',()=>{
  const direct=silk(),detour=silk(true)
  run(direct,58)
  const n=site(direct,'garden'),trip=n.memories.at(-1)
  assert.equal(trip.fate,'Spider silk · load lost')
  assert.equal(n.sim.spider.lost,1)
  assert.deepEqual(trip.path.at(-1),{x:1412.7,y:1099.8})
  assert.equal(retrace(n,trip),undefined,'a partial failed walk cannot be taught as a successful return')
  assert.deepEqual(reviewLoss(n,trip).points,[])
  assert.equal(reviewLoss(n,trip).id,0)
  run(detour,104)
  const d=site(detour,'garden')
  assert.ok(!d.memories.some(m=>m.fate===trip.fate))
  assert.equal(d.sim.spider.lost,0)
  assert.equal(d.sim.spider.abandoned,1)
  run(direct,104)
  assert.ok(d.sim.sugar>n.sim.sugar)
  assert.equal(JSON.stringify(replayList(site(restore(direct),'garden'))),JSON.stringify(replayList(n)))
})

test('an incident cannot disclose remote traffic or draft a route for another colony',()=>{
  const w=silk()
  run(w,58)
  const n=site(w,'garden'),s=n.sim,r=n.memories.at(-1)
  command(s,{type:'trail',id:0,points:[{x:1380,y:1250}]})
  const f=s.foods[0],draft=reviewLoss(n,r)
  assert.deepEqual(draft.points,f.planned.points)
  draft.points[0].x+=40
  assert.equal(f.planned.points[0].x,1380)
  const note=draft.note
  s.web=null
  s.ants=s.ants.filter(a=>!a.rival)
  assert.equal(reviewLoss(n,r).note,note)
  for(const change of [{seed:1},{groundSeed:2},{habitat:'house'},{fromCache:true}])
    assert.deepEqual(reviewLoss(n,{...r,...change}),{note})
  assert.deepEqual(reviewLoss({...n,owner:'kin'},r),{note})
  f.seen=false
  assert.deepEqual(reviewLoss(n,r),{note})
  assert.equal(reviewLoss(n,{...r,fate:'Load lost'}),undefined)
})

test('a larger group, the Red entrance and a fatal clash leave different records',()=>{
  for(const [where,label] of [
    ['open','Outnumbered by Red · load lost'],
    ['gate','Red entrance · load lost'],
    ['fatal','Red clash · carrier lost']
  ]){
    const s=createGame(),w=campaign(s),n=site(w)
    const [a,b,c]=s.ants
    worker(s)
    const p=where==='gate'?s.rival:s.foods[0]
    Object.assign(a,{x:p.x-15,y:p.y,source:0,load:'sugar',health:where==='fatal'?.3:1})
    recordTrace(w,n)
    a.x=p.x
    for(const rival of [b,c])Object.assign(rival,{x:p.x+10,y:p.y,auto:false})
    run(w,.2)
    const r=n.memories.at(-1)
    assert.equal(r.fate,label)
    assert.deepEqual(r.path.at(-1),{x:p.x,y:p.y})
    assert.equal(s.clash.fallen,where==='fatal')
  }
})
