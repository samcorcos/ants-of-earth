import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,worker,command,step} from '../src/sim.js'
import {liftBlock,waitForHelp,helpResponder} from '../src/staffing.js'
import {liftHint} from '../src/opening.js'

// Short form of the seed 73 opening. Worker 02's meal lasts just
// longer than 01 would wait for an unassigned partner on Auto.
function pair(){
  const s=createGame(73),a=s.ants[0],b=worker(s),f=s.foods[2]
  f.seen=true
  Object.assign(a,{x:f.x-10,y:f.y})
  Object.assign(b,{inside:true,task:'feed'})
  s.protein=1
  command(s,{type:'food',id:f.id})
  command(s,{type:'auto'})
  const until=done=>{
    while(!done()&&s.time<24)step(s)
    assert.ok(done())
  }
  until(()=>a.task==='waiting')
  return {s,a,b,f,until}
}

test('a busy nurse cannot answer Call, but taking over can keep the lift alive',()=>{
  const {s,a,b,f,until}=pair()
  assert.equal(helpResponder(s,a),undefined)
  assert.equal(s.message,'Worker 02 is feeding a larva')
  assert.doesNotMatch(a.reason,/call/i)
  const cue=waitForHelp(s,a)
  assert.match(cue[1],/feeding a larva.*T to wait.*next trip/)
  command(s,{type:'help'})
  assert.equal(s.message,'No free worker to answer')
  assert.equal(cue[2],'take:'+a.id)
  command(s,{type:'switch',id:a.id})
  assert.match(waitForHelp(s,a)[1],/when a sister is free/)
  until(()=>!!liftHint(s,a))
  assert.equal(b.source,f.id)
  assert.equal(waitForHelp(s,a),undefined)
  until(()=>!!a.load)
  assert.equal(a.pairedAt,b.pairedAt)
  assert.equal(a.load,'protein')
  assert.equal(b.load,'protein')
})

test('leaving Auto on still ends a lonely wait, and a free helper never offers a hold',()=>{
  const {s,a,b,until}=pair()
  const free=worker(s)
  assert.equal(helpResponder(s,a),free)
  assert.equal(waitForHelp(s,a),undefined)
  s.ants.pop()
  until(()=>a.task!=='waiting')
  assert.equal(b.task,'feed')
  assert.equal(waitForHelp(s,a),undefined)
  assert.equal(liftBlock(s,b),undefined)
})
