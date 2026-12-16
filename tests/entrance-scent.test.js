import assert from 'node:assert/strict'
import test from 'node:test'
import {command,createGame,step,worker} from '../src/sim.js'
import {recruitHTML,recruitOrder,recruitSense} from '../src/recruit.js'
import {finishShaft} from '../src/entrances.js'
import {dist} from '../src/terrain.js'

// Set up two entrances, then earn an actual marked return. Place the
// second worker beside one mouth or the other before the sugar arrives.
function pickup(east){
  const s=createGame(42),a=s.ants[0],fruit=s.foods[17]
  s.rooms=1
  s.sugar=6
  assert.ok(finishShaft(s))
  recruitOrder(s,'old')
  command(s,{type:'move',x:fruit.x,y:fruit.y})
  while(dist(a,fruit)>30&&s.time<20)step(s)
  command(s,{type:'food',id:fruit.id})
  while(!a.load&&s.time<21)step(s)
  assert.equal(a.load,'sugar')
  const b=worker(s)
  command(s,{type:'switch',id:b.id})
  if(east)command(s,{type:'move',x:s.shaft.x+45,y:s.shaft.y})
  const atShaft=()=>Object.values(s.recruit.cells).some(p=>dist(p,s.shaft)<88)
  while(s.time<33&&(!s.recruit.reports[fruit.id]||!atShaft()))step(s)
  assert.ok(atShaft()&&s.recruit.reports[fruit.id])
  return s
}

test('both entrances hear the same report but only the nearby sister smells the trail',()=>{
  const west=pickup(false),east=pickup(true)
  assert.deepEqual(west.recruit.reports,east.recruit.reports)
  assert.deepEqual(west.recruit.cells,east.recruit.cells)
  assert.match(recruitHTML(west),/Plum 18 .*scent by the east shaft/)
  for(const start of [west,east])for(const marked of [true,false]){
    const s=structuredClone(start),b=s.ants.find(a=>a.id===s.player)
    if(!marked)s.recruit.cells={}
    command(s,{type:'auto'})
    const clue=recruitSense(s,b).get(17)
    assert.equal(clue.amount,s.recruit.reports[17].amount)
    const near=start===east&&marked
    assert.equal(clue.score>0,near)
    assert.match(clue.why,near?/fresh scent nearby/:/nest report/)
    step(s)
    assert.equal(b.source,near?17:0)
  }
})
