import test from 'node:test'
import assert from 'node:assert/strict'
import {dump,load} from '../src/save.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {nurseryRuns,swapRuns} from '../src/nursery-runs.js'
import {reachRoom,branch} from './nursery-runs.js'
import {tickWorld} from './first-scout-run.js'

const raw=reachRoom()
function play(bytes=raw){
  const {s,realm:w}=load(bytes),a=s.ants[0]
  site(w).sim=s
  return {s,w,a,swap:()=>swapRuns(s,a,nurseryRuns(s,a)?.[2]),save:()=>{
    const copy={...w,nodes:w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)}
    return dump({s,realm:copy})
  },until:done=>{
    while(!done()){
      assert.ok(s.time<330,'Waiting for '+done)
      tickWorld(s,w)
    }
  }}
}

test('swapping trades a later second meal for a larger sugar reserve by emergence',()=>{
  const hold=branch(raw,'keep',300),trade=branch(raw,'swap',300)
  assert.deepEqual(hold.row.pupil,['peach',196.4])
  assert.deepEqual(trade.row.pupil,['moth',201.2])
  assert.equal(hold.row.meal,trade.row.meal)
  assert.equal(hold.row.dug,trade.row.dug)
  assert.equal(hold.row.third,trade.row.third)
  assert.ok(hold.row.next+50<trade.row.next)
  assert.equal(trade.row.atBirth[0]-hold.row.atBirth[0],6)
  assert.equal(trade.row.atBirth[3],2)
  assert.equal(hold.row.atBirth[3],0)
  assert.ok(trade.s.ants.find(a=>a.number===2&&!a.rival).career.delivered>=2)
})

test('the same nurse still serves and digs across a reload before the trails change hands',()=>{
  const first=play()
  first.until(()=>first.a.task==='feed'&&first.a.progress>.4)
  const {s,a}=first,progress=a.progress,records=structuredClone(a.career)
  const link=structuredClone(a.haul.nurseTrip)
  assert.ok(link)
  assert.equal(nurseryRuns(s,a)[2],'swapRuns:1:0')
  assert.match(first.swap(),/01 repeats Peach/)
  assert.equal(a.progress,progress)
  assert.deepEqual(a.career,records)
  assert.equal(a.haul.loads,0)
  assert.equal(s.lastHaul.loads,1)
  const restored=play(first.save())
  assert.equal(nurseryRuns(restored.s,restored.a)[2],'swapRuns:0:1:undo')
  assert.match(nurseryRuns(restored.s,restored.a)[1],/Swapped.*earlier protein/)
  for(const run of [first,restored]){
    run.until(()=>run.s.rooms===1)
    assert.equal(run.s.stats.fed,1)
    assert.equal(run.a.career.dug,1)
    assert.equal(nurseryRuns(run.s,run.a),undefined)
    assert.equal(run.a.haul.source,0)
    assert.equal(run.a.haul.loads,0)
    assert.ok(run.s.brood.some(b=>b.nurses?.some(n=>n.trip?.end===link.end)))
  }
  assert.deepEqual(restored.a.career,first.a.career)
})

test('undo near the dig face restores only the paid receipt and preserves dig progress',()=>{
  const {s,a,until,swap}=play()
  swap()
  until(()=>a.task==='dig'&&a.progress>.7)
  const progress=a.progress
  assert.match(swap(),/01 repeats Moth/)
  assert.equal(nurseryRuns(s,a)[2],'swapRuns:1:0')
  assert.equal(a.haul.loads,1)
  assert.equal(s.firstTrip.source,0)
  assert.equal(a.progress,progress)
  until(()=>a.haul?.loads===3)
  assert.equal(s.foods[1].amount,0)
  assert.equal(s.rooms,1)
  assert.equal(a.career.delivered,4)
})

test('a stale swap cannot steal another job, override a choice in Brood, or unteach a trail',()=>{
  for(const change of [
    (s,a)=>{command(s,{type:'cancel'})},
    s=>{s.foods[0].alarm=s.time+1},
    s=>{s.foods[1].amount=1},
    s=>{delete s.firstTrip},
    s=>{s.firstTrip.repeat=false},
    s=>{s.foods[0].taught=false},
    s=>{s.habitat='garden'},
    (s,a)=>{swapRuns(s,a,'swapRuns:1:0')}
  ]){
    const {s,a}=play()
    const goal=nurseryRuns(s,a)
    assert.ok(goal[1].length<=140)
    change(s,a)
    const before=structuredClone(s)
    assert.match(swapRuns(s,a,goal[2]),/changed/)
    assert.deepEqual(s,before)
  }
})
