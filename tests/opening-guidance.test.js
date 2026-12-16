import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,launch} from '../src/campaign.js'
import {createGame,worker,command} from '../src/sim.js'
import {drawOpening,openingOrder} from '../src/opening.js'
import {expeditionHTML} from '../src/expedition.js'
import {habitatGoal,unlocks} from '../src/unlocks.js'
import {prepareHabitat,ecologyView} from '../src/ecology.js'

test('an offered shift cannot silently pass to another worker under pointer or focus',()=>{
  const s=createGame(42),w=campaign(s),two=worker(s)
  worker(s)
  s.stats.delivered=1
  s.history.handoff={dismissed:true}
  s.foods[0].seen=true
  let held
  const card={
    contains:()=>false,
    querySelector(selector){return held&&selector.includes(held.state)?held:null}
  }
  globalThis.document={getElementById:id=>id==='opening'?card:null}
  try{
    for(const [state,job] of [[':hover','scout'],[':focus','carrier']]){
      two.role='general'
      drawOpening(s,w,false)
      const act='opening:'+job+'-'+two.id+'-0'
      assert.ok(card.innerHTML.includes('data-act="'+act+'"'))
      held={state,dataset:{act}}
      two.role='nurse'
      drawOpening(s,w,false)
      assert.match(card.innerHTML,/Worker 02 · Two minutes/)
      assert.match(openingOrder(s,act.split(':')[1],command),/staffing changed/)
      assert.ok(!s.opening?.active)
      held=null
      drawOpening(s,w,false)
      assert.match(card.innerHTML,/Worker 03 · Two minutes/)
      held={state,dataset:{act}}
      drawOpening(s,w,true)
      assert.equal(card.hidden,true)
      held=null
    }
  }finally{
    delete globalThis.document
  }
})

test('the plum route at five workers shows the actual flight clock and keeps a competing queen visible',()=>{
  const s=createGame(42),w=campaign(s)
  for(let i=0;i<4;i++)worker(s)
  s.sugar=18
  s.protein=7
  Object.assign(s.border,{view:{marks:3,at:s.time},ours:{strength:3,at:s.time}})
  const panel=()=>expeditionHTML(w,'house','','',false,unlocks(s,w))
  assert.match(panel(),/flyPass/)
  assert.match(panel(),/Regular flights need six workers. The plum shortcut is open/)
  launch(w,'house',2,true)
  assert.match(panel(),/Mating flight → Pantry Lane · 26s/)
  assert.doesNotMatch(panel(),/35 SECONDS|A queen costs/)
  w.trips.push({...w.trips[0],kind:'red',duration:30})
  assert.match(panel(),/Red lands in 30s. Your queen lands in 26s/)
})

test('a new kitchen shows the one-load alternative before and during breakfast',()=>{
  const s=createGame(42)
  prepareHabitat(s,'house')
  for(const t of [16,84]){
    s.ecology.age=t
    assert.match(ecologyView(s).detail,/3 loads or 1 at breakfast/)
    assert.match(habitatGoal(s),/three jam loads or one during breakfast/)
  }
  s.ecology.breakfast=1
  assert.match(habitatGoal(s),/Keep workers off exposed tiles/)
})
