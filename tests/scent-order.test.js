import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,command} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {scentOrder} from '../src/scent-order.js'
import {mealScent} from '../src/meal-scent.js'
import {chooseTrip} from '../src/first-trip.js'

function start(seed=42,species='trail'){
  const s=createGame(seed)
  campaign(s,species)
  const a=s.ants[0]
  function send(id,repeat=true){
    const {x,y}=s.foods[id]
    command(s,{type:'move',x,y,scentId:id,repeat})
  }
  function until(done){
    for(let i=0;i<1800&&!done();i++)step(s)
    assert.ok(done(),a.task+' at '+s.time)
  }
  return {s,a,send,until,goal:()=>scentOrder(s,a,true,false)}
}

test('far gold stays selected while a different peach comes into view, then becomes the actual plum',()=>{
  const {s,a,send,until,goal}=start()
  send(17)
  assert.match(goal()[0],/far sweet/)
  until(()=>s.foods[0].seen)
  assert.equal(s.foods[17].seen,false)
  assert.match(goal()[0],/far sweet/)
  assert.match(goal()[1],/again to stop/)
  until(()=>a.task==='forage')
  assert.match(goal()[0],/Plum/)
  until(()=>a.load)
  assert.equal(goal(),undefined)
})

test('the receipt uses the selected scent, never hidden stock or the name of a hidden patch',()=>{
  for(const [seed,species] of [[42,'trail'],[73,'fungus']]){
    const {s,a,send,goal}=start(seed,species)
    send(0)
    assert.match(goal()[0],/near sweet/)
    send(2)
    assert.equal(a.scentId,2)
    for(const key of ['name','heavy','amount'])Object.defineProperty(s.foods[2],key,{get(){assert.fail(key)}})
    assert.match(goal()[0],/savory/)
    assert.match(scentOrder(s,a,false,false)[1],/hidden/)
    assert.ok(goal()[1].length<=140)
  }
})

test('one trip, interruption and a solo beetle do not advertise an active repeat',()=>{
  const {s,a,send,until,goal}=start()
  send(0,false)
  assert.match(goal()[1],/One trip/)
  command(s,{type:'move',x:1100,y:1210})
  assert.equal(goal(),undefined)
  send(2)
  until(()=>a.task==='forage')
  assert.match(goal()[0],/partner/)
  until(()=>a.task==='waiting')
  assert.equal(goal(),undefined)
})

test('after teaching an idle worker can pick the observed northwest scent, never the unobserved one',()=>{
  mealScent.clear()
  const {s,a,send,until}=start()
  send(17,false)
  until(()=>s.stats.delivered===1)
  command(s,{type:'exit'})
  until(()=>!a.inside&&a.task==='idle')
  chooseTrip(s,17,true)
  assert.equal(s.firstTrip?.source,17)
  assert.equal(mealScent.goal(s,a,true),undefined)
  mealScent.observe(s,a,s.foods[2])
  assert.equal(mealScent.goal(s,a,true),undefined)
  mealScent.observe(s,a,s.foods[1])
  const signal=mealScent.goal(s,a,true)
  assert.match(signal[1],/^Pick a savory scent northwest/)
  assert.doesNotMatch(signal[1],/Moth|Beetle/)
  assert.equal(mealScent.goal(s,a,false),undefined)
  mealScent.observe(s,a,s.foods[1])
  mealScent.take(s,a,true,1,(type,data)=>command(s,{type,...data}),assert.fail)
  assert.equal(a.scentId,1)
  assert.equal(s.firstTrip.source,17)
})
