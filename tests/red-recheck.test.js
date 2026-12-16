import test from 'node:test'
import assert from 'node:assert/strict'
import {command} from '../src/sim.js'
import {site} from '../src/campaign.js'
import {dist} from '../src/terrain.js'
import {gateRadius} from '../src/red-gate.js'
import {play,resume,guard,red,report,board,opening} from './red-recheck.js'

test('a repeated sighting turns a lone Red before another tie and only a gate return informs the nest',()=>{
  const w=opening(),walking=resume(w)
  const s=play(w,243.2)
  assert.equal(red(s).task,'forage')
  assert.equal(report(s).guarded,undefined)
  // Isolation checks fork the earned approach. None of these edits funds the replay.
  for(const change of [
    v=>{delete report(v).defeat},
    v=>{delete report(v).lone},
    v=>{report(v).lone-=2},
    v=>{report(v).at=v.time},
    v=>{report(v).amount--},
    v=>{red(v).reports[8].amount=0},
    v=>{red(v).reports[8].at=0},
    v=>{red(v).raidMate=44},
    v=>{Object.assign(red(v),{x:guard(v).x+60,y:guard(v).y})},
    v=>{Object.assign(v.ants.find(a=>a.rival&&a.number===2),{x:guard(v).x+90,y:guard(v).y})}
  ]){
    const branch=structuredClone(w),v=site(branch).sim
    change(v)
    play(branch,243.4)
    assert.equal(red(v).task,'forage',String(change))
  }
  const hidden=structuredClone(w)
  site(hidden).sim.foods[8].amount=0
  assert.equal(red(play(hidden,243.4)).task,'move','unknown distant depletion cannot change this decision')
  play(w,243.4)
  assert.ok(dist(red(s),s.rival)>gateRadius&&report(s).guarded>s.time)
  assert.equal(red(s).task,'move')
  assert.equal(board(s).guarded,undefined)
  assert.match(s.events.at(-1).text,/Peach 7 again and turned back empty/)
  const returned=resume(w)
  assert.equal(board(play(returned,247)).guarded,undefined)
  const later=play(returned,247.2)
  assert.ok(dist(red(later),later.rival)<gateRadius&&board(later).guarded>later.time)
  play(returned,250)
  assert.deepEqual([red(later).task,red(later).source,guard(later).career.escapes],['forage',8,1])

  // The post is still assigned. Personally walking the same worker just before
  // the second visit leaves her close by, yet Red can take the fruit.
  const v=site(walking).sim,f=v.foods[6]
  command(v,{type:'switch',id:guard(v).id})
  command(v,{type:'move',x:f.x+140,y:f.y+90})
  play(walking,243.4)
  assert.ok(v.wood?.source===6&&guard(v).moving&&dist(guard(v),f)<40)
  assert.equal(red(v).task,'forage')
  play(walking,246.2)
  assert.equal(red(v).load,'sugar')
  assert.equal(f.amount,s.foods[6].amount-1)
})
