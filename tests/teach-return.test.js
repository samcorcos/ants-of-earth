import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crossing} from './bend-run.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {rememberBend,taughtReturn,forgetBend} from '../src/old-trail.js'
import {run} from './contact.js'

test('a rescued plum route can save Worker 02 a load or put her in Red’s path',()=>{
  const w=crossing(),n=site(w),s=n.sim,a=s.ants.find(a=>a.id===s.player)
  command(s,{type:'bend',x:a.x-280,y:a.y})
  rememberBend(s,a)
  assert.equal(taughtReturn(n),undefined)
  for(let i=0;i<500&&a.load;i++)run(w,.1)
  const draft=taughtReturn(n,true)
  assert.equal(draft.id,17)
  assert.match(draft.title,/49s vs ~47s direct/)
  assert.equal(taughtReturn(n,true),undefined)
  assert.deepEqual(taughtReturn(n),draft)
  assert.ok(!s.foods[17].planned)
  function send(delay,teach,seconds){
    const w2=structuredClone(w),s2=site(w2).sim
    run(w2,delay)
    if(teach)command(s2,{type:'trail',id:draft.id,points:draft.points})
    command(s2,{type:'assign',id:draft.id})
    const restored=JSON.parse(JSON.stringify(w2))
    const home=site(restored).sim,sister=home.ants.find(a=>!a.rival&&a.number===2)
    const before=sister.career.delivered
    run(restored,seconds)
    return {delivered:sister.career.delivered-before,sugar:home.sugar,health:sister.health}
  }
  const direct=send(0,false,105),taught=send(0,true,105)
  assert.equal(direct.delivered,1)
  assert.equal(taught.delivered,2)
  assert.ok(direct.health<taught.health&&direct.sugar<taught.sugar)
  // Hold Orders three seconds. Contact moves and the first load is now safer
  // on the original trail. Compare before either worker can try a second time.
  const late=send(3,true,49),keep=send(3,false,49)
  assert.equal(keep.delivered,1)
  assert.equal(late.delivered,0)
  assert.ok(late.sugar<keep.sugar)
  forgetBend(s,s.foods[17])
  assert.equal(taughtReturn(n),undefined)
})

test('a lost return supplies no route draft',()=>{
  const w=crossing(187),n=site(w),s=n.sim,a=s.ants.find(a=>a.id===s.player)
  command(s,{type:'bend',x:a.x,y:a.y+280})
  rememberBend(s,a)
  run(w,40)
  assert.ok(a.career.escapes)
  assert.equal(taughtReturn(n),undefined)
})
