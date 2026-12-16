import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,order,site,visit,workers,releaseDestination,launch} from '../src/campaign.js'
import {initHistory} from '../src/history.js'
import {prepareHabitat} from '../src/ecology.js'
import {createGame,worker} from '../src/sim.js'
import {createLineage} from '../src/lineage.js'
import {starvationTime} from '../src/economy.js'
import {unlocks,lessonFor,lessons} from '../src/unlocks.js'
import {expeditionHTML} from '../src/expedition.js'
import {run} from './cultivar-run.js'

function family(){
  const w=campaign(createGame(42)),home=site(w),n=site(w,'garden'),s=createGame(43)
  w.unlocked=true
  Object.assign(n,{owner:'us',sim:s,parent:'home',ready:0})
  home.sim.sugar=24
  Object.assign(s,{lineage:createLineage('trail'),habitat:n.id,sugar:21,protein:8})
  prepareHabitat(s,n.id)
  initHistory(s)
  assert.ok(visit(w,n.id))
  return {w,home,n,s}
}
const atlas=(w,id=w.active)=>expeditionHTML(w,id,'','',false,unlocks(site(w).sim,w))

test('the lesson opens the linked daughter and prefers the active one without changing visits',()=>{
  const {w,s}=family()
  assert.equal(lessonFor(w,'network'),lessons.network)
  s.rooms=1
  visit(w,'home')
  assert.equal(lessonFor(w,'network')[2],'site:garden')
  assert.equal(w.active,'home')
  assert.equal(lessons.network[2],'campaign')
  const other=site(w,'house')
  Object.assign(other,{owner:'us',sim:site(campaign(createGame(44))).sim})
  other.sim.rooms=1
  visit(w,other.id)
  assert.equal(lessonFor(w,'network')[2],'site:house')
  assert.equal(lessonFor(w,'atlas'),lessons.atlas)
})

test('the first daughter unlocks independence after her chamber, with both possible targets named',()=>{
  const {w,s}=family()
  assert.doesNotMatch(atlas(w),/branch:garden/)
  s.rooms=1
  assert.match(atlas(w),/branch:garden.*Grant independence to Rose Garden/)
  assert.match(atlas(w,'home'),/branch:home.*Grant independence to Oak Hollow/)
  assert.doesNotMatch(atlas(w,'home'),/releaseHere/)
  visit(w,'home')
  assert.doesNotMatch(atlas(w),/branch:home/)
})

test('if home became independent the Atlas offers a real alternative only from a managed sister',()=>{
  const {w,n,s,home}=family()
  s.rooms=1
  order(w,'split',home.id)
  assert.doesNotMatch(atlas(w),/branch:garden|To grant independence/)
  const other=site(w,'house')
  Object.assign(other,{owner:'us',sim:site(campaign(createGame(44))).sim})
  assert.match(atlas(w),/visit Pantry Lane and select Rose Garden in the Atlas/)
  assert.match(order(w,'releaseHere',n.id),/No managed/)
  assert.equal(w.active,n.id)
  assert.ok(visit(w,other.id))
  assert.match(order(w,'split',n.id),/own lineage/)
})

test('a live shipment shows the wait instead of offering a direct release',()=>{
  const {w,n,s,home}=family()
  s.rooms=1
  assert.match(order(w,'supply',home.id),/sugar traveling/)
  assert.match(atlas(w),/wait for its parties, convoys/)
  assert.doesNotMatch(atlas(w),/branch:garden/)
  assert.match(order(w,'releaseHere',n.id),/Wait for/)
  assert.equal(w.trips.length,1)
})

test('returning from the active daughter equals visiting home then releasing her, including her cargo and orders',()=>{
  const {w,n,s,home}=family()
  const a=s.ants[0]
  a.load='sugar'
  a.auto=false
  home.aid=n.id
  n.delegated='standing'
  const other=structuredClone(w)
  assert.ok(visit(other,'home'))
  assert.match(order(other,'split',n.id),/own lineage/)
  assert.match(order(w,'releaseHere',n.id),/own lineage/)
  assert.deepEqual(w,other)
  assert.equal(a.load,'sugar')
  assert.ok(a.auto)
  assert.equal(home.aid,null)
  assert.equal(n.delegated,undefined)
  assert.equal(w.active,'home')
  assert.equal(n.owner,'kin')
  assert.match(order(w,'releaseHere',n.id),/No managed/)
  assert.deepEqual(w,other)
})

test('active release rechecks both nests at confirmation',()=>{
  for(const change of [
    ({home})=>home.owner='kin',
    ({home})=>home.owner='wild',
    ({home})=>home.sim.over=true,
    ({home})=>home.sim.incubation={},
    ({home})=>delete home.sim,
    ({s})=>s.over=true,
    ({n})=>n.owner='kin',
    ({w})=>visit(w,'home')
  ]){
    const context=family(),{w,n}=context
    assert.equal(releaseDestination(w,n).home,context.home)
    change(context)
    const before=structuredClone(w)
    assert.match(order(w,'releaseHere',n.id),/No managed/)
    assert.deepEqual(w,before)
  }
})

test('a departing queen, passing convoy or threat blocks handoff without mutating the active nest',()=>{
  for(const change of [
    ({s,w})=>{
      s.capacity=7
      while(workers(s)<6)worker(s)
      assert.match(launch(w,'creek',0),/Queen in flight/)
    },
    ({w})=>w.trips.push({kind:'move',from:'home',to:'garden'}),
    ({w})=>w.trips.push({kind:'supply',from:'creek',to:'home',route:['creek','garden','home']}),
    ({w})=>w.journey={},
    ({s})=>s.incursion={},
    ({s})=>s.reclaim={}
  ]){
    const context=family(),{w,n,s}=context
    s.rooms=1
    change(context)
    const before=structuredClone(w)
    assert.match(releaseDestination(w,n).blocked,/Wait for/)
    assert.match(order(w,'releaseHere',n.id),/Wait for/)
    assert.deepEqual(w,before)
  }
})

test('kin take the player back if the original nest falls on the first tick after a return',()=>{
  const {w,n,home}=family()
  Object.assign(home.sim,{sugar:0,hungry:starvationTime-.01})
  assert.match(order(w,'releaseHere',n.id),/own lineage/)
  run(w,1/30)
  assert.equal(home.owner,'wild')
  assert.equal(w.active,n.id)
  assert.equal(n.owner,'us')
  assert.ok(!n.sim.over)
})

test('an immediate reunion restores both sites and bills exactly one party',()=>{
  const {w,n,home}=family()
  const total=()=>home.sim.sugar+n.sim.sugar
  const before=total()
  assert.match(order(w,'releaseHere',n.id),/own lineage/)
  assert.equal(total(),before)
  assert.match(order(w,'reunite',n.id),/Reunion party to/)
  assert.match(order(w,'reunite',n.id),/on the trail/)
  assert.equal(total(),before-12)
  assert.equal(w.trips.length,1)
  run(w,25.1)
  assert.equal(w.active,'home')
  assert.equal(n.owner,'us')
  assert.equal(home.owner,'us')
  const after=total()
  assert.match(order(w,'reunite',n.id),/Choose an independent branch/)
  assert.equal(total(),after)
})
