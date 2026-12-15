import test from 'node:test'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {campaign,site,advance} from '../src/campaign.js'
import {createGame,command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {parkSeed,parkWay} from '../src/park.js'
import {recoverBends,retrace} from '../src/old-trail.js'
import {replayList} from '../src/tracememory.js'
import {planRoute} from '../src/trail.js'

function park(){
  const s=createGame(parkSeed,'park'),w=campaign(s)
  command(s,{type:'trail',id:0,points:parkWay})
  command(s,{type:'food',id:0})
  for(let i=0;i<30*60&&!s.stats.delivered;i++){
    step(s);recordHistory(s);advance(w,1/30)
  }
  assert.equal(s.stats.delivered,1)
  command(s,{type:'trail',id:0,points:null})
  return w
}

test('an earned trail can be drafted in another generation, with conditions assessed afresh',()=>{
  const w=park(),n=site(w),s=n.sim,r=replayList(n)[0],f=s.foods[0]
  assert.equal(r.mode,'park')
  const saved=JSON.stringify(w)
  const draft=retrace(n,r)
  assert.equal(draft.id,0)
  assert.equal(draft.points.length,2)
  assert.equal(JSON.stringify(w),saved)
  if(process.env.TRAIL_SAVE){
    const data=JSON.parse(saved)
    delete data.nodes[0].sim
    writeFileSync(process.env.TRAIL_SAVE,JSON.stringify({s,realm:data,muted:true,scents:true}))
  }
  s.lineage.generation+=5
  s.time=120
  const sunny=retrace(n,r)
  assert.ok(planRoute(s,f,sunny.points).seconds<planRoute(s,f).seconds)
  s.time=180
  const cloud=retrace(n,r)
  assert.ok(planRoute(s,f,cloud.points).seconds>planRoute(s,f).seconds)
  assert.deepEqual(sunny.points,cloud.points)
  assert.notEqual(sunny.note,cloud.note)
  assert.equal(f.planned,null)
  command(s,{type:'trail',id:f.id,points:cloud.points})
  assert.deepEqual(f.planned.points,cloud.points)
})
test('earlier settlements can inspire a route only on rediscovered ground and known food',()=>{
  const w=park(),n=site(w),r=replayList(n)[0],f=n.sim.foods[0]
  n.sim.seed++
  assert.equal(retrace(n,r).id,0)
  f.seen=false
  const unknown=retrace(n,r)
  assert.equal(unknown.points,undefined)
  f.amount=0
  assert.deepEqual(retrace(n,r),unknown)
  assert.equal(retrace(n,{...r,fromCache:true}),undefined)
  assert.equal(retrace(n,{...r,fate:'Carrier lost'}),undefined)
  n.sim.groundSeed++
  assert.equal(retrace(n,r),undefined)
})
test('a winding journey fits the live planner without rewriting recorded turns',()=>{
  const path=Array.from({length:80},(_,i)=>({x:800-10*i,y:i%2*60}))
  const bends=recoverBends({x:0,y:0},{x:800,y:0},path)
  assert.equal(bends.length,8)
  assert.ok(bends.every((p,i)=>!i||p.x>bends[i-1].x))
  assert.equal(path[0].x,800)
})
