import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,command,step} from '../src/sim.js'
import {northRim,southRim,rimScent} from '../src/canopy.js'
import {patchRoutes,patchPlan} from '../src/patch-routes.js'
import {parkSeed} from '../src/park.js'

function until(s,done){
  const end=s.tick+30*100
  while(!done()&&s.tick<end)step(s)
  assert.ok(done(),'timed out at '+s.time)
}

// Earn the actual first delivery. A command and a pantry receipt are
// different things. Release the fixed path while the return marks are fresh.
function taught(start,seed=parkSeed){
  const s=createGame(seed,'park')
  until(s,()=>s.tick===start*30)
  command(s,{type:'trail',id:0,points:patchRoutes(seed).way})
  assert.equal(rimScent(s,s.foods[0],false),undefined)
  command(s,{type:'food',id:0})
  until(s,()=>s.stats.delivered===1)
  command(s,{type:'trail',id:0,points:null})
  return s
}
function second(before,order,restore=false){
  let s=structuredClone(before)
  if(order==='repeat')command(s,{type:'repeat',id:0})
  else {
    if(order==='fixed')command(s,{type:'trail',id:0,points:patchRoutes(s.seed).way})
    if(order==='direct')command(s,{type:'trail',id:0,points:[]})
    command(s,{type:'assign',id:0})
    command(s,{type:'auto'})
  }
  until(s,()=>s.ants[0].task==='forage')
  const out=s.ants[0].reason
  if(restore)s=JSON.parse(JSON.stringify(s))
  until(s,()=>s.ants[0].load)
  const back=s.ants[0].reason
  until(s,()=>s.stats.delivered===2)
  return {out,back,seconds:s.time-before.time,sugar:s.sugar}
}

test('in cloud the released carrier beats Repeat, but she can mistime the next break in the cloud',()=>{
  const cloud=taught(20),sun=taught(60)
  const early=second(cloud,'auto'),late=second(sun,'auto')
  assert.match(early.out,/Cloud cover/)
  assert.match(early.back,/Cloud cover/)
  assert.ok(early.seconds+6<second(cloud,'repeat').seconds)
  assert.match(late.out,/Cloud cover/)
  assert.match(late.back,/south rim/)
  assert.ok(late.seconds>second(sun,'repeat').seconds+2)
  assert.ok(late.seconds+10<second(sun,'direct').seconds)
  assert.deepEqual(late,second(sun,'auto',true))
  assert.match(second(cloud,'fixed').back,/your route/)
})

test('a freshly scented detour can cost a load on greener land',()=>{
  const exposed=taught(70,1800001334),green=taught(70,1800001479)
  for(const s of [exposed,green]){
    assert.deepEqual(rimScent(s,s.foods[0],false).way,northRim)
    assert.match(second(s,'auto').out,/north rim/)
  }
  assert.ok(second(exposed,'repeat').seconds+20<second(exposed,'direct').seconds)
  assert.ok(second(green,'repeat').seconds>second(green,'direct').seconds+20)
})

test('scent at the peach fades first. Sisters can renew it, a drawn route alone cannot',()=>{
  const s=taught(20)
  const {gate,fruit}=patchPlan(s)
  assert.ok(gate>fruit&&fruit>30)
  const renewal=structuredClone(s)
  command(renewal,{type:'repeat',id:0})
  until(renewal,()=>renewal.stats.delivered===2)
  until(s,()=>!patchPlan(s).fruit)
  assert.ok(patchPlan(s).gate>0)
  until(renewal,()=>renewal.tick===s.tick)
  assert.deepEqual(rimScent(renewal,renewal.foods[0],true).way,southRim)
  until(s,()=>!rimScent(s,s.foods[0],false))
  const unmarked=second(s,'repeat')
  assert.doesNotMatch(unmarked.out,/rim scent/)
  assert.doesNotMatch(unmarked.back,/rim scent/)
})

test('the Atlas keeps food private and drops the preview after relocation and depletion',()=>{
  const s=taught(0),before=structuredClone(s)
  assert.ok(patchPlan(s).bridge.path.length>2)
  assert.deepEqual(before,s)
  for(const change of [{seen:false},{x:1460},{amount:0}]){
    const copy=structuredClone(s)
    Object.assign(copy.foods[0],change)
    assert.equal(patchPlan(copy),undefined)
  }
  s.home.x++
  assert.equal(patchPlan(s),undefined)
})
