import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {command,createGame,step} from '../src/sim.js'

// Depleted fruit is reserved by a carrier. When the climate closes there
// must be no prey updates or new falls, even on the two adjacent due seconds.
test('a returning worker crosses the prey and fruit clocks in their original phases',()=>{
  for(const closed of [false,true]){
    let s=createGame(42)
    const fruit=s.foods[6]
    fruit.seen=true
    Object.assign(s.ants[0],{x:fruit.x,y:fruit.y})
    command(s,{type:'food',id:fruit.id})
    for(let i=0;i<90&&!s.ants[0].load;i++)step(s)
    assert.equal(s.ants[0].load,'sugar')
    s.tick=3599*30
    s.time=3599
    if(closed)s.climate={closed:true}
    for(const f of s.foods)f.amount=0
    for(let i=0;i<60;i++){
      if(i===30)s=JSON.parse(JSON.stringify(s))
      step(s)
    }
    assert.equal(s.ants[0].load,'sugar')
    assert.equal(s.foods[6].amount,0)
    assert.equal(s.lastPrey,closed?undefined:3600)
    assert.equal(s.lastFall,closed?undefined:3601)
    assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),closed?
      '72dbf30f5f3e0928c0e987dbebbb5b2ea7b4d2e6b6310ca7c5a8c02a8aca7786':
      '078b215f4240b2376c93b061101269fb6d6b3d68cc680e91fcd26d341c48ed0c')
  }
})
