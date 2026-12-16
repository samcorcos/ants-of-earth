import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step,worker} from '../src/sim.js'
import {rivalNote} from '../src/rival.js'

function sighting(order,atDoor=false){
  const s=createGame(42),[a,red,other]=s.ants,ally=worker(s),f=s.foods[0]
  Object.assign(a,{x:f.x-120,y:f.y})
  Object.assign(red,{x:f.x,y:f.y,auto:false})
  Object.assign(ally,{x:f.x-225,y:f.y,wait:30})
  other.auto=false
  Object.assign(s,{sugar:10,protein:10,rooms:1,larvae:1})
  for(let i=0;i<6;i++)step(s)
  assert.match(rivalNote(s),/Call help/)
  if(atDoor)Object.assign(ally,{x:s.home.x,y:s.home.y})
  command(s,{type:'switch',id:ally.id})
  command(s,{type:order,id:f.id})
  command(s,{type:'switch',id:a.id})
  return {s,ally}
}

function checkAnswer(s,ally){
  const before=structuredClone(ally)
  assert.match(rivalNote(s),/Watch for a pair/)
  command(s,{type:'help'})
  assert.match(s.message,/No free worker/)
  const spare=worker(s)
  assert.match(rivalNote(s),/Call help/)
  command(s,{type:'help'})
  assert.equal(spare.task,'assist')
  assert.deepEqual(ally,before)
}

test('Red warning offers C only if another sister can answer while 02 is repeating',()=>{
  const {s,ally}=sighting('repeat')
  assert.equal(ally.haul.source,0)
  checkAnswer(s,ally)
})

test('the scout warning names the same sister as C, including an underground tie',()=>{
  const {s}=sighting('repeat'),caller=s.player
  const underground=worker(s),outside=worker(s)
  command(s,{type:'switch',id:underground.id})
  command(s,{type:'enter'})
  command(s,{type:'switch',id:caller})
  assert.ok(underground.inside&&underground.auto)
  assert.equal(underground.x,outside.x)
  assert.equal(underground.y,outside.y)
  const before=JSON.stringify(s)
  assert.match(rivalNote(s),/Worker 3 is underground.*Watch for a pair/)
  assert.doesNotMatch(rivalNote(s),/Call help/)
  assert.equal(JSON.stringify(s),before)
  command(s,{type:'help'})
  assert.equal(underground.outbound.job,'assist')
  assert.equal(outside.task,'idle')
  assert.match(rivalNote(s),/Worker 3 is answering a call/)
})

test('a closer free worker outside can answer before a more distant sister',()=>{
  const {s}=sighting('repeat')
  const distant=worker(s),near=worker(s)
  Object.assign(near,{x:s.ants[0].x-60,y:s.ants[0].y})
  assert.match(rivalNote(s),/Call help .*Worker 4/)
  command(s,{type:'help'})
  assert.equal(near.task,'assist')
  assert.equal(distant.task,'idle')
})

for(const order of ['feed','dig','shaft'])for(const atDoor of [false,true]){
  const phase=atDoor?'tunnel':'home'
  test('calling backup leaves a '+phase+' trip for '+order+' intact',()=>{
    const {s,ally}=sighting(order,atDoor)
    assert.equal(ally.task,phase)
    assert.equal(ally.job,order)
    checkAnswer(s,ally)
  })
}
