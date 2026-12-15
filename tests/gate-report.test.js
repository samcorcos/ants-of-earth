import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,worker,step} from '../src/sim.js'
import {recruitOrder,sampleTrails,recruitSense,recruitHTML} from '../src/recruit.js'
import {explain} from '../src/reasons.js'

function until(s,time){
  while(s.tick<Math.round(time*30))step(s)
}
test('the second worker can act on a report only after the first returns',()=>{
  for(const back of [166,178]){
    const s=createGame(42)
    recruitOrder(s,'gate')
    command(s,{type:'move',x:315,y:1173})
    until(s,10)
    command(s,{type:'home'})
    until(s,159)
    command(s,{type:'move',x:1460,y:1060})
    until(s,back)
    assert.ok(s.foods[0].seen)
    command(s,{type:'home'})
    until(s,179)
    assert.equal(s.recruit.reports[0]?.worker,back===166?1:undefined)
    assert.deepEqual(s.recruit.cells,{})
    const reload=JSON.parse(JSON.stringify(s))
    for(const game of [s,reload]){
      until(game,181)
      const b=game.ants.find(c=>!c.rival&&c.number===2)
      assert.equal(b.source,back===166?0:3)
      assert.match(b.reason,back===166?/Recruited by #1/:/Rechecking an old site/)
      until(game,200)
      assert.equal(game.stats.delivered,back===166?1:0)
      until(game,215)
      assert.equal(game.stats.delivered,back===166?2:1)
    }
  }
})
test('an assigned scout physically turns back to recruit and remains interruptible',()=>{
  const s=createGame(42),a=s.ants[0]
  recruitOrder(s,'gate')
  command(s,{type:'role',role:'scout',id:a.id})
  until(s,3)
  assert.equal(a.task,'move')
  assert.match(explain(s,a),/Reaching either entrance/)
  assert.match(recruitHTML(s),/Returning to recruit/)
  assert.equal(s.recruit.reports[0],undefined)
  const other=structuredClone(s)
  command(other,{type:'switch',id:a.id})
  command(other,{type:'move',x:1460,y:1060})
  until(other,7)
  assert.equal(other.recruit.reports[0],undefined)
  while(s.time<7&&!s.recruit.reports[0])step(s)
  assert.equal(s.recruit.reports[0].worker,1)
  assert.match(recruitHTML(s),/reported Peach 1 · rich/)
  assert.equal(s.stats.delivered,0)
})
test('no dispatch from a map pin alone, changing stock or a distant sister',()=>{
  const s=createGame(42),a=s.ants[0],b=worker(s),f=s.foods[0]
  recruitOrder(s,'gate')
  f.seen=true
  Object.assign(a,{x:f.x,y:f.y})
  sampleTrails(s)
  const current=()=>recruitSense(s,b).get(0)
  assert.equal(current().amount,0)
  Object.assign(a,s.home)
  sampleTrails(s)
  const heard=current()
  assert.equal(heard.amount,1)
  f.amount=0
  s.time=5
  Object.assign(a,{x:f.x,y:f.y})
  sampleTrails(s)
  assert.deepEqual(current(),heard)
  recruitOrder(s,'old')
  recruitOrder(s,'gate')
  assert.equal(current().score,heard.score)
  Object.assign(a,s.home)
  sampleTrails(s)
  assert.equal(current().amount,0)
  f.fell=6
  f.amount=10
  s.time=7
  assert.equal(current().amount,0)
  command(s,{type:'assign',id:0})
  assert.equal(recruitSense(s,b),undefined)
})
