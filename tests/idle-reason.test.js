import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step,worker} from '../src/sim.js'
import {reservePause} from '../src/reasons.js'
import {colonyHTML,inspectorHTML} from '../src/roles.js'

function setup(){
  const s=createGame(42)
  const a=s.ants.find(a=>a.id===s.player)
  const b=worker(s)
  Object.assign(s,{sugar:10,protein:6})
  Object.assign(b,{reason:'Supplies inbound · waiting for carriers',task:'idle',auto:true,wait:3})
  s.foods[0].seen=true
  command(s,{type:'food',id:0})
  return {s,a,b}
}

test('an outgoing forager has no load yet, and only really returning sugar is inbound',()=>{
  const {s,a,b}=setup()
  const report=()=>reservePause(s,b).why
  const inspector=()=>inspectorHTML(s,b,()=>'',()=>'')
  const before=structuredClone(s)
  assert.match(report(),/Worker 01 is heading to Peach/)
  assert.match(colonyHTML(s,()=>'',text=>text),/Waiting for #01/)
  assert.match(inspector(),/heading to Peach.*10\/12 sugar/)
  assert.doesNotMatch(inspector(),/inbound/)
  assert.deepEqual(s,before)
  for(let i=0;i<30*25&&!a.load;i++)step(s)
  assert.equal(a.load,'sugar')
  // An interrupted worker with cargo is no longer heading home.
  Object.assign(b,{reason:'Supplies inbound · waiting for carriers',task:'idle'})
  assert.match(report(),/bringing sugar home/)
  command(s,{type:'move',x:1400,y:1300})
  assert.match(report(),/carrying sugar/)
  assert.doesNotMatch(report(),/home/)
})

test('a stale saved wait does not manufacture a trip or hide a full pantry',()=>{
  const {s,a,b}=setup()
  command(s,{type:'cancel'})
  assert.equal(a.task,'idle')
  assert.equal(reservePause(s,b).label,'Checking stores')
  s.sugar=12
  assert.equal(reservePause(s,b).label,'Reserves full')
  assert.doesNotMatch(inspectorHTML(s,b,()=>'',()=>''),/Other workers are on supply trips/)
  b.reason='Renewing a washed-out trail'
  assert.equal(reservePause(s,b),undefined)
})
