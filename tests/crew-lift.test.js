import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,advance} from '../src/campaign.js'
import {command,step,createGame} from '../src/sim.js'
import {initHistory,recordHistory} from '../src/history.js'
import {chooseTrip} from '../src/first-trip.js'
import {openingOrder,pairedFind,liftHint} from '../src/opening.js'

// Replay the desktop opening. The first worker stays on Peach Repeat,
// the second discovers the beetle and the third can leave foraging.
function prospect(){
  const s=createGame(42)
  initHistory(s)
  const w=campaign(s,'trail'),a=s.ants[0]
  function until(fn){
    while(!fn()){
      assert.ok(s.time<430,'Waiting for '+fn)
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
  }
  const at=t=>until(()=>s.time>=t)
  function scent(id){
    const f=s.foods[id]
    command(s,{type:'move',x:f.x,y:f.y})
    until(()=>f.seen)
    command(s,{type:'food',id})
  }
  scent(0)
  until(()=>s.stats.delivered===1)
  command(s,{type:'exit'})
  until(()=>!a.inside)
  scent(1)
  until(()=>a.inside&&a.load)
  command(s,{type:'feed'})
  until(()=>s.stats.fed)
  command(s,{type:'dig'})
  at(74)
  chooseTrip(s,1)
  at(181)
  command(s,{type:'exit'})
  at(190)
  command(s,{type:'food',id:0})
  at(204)
  command(s,{type:'exit'})
  at(213)
  scent(2)
  at(249)
  const scout=s.ants.find(b=>b.number===2&&!b.rival)
  openingOrder(s,'scout-'+scout.id+'-0',command)
  at(255)
  command(s,{type:'repeat',id:0})
  at(278)
  command(s,{type:'follow',id:scout.id})
  at(323)
  assert.ok(a.haul&&s.opening?.active)
  until(()=>pairedFind(s))
  return {s,a,scout,until,pair:pairedFind(s)}
}

test('a fresh scout can lift with Worker 03 without pulling 01 off Repeat',()=>{
  const {s,a,scout,pair,until}=prospect()
  const {partner,food}=pair
  assert.equal(partner.number,3)
  command(s,{type:'joinScout',id:food.id,partner:a.id})
  assert.ok(s.opening.active,'Reject stale partner')
  command(s,{type:'joinScout',id:food.id,partner:partner.id})
  assert.equal(s.opening.lift.partner,partner.id)
  assert.equal(a.haul.source,0)
  until(()=>scout.task==='waiting')
  assert.match(liftHint(s,scout),/Worker 03/)
  until(()=>s.opening.lift.back.length===2)
  assert.deepEqual(new Set(s.opening.lift.back),new Set([partner.id,scout.id]))
})

test('Auto leaves the meal to a player unloading, but serves it after cancellation',()=>{
  for(const cancel of [false,.2,.85]){
    const {s,scout,pair,until}=prospect()
    command(s,{type:'joinScout',id:pair.food.id,partner:pair.partner.id})
    until(()=>scout.load==='protein'&&s.larvae)
    const before=s.stats.fed
    const served=scout.career.fed
    command(s,{type:'feed'})
    until(()=>scout.task==='deposit'&&scout.progress>(cancel||.85))
    assert.equal(scout.afterDrop.type,'feed')
    if(cancel)command(s,{type:'cancel'})
    until(()=>s.stats.fed>before)
    assert.equal(scout.career.fed,served+(cancel?0:1))
    if(cancel){
      assert.equal(scout.load,'protein')
      assert.equal(scout.afterDrop,null)
      assert.ok(s.ants.some(b=>b.auto&&!b.rival&&b.career.fed===2))
      if(cancel===.2)assert.equal(pair.partner.career.fed,2)
    }
  }
})

test('a real late responder keeps the beetle pickup alive until arrival or recall',()=>{
  for(const outcome of ['lift','recall','alone']){
    const s=createGame(42),a=s.ants[0],f=s.foods[2]
    function until(done){
      while(!done()){
        assert.ok(s.time<235,'Waiting for '+done+' at '+s.time)
        step(s)
      }
    }
    // Leave about a minute before 02 emerges. Only the early start
    // has no possible partner during the entire wait.
    until(()=>s.time>=(outcome==='alone'?105:118))
    command(s,{type:'move',scentId:f.id,x:f.x,y:f.y,repeat:true})
    until(()=>a.task==='waiting')
    if(outcome==='alone'){
      until(()=>a.wait<=0)
      assert.equal(s.issued,1)
      assert.equal(a.task,'idle')
      assert.equal(f.amount,f.max)
      continue
    }
    until(()=>s.issued===2)
    assert.ok(a.wait>0&&a.wait<5)
    const b=s.ants.find(v=>!v.rival&&v!==a)
    command(s,{type:'help'})
    assert.match(liftHint(s,a),/Worker 02/)
    until(()=>a.wait<=0||a.load)
    assert.equal(a.task,'waiting')
    assert.match(liftHint(s,a),/Worker 02/)
    if(outcome==='recall'){
      command(s,{type:'switch',id:b.id})
      command(s,{type:'cancel'})
      step(s)
      assert.equal(a.task,'idle')
      assert.equal(f.amount,f.max)
    }else{
      until(()=>a.load)
      assert.equal(b.load,'protein')
      assert.equal(f.amount,f.max-2)
      until(()=>s.stats.delivered===2)
      assert.equal(s.protein,2)
    }
  }
})
