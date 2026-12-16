import test from 'node:test'
import assert from 'node:assert/strict'
import {site} from '../src/campaign.js'
import {firstForecast} from '../src/first-patch.js'
import {patchPlan} from '../src/patch-routes.js'
import {learnedWalk} from '../src/trail-origin.js'
import {route} from '../src/terrain.js'
import {collect,opened} from './east-peach-run.js'

test('the paid shortcut feeds a hungry colony sooner but the marked rim brings home more of a finite peach',()=>{
  const w=opened('north'),s=site(w).sim
  const before=JSON.stringify(w),p=patchPlan(s,s.player)
  const preview=firstForecast(s,s.foods[0],p.bridge,false,false)
  assert.match(preview.detail,/Worker 1 .*via main .*Trunk \+1/)
  assert.match(preview.tip,/East ~10s without \+1/)
  assert.equal(preview.duration(p.direct),p.east.direct)
  assert.equal(preview.duration(p.bridge),p.east.bridge)
  assert.equal(JSON.stringify(w),before)
  const fast=collect(w,'east'),marked=collect(w,'rim')
  assert.deepEqual(fast.walk,[1510,1510])
  assert.deepEqual(marked.walk,[1150,1150])
  assert.equal(fast.extra,0)
  assert.equal(marked.extra,1)
  assert.ok(fast.empty<marked.empty&&fast.first<marked.first)
  assert.ok(fast.depleted<marked.depleted)
  assert.ok(fast.sugar[270]>marked.sugar[270])
  assert.ok(fast.sugar[420]<marked.sugar[420])
  assert.equal(fast.extraSugar,0)
  assert.equal(marked.extraSugar,16)
  assert.deepEqual(marked.pickedByRed,[])

  const exposed=collect(w,'direct',270)
  assert.match(exposed.warning[1],/lone sister/)
  assert.ok(exposed.warning[0]<exposed.report&&exposed.report<exposed.pair)
  assert.equal(exposed.pickedByRed.length,2)
  assert.ok(exposed.pair<exposed.pickedByRed[0])
  const manual=collect(w,'foot',180)
  assert.deepEqual(manual.walk,[1510,1150])
  assert.ok(manual.first>fast.first&&manual.first<exposed.first)
  assert.equal(manual.extra,1)
})

test('canal trips include both climbs, and a busy worker does not get an immediate Repeat estimate',()=>{
  const w=opened('canal','mesh'),s=site(w).sim,a=s.ants[0]
  const p=patchPlan(s,a.id),preview=firstForecast(s,s.foods[0],p.direct,false,false)
  assert.equal(p.east.seconds,12)
  assert.doesNotMatch(preview.detail+preview.tip,/Trunk|\+1/)
  assert.equal(patchPlan(s,a.id+1).east,undefined)
  for(const patch of [{task:'dig'},{auto:true},{inside:false},{load:'protein'},{walked:[]},{health:.5}]){
    const busy={...s,ants:[{...a,...patch}]}
    assert.equal(patchPlan(busy,a.id).east,undefined)
    assert.equal(firstForecast(busy,s.foods[0],p.direct,false,false),undefined)
  }
  const fast=collect(w,'east',180),marked=collect(w,'direct',180)
  assert.ok(fast.first<marked.first)
  assert.equal(fast.extra,0)
  assert.equal(marked.extra,0)
})

test('crop the recorded connection to a side gate only when it matches the synthetic approach',()=>{
  const home={x:1150,y:1200},shaft={x:1510,y:1240},peach={x:1550,y:1200}
  const s={home,shaft,obstacles:[{x:1300,y:1210,r:40}]}
  const bends=route(s,home,shaft)
  assert.ok(bends.length>1)
  const line=[...bends,shaft,peach]
  assert.deepEqual(learnedWalk(s,{taught:true,line}),[shaft,peach])
  for(const points of [[home,...line],[peach,shaft,shaft,home],[shaft,peach]]){
    assert.deepEqual(learnedWalk(s,{taught:true,line:points}),[home,...points])
  }
  assert.equal(learnedWalk(s,{taught:false,line}),undefined)
})
