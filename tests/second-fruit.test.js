import {campaign} from '../src/campaign.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame} from '../src/sim.js'
import {firstTripGoal,handoffGoal} from '../src/first-trip.js'
import {scoutGoal} from '../src/opening.js'

test('the West Bend scout can compare her discovery without replacing the peach lesson',()=>{
  const s=createGame(38628406),a=s.ants[0],f=s.foods[3]
  campaign(s)
  assert.equal(f.name,'Plum')
  Object.assign(s,{rooms:1,protein:1,firstTrip:{source:0,name:'Peach',repeat:true},
    opening:{id:a.id,active:true,role:'scout',beetle:9}})
  Object.assign(a,{task:'scout',role:'scout',auto:true})
  Object.assign(s.foods[0],{seen:true,taught:true})
  assert.equal(firstTripGoal(s,a)[2],'stores')
  f.seen=true
  const shift=scoutGoal(s,a)
  assert.equal(shift[2],'opening:end')
  assert.match(shift[1],/End the shift.*01 forage.*02 emerges/)
  Object.assign(a,{role:'general',task:'forage',source:1})
  s.opening.active=false
  const [title,hint,act]=firstTripGoal(s,a)
  assert.match(title,/Plum #4/)
  assert.match(hint,/02 will start on Peach.*Compare both trips/)
  assert.equal(act,'orders')
  a.haul={source:0,loads:1}
  assert.equal(handoffGoal(s,a)[2],'orders')
  for(const change of [{seen:false},{amount:0},{alarm:s.time+2}]){
    const before={...f}
    Object.assign(f,change)
    assert.equal(firstTripGoal(s,a)[2],'stores')
    Object.assign(f,before)
  }
  s.rooms=0
  assert.equal(firstTripGoal(s,a)[2],'stores')
  assert.equal(s.firstTrip.source,0)
})
