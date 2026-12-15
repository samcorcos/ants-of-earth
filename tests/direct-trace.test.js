import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {createGame,command} from '../src/sim.js'
import {openingOrder} from '../src/opening.js'
import {contactHTML} from '../src/contact.js'
import {run} from './contact.js'
import {dump,load} from '../src/save.js'

// Earn the first sighting on foot, before Worker 02 or Auto unlocks.
function firstContact(){
  const s=createGame(42),w=campaign(s),a=s.ants[0]
  function until(done,c){
    for(let i=0;i<30*30&&!done();i++){
      if(c)command(s,c)
      run(w,1/30)
    }
    assert.ok(done(),String(done))
  }
  command(s,{type:'move',x:1460,y:1060})
  until(()=>s.foods[0].seen)
  command(s,{type:'food',id:0})
  until(()=>s.stats.delivered===1)
  command(s,{type:'exit'})
  until(()=>!a.inside)
  until(()=>a.x>=2350,{type:'drive',dx:1,dy:0})
  until(()=>s.contact,{type:'drive',dx:0,dy:-1})
  until(()=>s.track.offer)
  assert.equal(s.issued,1)
  assert.match(contactHTML(s),/Trace it myself/)
  assert.doesNotMatch(contactHTML(s),/Moth/)
  return w
}

const first=firstContact()
function start(delay=0){
  const w=structuredClone(first),s=site(w).sim
  run(w,delay)
  openingOrder(s,'track-self-'+s.player,command)
  assert.ok(s.track.mission.direct)
  return w
}

test('personal trace saves and brings the first protein home without enabling Auto',()=>{
  const realm=start(),home=site(realm),active=home.sim
  delete home.sim
  const {s,realm:w}=load(dump({s:active,realm,muted:true,scents:true,pendingFood:null}))
  site(w).sim=s
  run(w,35)
  assert.match(s.track.report.reason,/Delivered Moth/)
  assert.equal(s.protein,1)
  assert.equal(s.ants[0].auto,false)
  assert.ok(s.foods[s.track.report.food].taught)
  assert.doesNotMatch(contactHTML(s),/See trails/)
})

test('a later trace risks crossing Red, and a stale trail can lead to an empty patch',()=>{
  for(const [delay,result] of [[15,/Driven off/],[35,/empty/]]){
    const w=start(delay),s=site(w).sim
    run(w,35)
    assert.match(s.track.report.reason,result)
    assert.equal(s.protein,0)
    assert.equal(s.ants[0].auto,false)
  }
})

test('recall stays manual and a stale click cannot replace a movement order',()=>{
  const s=site(start()).sim
  openingOrder(s,'track-stop',command)
  assert.equal(s.ants[0].task,'idle')
  assert.equal(s.ants[0].auto,false)
  const before=site(structuredClone(first)).sim
  command(before,{type:'move',x:2100,y:950})
  openingOrder(before,'track-self-'+before.player,command)
  assert.equal(before.track.mission,undefined)
  assert.deepEqual(before.ants[0].target,{x:2100,y:950})
})
