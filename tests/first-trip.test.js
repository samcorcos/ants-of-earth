import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {initHistory,recordHistory} from '../src/history.js'
import {campaign,advance} from '../src/campaign.js'
import {chooseTrip,firstTripHTML} from '../src/first-trip.js'
import {nestTargets,nestClick} from '../src/nest.js'
import {handoffMessage} from '../src/handoff.js'
import {ordersHTML} from '../src/orders.js'
import {unlocks} from '../src/unlocks.js'

function start(mode='oak'){
  const s=createGame(42,mode)
  initHistory(s)
  const w=campaign(s,'trail')
  const a=s.ants.find(v=>v.id===s.player)
  function until(condition){
    while(!condition()){
      assert.ok(s.time<405,'Timed out in '+a.task)
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
  }
  function gather(id){
    const f=s.foods[id]
    command(s,{type:'move',x:f.x,y:f.y})
    until(()=>f.seen)
    command(s,{type:'food',id})
  }
  function nursery(){
    const target=nestTargets(s,1280,720).find(t=>t.type==='feed')
    return nestClick(s,target.x,target.y,1280,720)
  }
  assert.equal(firstTripHTML(s),'')
  gather(0)
  until(()=>s.stats.delivered===1)
  command(s,{type:'exit'})
  until(()=>!a.inside)
  gather(1)
  until(()=>a.inside&&a.load)
  assert.equal(nursery().type,'feed')
  command(s,nursery())
  until(()=>s.stats.fed===1)
  assert.equal(nursery().type,'stores')
  command(s,{type:'dig'})
  assert.match(firstTripHTML(s),/Peach #1 .*Moth #2/)
  return {s,a,until,gather}
}

test('the first worker can teach while digging, then follow, retake and feed',()=>{
  const {s,a,until}=start()
  chooseTrip(s,0)
  assert.equal(s.firstTrip.source,0)
  chooseTrip(s,-1)
  assert.equal(s.firstTrip,undefined)
  chooseTrip(s,1)
  assert.equal(s.firstTrip.source,1)
  assert.notEqual(a.task,'idle')
  until(()=>s.issued===2)
  assert.equal(firstTripHTML(s),'')
  const b=s.ants.find(v=>!v.rival&&v.number===2)
  assert.equal(b.source,1)
  assert.equal(b.load,null)
  assert.match(handoffMessage(s,b,{}),/your moth trail/)
  command(s,{type:'follow',id:b.id})
  until(()=>b.load)
  assert.equal(b.auto,true)
  command(s,{type:'auto'})
  command(s,{type:'feed'})
  until(()=>b.career.fed===1)
  assert.equal(b.auto,false)
  assert.match(handoffMessage(s,b,{}),/You stored 1 protein from the moth and fed a larva/)
})

test('no sugar on emergence releases a protein assignment to ordinary priorities',()=>{
  const {s,until}=start('lean')
  chooseTrip(s,1)
  until(()=>s.rooms===1)
  command(s,{type:'dig'})
  until(()=>s.issued===2)
  assert.equal(s.firstTrip.blocked,'no sugar left')
  const b=s.ants.find(v=>!v.rival&&v.number===2)
  until(()=>b.career.delivered===1)
  assert.equal(b.career.firstTrip.load,'sugar')
  assert.match(handoffMessage(s,b,{}),/First trail unavailable.*2 sugar/)
})

test('teaching a moth run brings forward nursing at the cost of depleted sugar in Lean',()=>{
  function play(id){
    const {s,until}=start('lean')
    chooseTrip(s,id)
    let emptyTicks=0,meal
    until(()=>{
      if(!s.sugar)emptyTicks++
      if(!meal&&s.stats.fed>1)meal=s.time
      return s.time>=400
    })
    return {meal,empty:emptyTicks/30}
  }
  const peach=play(0),moth=play(1)
  assert.ok(peach.meal-moth.meal>15)
  assert.ok(moth.empty-peach.empty>20)
})

test('depleting a taught patch warns before emergence and reports the fallback meal',()=>{
  const {s,until}=start()
  chooseTrip(s,1)
  until(()=>s.rooms===1)
  command(s,{type:'repeat',id:1})
  until(()=>s.foods[1].amount===0)
  assert.match(firstTripHTML(s),/Moth #2 · empty.*Pick another trail/)
  until(()=>s.stats.delivered===4)
  command(s,{type:'cancel'})
  until(()=>s.issued===2)
  const b=s.ants.find(v=>!v.rival&&v.number===2)
  assert.equal(s.firstTrip.blocked,'empty')
  until(()=>b.career.fed===1)
  assert.match(handoffMessage(s,b,{}),/empty.*fed a larva/)
})

test('a queued colony focus respects the first trip and then takes effect',()=>{
  for(const taught of [false,true]){
    const {s,until}=start()
    until(()=>s.rooms===1)
    if(taught)chooseTrip(s,1)
    command(s,{type:'assign',id:0})
    assert.equal(s.focus,0)
    until(()=>s.issued===2)
    const sister=s.ants.find(a=>!a.rival&&a.number===2)
    until(()=>sister.career.delivered===1)
    assert.equal(sister.career.firstTrip.source,taught?1:0)
    until(()=>sister.load)
    assert.equal(sister.source,0)
    until(()=>sister.career.delivered===2)
    assert.equal(sister.career.firstTrip.source,taught?1:0)
    assert.equal(s.focus,0)
  }
})

test('a lone survivor can still use Auto without waiting for another emergence',()=>{
  const {s,a,until}=start()
  chooseTrip(s,1)
  until(()=>s.issued===2)
  const sister=s.ants.find(b=>!b.rival&&b.number===2)
  command(s,{type:'switch',id:sister.id})
  s.ants=s.ants.filter(b=>b!==a)
  s.stats.lost++
  const panel=ordersHTML(s,(key,label)=>label,unlocks(s,campaign(s)))
  assert.match(panel,/Needs Auto/)
  assert.doesNotMatch(panel,/Queue colony|After emergence|set in Brood/)
})
