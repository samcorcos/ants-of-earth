import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {initHistory,recordHistory} from '../src/history.js'
import {beginHandoff,handoffMessage} from '../src/handoff.js'

test('Worker 02 carries a meal home while 01 opens the first chamber',()=>{
  const s=createGame(42)
  initHistory(s)
  while(s.time<181){step(s);recordHistory(s)}
  const e=s.events.find(e=>e.kind==='birth')
  const a=s.ants.find(b=>b.id===e.id)
  assert.equal(beginHandoff(s,e),true)
  assert.equal(beginHandoff(s,e),false)
  assert.equal(beginHandoff(s,{...e,number:3}),false)
  const record=s.history.handoff
  assert.equal(record.id,a.id)
  command(s,{type:'dig'})
  while(!a.load&&s.time<197)step(s)
  assert.equal(a.load,'protein')
  assert.match(handoffMessage(s,a,record),/bringing protein/)
  Object.assign(record,{load:a.load,patch:s.foods[a.source].name.toLowerCase()})
  const first=s.ants.find(b=>b.id===s.player)
  while(first.task!=='dig'&&s.time<197)step(s)
  assert.equal(first.task,'dig')
  assert.equal(a.load,'protein')
  while(!first.career.dug&&s.time<200)step(s)
  assert.equal(first.career.dug,1)
  assert.equal(s.rooms,1)
  assert.equal(a.career.delivered,0)
  while(!a.career.delivered&&s.time<210)step(s)
  assert.equal(a.career.delivered,1)
  assert.match(handoffMessage(s,a,record),/1 protein from the moth/)
  command(s,{type:'follow',id:a.id})
  assert.equal(s.player,a.id)
  assert.ok(a.auto)
})

test('no misleading handoff for satellite workers or inactive workers',()=>{
  const s=createGame(42)
  initHistory(s)
  const event={id:s.player,number:2}
  assert.equal(beginHandoff(s,event),false)
  s.habitat='garden'
  assert.equal(beginHandoff(s,event),false)
  assert.equal(s.history.handoff,undefined)
})

test('a lean start prompts scouting for sugar instead of an unaffordable dig',()=>{
  const s=createGame(42,'lean')
  s.sugar=0
  assert.match(handoffMessage(s,{task:'scout'},{}),/sweet scent/)
})
