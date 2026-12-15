import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {dist,point} from '../src/terrain.js'

for (const when of ['while outbound','after delivery']) {
  test('clearing a marked trail '+when+' releases the next carrier from the detour',()=>{
    let s=createGame(42)
    const marker={x:1220,y:850}
    const until=condition=>{
      for(let i=0;i<30*80&&!condition();i++) step(s)
      assert.ok(condition(),'timed out on '+s.ants[0].task)
    }
    const clear=()=>command(s,{type:'trail',id:0,points:null})

    command(s,{type:'move',...point(s.foods[0])})
    until(()=>s.foods[0].seen)
    command(s,{type:'home'})
    until(()=>s.ants[0].inside&&s.ants[0].task==='idle')
    command(s,{type:'trail',id:0,points:[marker]})
    command(s,{type:'food',id:0})
    until(()=>s.ants[0].task==='forage')
    if(when==='while outbound') clear()
    s=JSON.parse(JSON.stringify(s))
    // The worker already following the order still completes her trip.
    until(()=>dist(s.ants[0],marker)<1)
    until(()=>s.stats.delivered===1)
    if(when==='after delivery') clear()
    command(s,{type:'assign',id:0})
    command(s,{type:'auto'})
    until(()=>s.ants[0].task==='forage')
    assert.equal(s.ants[0].source,0)
    until(()=>{
      assert.ok(dist(s.ants[0],marker)>100,'old waypoint was learned again')
      return s.stats.delivered===2
    })
  })
}
