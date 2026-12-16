import assert from 'node:assert/strict'
import test from 'node:test'
import {advance,campaign} from '../src/campaign.js'
import {command,createGame,step,worker} from '../src/sim.js'

// Isolate the dispatch decision. The same four beetle loads and full pantry
// are reached without fixture edits by tests/opening-beetle.js.
function hunt(count){
  const s=createGame(42),w=campaign(s),f=s.foods[2]
  f.seen=true
  f.amount=4
  Object.assign(s,{sugar:21,protein:7,brood:[],larvae:0,pupae:0})
  while(s.issued<count)worker(s)
  command(s,{type:'auto'})
  command(s,{type:'assign',id:f.id})
  function run(seconds){
    for(let tick=0;tick<30*seconds;tick++){
      step(s)
      advance(w,1/30)
    }
  }
  return {s,f,run,crew:s.ants.filter(a=>!a.rival)}
}

test('one spare sister cannot break a successful beetle hunt',()=>{
  const {s,f,run,crew}=hunt(3)
  run(1)
  assert.equal(crew.filter(a=>a.source===f.id&&a.task==='forage').length,2)
  run(13)
  assert.equal(s.focus,f.id)
  assert.equal(crew.filter(a=>a.load==='protein').length,2)
  assert.ok(!s.events.some(e=>e.text.startsWith('Partner lost')))
  run(40)
  assert.equal(f.amount,0)
  assert.equal(s.stats.delivered,4)
  assert.equal(s.protein,11)
})

test('four free foragers can still start two pairs in parallel',()=>{
  const {s,f,run,crew}=hunt(4)
  run(1)
  assert.equal(crew.filter(a=>a.source===f.id&&a.task==='forage').length,4)
  run(25)
  assert.equal(f.amount,0)
  assert.equal(s.stats.delivered,4)
})

test('recalling an actual partner still ends a stranded hunt',()=>{
  const {s,f,run}=hunt(2)
  run(1)
  command(s,{type:'cancel'})
  run(15)
  assert.equal(f.amount,4)
  assert.equal(s.focus,-1)
  assert.ok(s.events.some(e=>e.text.startsWith('Partner lost')))
})
