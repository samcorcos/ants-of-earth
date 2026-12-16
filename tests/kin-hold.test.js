import assert from 'node:assert/strict'
import test from 'node:test'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {site,visit,order,launch,advance,cost} from '../src/campaign.js'
import {worker} from '../src/sim.js'
import {flightTerms,kinFlightStep,kinWarning} from '../src/kin-flight.js'
import {dump,load,loadArchive} from '../src/save.js'

const fixture=gunzipSync(readFileSync(new URL('./fixtures/saves/kin-notice-v8.json.gz',import.meta.url))).toString()
const clock=w=>[w.tick,w.time]
const pay=s=>[s.sugar,s.protein,s.queensSent]
const step=(w,a,depart=assert.fail)=>kinFlightStep(w,a,cost,depart,()=>{})
const read=(raw=fixture)=>{
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function save(w){
  const realm=structuredClone(w),s=site(realm).sim
  delete site(realm).sim
  return dump({s,realm})
}
function back(){
  const w=read(),g=site(w),h=site(w,'home'),n=site(w,'house')
  const plan={...h.intent}
  assert.equal(h.kinHold,undefined)
  assert.match(flightTerms(w,h),/Keep Oak Hollow under your control for 45s.*Pantry Lane/)
  const before=[...clock(w),...pay(g.sim),...pay(h.sim)]
  assert.match(order(w,'steward',h.id),/Following Oak Hollow/)
  assert.deepEqual([...clock(w),...pay(g.sim),...pay(h.sim)],before)
  assert.equal(kinWarning(w,n),undefined)
  assert.equal(h.intent,undefined)
  assert.deepEqual(h.kinHold,plan)
  assert.match(flightTerms(w,h),/resume its Pantry Lane flight in 45s/)
  return {w,g,h,n,plan}
}

test('a free reversal resumes the same notice, even if saved and repeated one tick before departure',()=>{
  const {w,plan}=back()
  // Unit check of the last tick. clutch-reunion.js also plays through the full interval.
  w.time=plan.at-1/30
  w.tick=Math.round(w.time*30)
  const r=read(save(w)),h=site(r),g=site(r,'garden'),n=site(r,'house')
  const before=[...clock(r),...pay(h.sim),...pay(g.sim)]
  for(let i=0;i<3;i++){
    assert.match(flightTerms(r,h),/in 1s/)
    assert.match(order(r,'steward',g.id),/Following Rose/)
    assert.deepEqual(h.intent,plan)
    assert.equal(h.kinHold,undefined)
    assert.equal(kinWarning(r,n).seconds,1)
    if(i<2)assert.match(order(r,'steward',h.id),/Following Oak/)
  }
  assert.deepEqual([...clock(r),...pay(h.sim),...pay(g.sim)],before)
  const [s,p,sent]=pay(h.sim)
  step(r,h)
  r.time=plan.at
  const depart=(w,a,b,index)=>{
    assert.equal(b,n)
    assert.match(launch({...w,active:a.id},b.id,index),/independent queen/)
  }
  step(r,h,depart)
  step(r,h)
  assert.deepEqual(pay(h.sim),[s-10,p-2,sent+1])
  assert.equal(r.trips.filter(t=>t.kind==='kin'&&t.to===n.id).length,1)
  assert.ok(!h.kinHold&&!h.intent)
})

test('remaining under control prevents the flight, and a later split must give fresh notice',()=>{
  const {w,g,h,plan}=back()
  const before=pay(h.sim)
  w.time=plan.at
  step(w,h)
  assert.ok(!h.kinHold&&!h.intent)
  assert.deepEqual(pay(h.sim),before)
  assert.match(order(w,'steward',g.id),/Following Rose/)
  assert.ok(!h.intent)
  step(w,h)
  assert.equal(h.intent.at,plan.at+45)
})

test('there is no stale promise if the source, destination or proposed crossing changes',()=>{
  for(const breakPlan of [
    ({h})=>h.sim.sugar=21,
    ({h})=>h.sim.protein=3,
    ({h})=>h.sim.climate={closed:true},
    ({n})=>n.owner='red',
    ({w,n})=>w.trips.push({kind:'red',from:'creek',to:n.id}),
  ]){
    const scene=back(),{w,h,g}=scene
    breakPlan(scene)
    assert.equal(flightTerms(w,h),'')
    assert.match(order(w,'steward',g.id),/Following Rose/)
    assert.ok(!h.kinHold&&!h.intent)
  }
  const {w,h,g}=back()
  h.sim.sugar=21
  step(w,h)
  h.sim.sugar=30
  assert.match(order(w,'steward',g.id),/Following Rose/)
  assert.ok(!h.intent)
})

test('a managed queen, another claimant or a lost nest cannot leave a live deadline on the map',()=>{
  const {w,h,n}=back()
  assert.match(launch(w,n.id,1),/Queen in flight/)
  assert.ok(!h.kinHold&&!h.intent)
  assert.ok(read(save(w)))
  const other=back()
  // A second managed nest can send its own queen. The held nest becomes remote.
  other.g.owner='us'
  other.g.sim.sugar=15
  while(other.g.sim.ants.filter(a=>!a.rival).length<6)worker(other.g.sim)
  assert.ok(visit(other.w,other.g.id))
  assert.deepEqual(site(read(save(other.w)),'home').kinHold,other.plan)
  assert.match(launch(other.w,other.n.id,1),/Queen in flight/)
  assert.equal(other.h.kinHold,undefined)
  assert.ok(read(save(other.w)))
  const lost=back()
  lost.h.sim.over=true
  advance(lost.w,1/30)
  assert.equal(lost.h.owner,'wild')
  assert.equal(lost.h.kinHold,undefined)
})

test('only a live, managed source and a legal, nearby, unclaimed target can carry a new hold',()=>{
  const {w,h,plan}=back(),raw=save(w)
  const old=JSON.parse(fixture)
  old.realm.nodes.find(n=>n.id==='home').kinHold=plan
  const prior=site(read(JSON.stringify(old)),'home')
  assert.deepEqual(prior.intent,plan)
  assert.equal(prior.kinHold,undefined)
  const archive=loadArchive(JSON.stringify([{id:'oak',memories:[],save:JSON.parse(raw)}]))
  assert.deepEqual(site(archive[0].save.realm,h.id).kinHold,plan)
  for(const invalid of [
    a=>a.kinHold=null,
    a=>a.owner='kin',
    a=>a.intent=plan,
    a=>a.kinHold.to='creek',
    a=>a.kinHold.to='home',
    a=>a.kinHold.to='garden',
    a=>a.kinHold.at=w.time,
    a=>a.kinHold.at=plan.at+1,
    a=>a.kinHold.extra=1,
    (_,r)=>r.trips.push({kind:'kin',to:'house'}),
  ]){
    const data=JSON.parse(raw)
    invalid(site(data.realm,'home'),data.realm)
    assert.throws(()=>load(JSON.stringify(data)),/Incomplete colony/)
  }
})
