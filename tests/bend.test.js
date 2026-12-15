import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crossing} from './bend-run.js'
import {command,canBend} from '../src/sim.js'
import {run} from './contact.js'
import {site} from '../src/campaign.js'
import {dist} from '../src/terrain.js'

function result(base,dx,dy){
  const w=structuredClone(base),s=site(w).sim,a=s.ants.find(v=>v.id===s.player)
  const before=a.career.delivered
  if(dx||dy)command(s,{type:'bend',x:a.x+dx,y:a.y+dy})
  for(let i=0;i<300&&a.load;i++)run(w,.2)
  assert.equal(a.load,null)
  return a.career.delivered-before
}

test('a detour can save a plum or steer the same worker into Red',()=>{
  const clear=crossing(187)
  assert.equal(result(clear),1)
  assert.equal(result(clear,0,280),0)
  const risky=crossing()
  assert.equal(result(risky),0)
  assert.equal(result(risky,-280,0),1)
})

test('the carrier physically takes the bend, remembers queued digging and leaves orders intact',()=>{
  const w=crossing(),s=site(w).sim,a=s.ants.find(v=>v.id===s.player)
  const q={x:a.x-280,y:a.y}
  command(s,{type:'trail',id:17,points:[{x:1800,y:990}]})
  const saved=structuredClone(s.foods[17].planned),before=a.career.delivered
  command(s,{type:'dig'})
  command(s,{type:'bend',...q})
  assert.equal(a.afterDrop.type,'dig')
  let close=false
  for(let i=0;i<300&&a.task!=='dig';i++){
    if(dist(a,q)<7)close=true
    run(w,.2)
  }
  assert.ok(close)
  assert.equal(a.career.delivered,before+1)
  assert.equal(a.task,'dig')
  assert.deepEqual(s.foods[17].planned,saved)
  assert.ok(!canBend(s,a))
})
