import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site} from '../src/campaign.js'
import {createGame,command} from '../src/sim.js'
import {contactHTML} from '../src/contact.js'
import {openingOrder} from '../src/opening.js'
import {load,dump} from '../src/save.js'
import {run} from './contact.js'

function firstCarrier(){
  const s=createGame(42,'crossing'),w=campaign(s)
  // The second sweet scent east of the entrance. No positions or jobs set.
  const f=s.foods[6]
  command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
  run(w,8)
  assert.equal(s.issued,1)
  assert.equal(s.rival.seen,false)
  assert.ok(s.ants[0].haul&&!s.ants[0].load)
  return w
}
const action=s=>contactHTML(s).match(/opening:(track-tail-repeat-[\d-]+)/)?.[1]
const rejoin=w=>{
  const realm=structuredClone(w),s=site(realm).sim
  delete site(realm).sim
  const copy=load(dump({s,realm}))
  site(copy.realm).sim=copy.s
  return copy.realm
}

test('see a carrier while on the first Repeat and trade the route for a real gate observation',()=>{
  const w=rejoin(firstCarrier()),s=site(w).sim,a=s.ants[0]
  assert.match(contactHTML(s),/Red carrying sugar · in sight.*End Repeat.*shadow.*Keep hauling/)
  const key=action(s)
  assert.ok(key)
  openingOrder(s,key,command)
  assert.equal(a.task,'shadow')
  assert.equal(a.haul,undefined)
  assert.equal(s.rival.seen,false)
  run(w,10)
  assert.equal(s.rival.seen,true)
  assert.equal(s.issued,1)
  assert.equal(s.stats.delivered,0)
  assert.ok(s.foods[7].seen)
  assert.match(contactHTML(s),/Watch exits/)
  run(w,7)
  assert.equal(a.health,.65,'remaining in the entrance can still get her hurt')
})

test('Keep hauling leaves the whole route alone, delivers and starts the next run',()=>{
  const w=firstCarrier(),s=site(w).sim,a=s.ants[0]
  const before=structuredClone(a)
  openingOrder(s,'track-dismiss',command)
  assert.deepEqual(a,before)
  assert.equal(contactHTML(s),'')
  run(w,25)
  assert.equal(s.rival.seen,false)
  assert.equal(s.stats.delivered,1)
  assert.equal(a.haul.source,6)
  assert.equal(a.haul.loads,1)
  assert.equal(a.auto,true)
  assert.equal(s.lastHaul,undefined)
})

test('the offer cannot cancel a later route or interrupt a loaded worker',()=>{
  for(const changed of ['route','load']){
    const w=firstCarrier(),s=site(w).sim,a=s.ants[0],key=action(s)
    if(changed==='route')command(s,{type:'repeat',id:0})
    else run(w,3.2)
    assert.ok(changed==='route'?a.haul.source===0:a.load==='sugar')
    const before=structuredClone(a)
    assert.match(openingOrder(s,key,command),/orders unchanged/)
    assert.deepEqual(a,before)
  }
})
