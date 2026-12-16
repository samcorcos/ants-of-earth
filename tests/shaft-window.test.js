import test from 'node:test'
import assert from 'node:assert/strict'
import {site} from '../src/campaign.js'
import {lineageOrder} from '../src/lineage.js'
import {patchPlan} from '../src/patch-routes.js'
import {firstForecast,shaftChoice} from '../src/first-patch.js'
import {approach,build} from './shaft-window-run.js'

test('only an inbound marked worker can preview a repeat, and the current load stays on course',()=>{
  const w=approach('north'),s=site(w).sim,a=s.ants[0],f=s.foods[0],before=JSON.stringify(w)
  const p=patchPlan(s,a.id)
  assert.equal(p.next.load,2)
  assert.equal(p.next.id,a.id)
  assert.equal(shaftChoice(s,a)[2],'orders')
  assert.equal(shaftChoice({...s,rooms:0},a),undefined)
  assert.equal(patchPlan(s,a.id+1).next,undefined)
  assert.equal(firstForecast(s,f,p.bridge,true,true),undefined)
  assert.equal(JSON.stringify(w),before)
  for(const patch of [{inside:true},{grip:true},{inspecting:true},{afterDrop:{type:'dig'}},
    {path:[]},{auto:false},{load:null},{task:'flee'},{haul:null},{source:1},{health:.6},{traffic:{pace:.55}}]){
    const other={...s,ants:[{...a,...patch}]}
    assert.equal(firstForecast(other,f,p.direct,false,false),undefined)
    assert.equal(patchPlan(other,a.id).next,undefined)
    assert.equal(shaftChoice(other,other.ants[0]),undefined)
  }
  assert.equal(shaftChoice({...s,foods:[{...f,amount:0}]},a),undefined)
  for(const patch of [{issued:2},{rooms:0},{incoming:1},{brood:[{stage:'pupa',progress:.99}]}]){
    assert.doesNotMatch(patchPlan({...s,...patch},a.id).next.hint,/shaft/)
  }
})

test('opposite banks and canal, switching the next route can save the shaft or miss upkeep',()=>{
  for(const name of ['north','south','canal']){
    const w=approach(name)
    for(const order of ['direct','rim']){
      const r=build(w,order)
      const quick=(name!=='canal')===(order==='rim')
      assert.ok(r.first-r.start>10&&r.second-r.queued>13)
      assert.equal(r.opened,quick)
      assert.equal(r.cue,quick?'Shaft or another load?':'One more load?')
      assert.equal(r.sugar,quick?0:5)
      assert.match(r.note,/6-sugar shaft/)
      assert.match(r.tip,quick?/empty the pantry/:/upkeep/i)
      // Switching to the default policy while the sister is loaded
      // can supply the missing sugar even if the next path changes.
      const trunk=structuredClone(w)
      lineageOrder(site(trunk).sim,'trunk')
      const marked=build(trunk,order)
      assert.equal(marked.second,r.second)
      assert.equal(marked.bonus,1)
      assert.equal(marked.opened,true)
      assert.equal(marked.cue,'Shaft or another load?')
      assert.equal(marked.sugar,quick?1:0)
      assert.match(marked.note,/Trunk line/)
      assert.match(marked.tip,quick?/leave just 1 sugar/:/empty the pantry/)
    }
  }
})

test('if both routes miss the reserve, Trunk can still pay at unloading',()=>{
  const w=approach('north','trunk',25),r=build(w,'direct')
  assert.ok(r.queued<150&&r.second>150)
  assert.equal(r.bonus,1)
  assert.ok(r.opened)
  assert.equal(r.cue,'Shaft or another load?')
  assert.match(r.note,/Trunk line .*empty the pantry/)
  assert.doesNotMatch(r.note,/within/)
})

test('the Trunk pair needs two actual marked pickups, and a funded shaft can still empty storage',()=>{
  const w=approach('north','trunk')
  const keep=build(w,'direct')
  const clear=build(w,'free')
  assert.equal(keep.bonus,1)
  assert.ok(keep.opened&&keep.sugar===0)
  assert.equal(clear.bonus,0)
  assert.ok(!clear.opened&&clear.sugar===5)
})
