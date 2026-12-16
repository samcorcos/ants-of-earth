import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {createGame,command,worker} from '../src/sim.js'
import {openingOrder} from '../src/opening.js'
import {contactHTML} from '../src/contact.js'
import {observeExits,visibleExit} from '../src/lookout.js'
import {dump,load} from '../src/save.js'
import {dist,point} from '../src/terrain.js'
import {run} from './contact.js'

const sim=w=>site(w).sim
const field=(w,key)=>openingOrder(sim(w),'track-'+key,command)
function until(w,ready,seconds=35){
  const s=sim(w)
  for(let i=0;i<30*seconds&&!ready(s);i++)run(w,1/30)
  assert.ok(ready(s),ready.toString())
}
function restore(world){
  const realm=structuredClone(world),s=sim(realm)
  delete site(realm).sim
  const saved=load(dump({s,realm,muted:true,scents:true}))
  site(saved.realm).sim=saved.s
  return saved.realm
}

// Walk into the very first contact. No ant positions or rival jobs are edited.
function gate(mode='crossing',seed=69,x=2250,y=550){
  const s=createGame(seed,mode),w=campaign(s),a=s.ants[0]
  const carrier=()=>s.ants.find(v=>v.rival&&v.visible&&!v.inside&&v.load&&dist(v,a)<380)
  command(s,{type:'move',x,y})
  until(w,carrier)
  assert.equal(s.rival.seen,false)
  command(s,{type:'shadow',id:carrier().id})
  until(w,()=>a.task!=='shadow')
  assert.equal(a.auto,false)
  assert.equal(s.issued,1)
  assert.ok(s.rival.seen&&dist(a,s.rival)<180)
  assert.match(a.reason,/entrance confirmed/)
  assert.match(contactHTML(s),/Watch exits/)
  return w
}
function post(w){
  const s=sim(w),a=s.ants[0]
  const before=point(a)
  field(w,'watch-'+a.id)
  assert.deepEqual(point(a),before)
  assert.equal(a.task,'move')
  until(w,()=>a.task==='idle',8)
  assert.ok(dist(a,s.rival)>180&&dist(a,s.rival)<300)
  return w
}
const count=(w,n)=>until(w,s=>s.track.lookout?.exits?.length===n,15)
function trace(w){
  const s=sim(w)
  field(w,'self-'+s.player)
  assert.ok(s.track.mission.direct)
  assert.equal(s.track.lookout,undefined)
  until(w,s=>s.track.report,50)
  return s.track.report.reason
}

test('walking clear reveals two real departures. Timing the reverse trace changes the result',()=>{
  const start=gate(),watch=post(restore(start))
  run(start,8)
  assert.ok(sim(start).ants[0].health<1)
  count(watch,1)
  assert.match(contactHTML(sim(watch)),/One Red left southwest/)
  assert.match(trace(restore(watch)),/Delivered Peach/)
  const saved=restore(watch)
  count(watch,2)
  count(saved,2)
  const s=sim(saved)
  assert.deepEqual(s.track.lookout,sim(watch).track.lookout)
  assert.equal(s.ants[0].health,1)
  assert.match(contactHTML(s),/Two Red left southwest, 5s apart/)
  const latest=visibleExit(s,s.ants[0])
  assert.equal(latest.id,s.track.lookout.exits[1].id)
  assert.ok(contactHTML(s).includes('track-tail-'+latest.id))
  assert.match(trace(watch),/Driven off/)
  run(saved,11.1)
  assert.match(trace(saved),/Delivered Peach/)
  assert.equal(s.ants[0].auto,false)
  assert.equal(s.foods[6].taught,true)
})

test('waiting for the same gap can leave the lean yard empty',()=>{
  const w=post(gate('lean',42,2410,860))
  count(w,1)
  assert.match(trace(restore(w)),/Delivered Moth/)
  count(w,2)
  run(w,11.1)
  assert.match(trace(w),/empty/)
})

test('a visible departure can be shadowed, but stale taps cannot replace a new order',()=>{
  const w=post(gate())
  count(w,1)
  const s=sim(w),id=s.track.lookout.exits[0].id
  assert.match(contactHTML(s),/Shadow her/)
  const changed=restore(w),c=sim(changed)
  command(c,{type:'retreat'})
  field(changed,'tail-'+id)
  assert.equal(c.ants[0].task,'flee')
  run(changed,.2)
  assert.equal(c.track.lookout,undefined)
  const switched=restore(w),swap=sim(switched),b=worker(swap)
  command(swap,{type:'switch',id:b.id})
  field(switched,'tail-'+id)
  assert.equal(b.task,'idle')
  field(w,'tail-'+id)
  assert.equal(s.ants[0].task,'shadow')
  assert.equal(s.ants[0].shadowId,id)
  assert.equal(s.track.lookout,undefined)
})

test('only continuously witnessed departures qualify, and a repeat visitor counts once',()=>{
  const w=post(gate()),s=sim(w),b=s.track,p=b.lookout
  const v=s.ants.find(v=>v.rival)
  for(const other of s.ants)if(other.rival)other.visible=false
  Object.assign(v,{load:null,inside:false})
  Object.defineProperty(v,'source',{get(){throw Error('hidden source')}})
  Object.defineProperty(v,'target',{get(){throw Error('hidden target')}})
  function see(d,visible=true){
    Object.assign(v,{x:p.gate.x-d,y:p.gate.y,visible})
    observeExits(s,b)
  }
  see(45);see(65,false);see(110)
  assert.equal(p.exits.length,0)
  see(45);see(110)
  assert.equal(p.exits.length,1)
  see(20);see(95)
  assert.equal(p.exits.length,1)
  v.visible=false
  Object.defineProperty(v,'x',{get(){throw Error('hidden position')}})
  assert.equal(visibleExit(s,s.ants[0]),undefined)
  assert.doesNotMatch(contactHTML(s),/Shadow her/)
  field(w,'tail-'+v.id)
  assert.equal(s.ants[0].task,'idle')
})

test('Pass clears the idle watch and Stop cancels observation without discarding the trail',()=>{
  for(const action of ['dismiss','cancel']){
    const w=post(gate()),s=sim(w),a=s.ants[0]
    run(w,.4)
    assert.equal(a.reason,'Watching for departures')
    if(action==='dismiss')field(w,action)
    else command(s,{type:action})
    assert.equal(a.reason,'Awaiting orders')
    assert.equal(s.track.lookout,undefined)
    assert.equal(!!s.track.offer,action==='cancel')
    run(w,6)
    assert.equal(a.reason,'Awaiting orders')
    assert.doesNotMatch(contactHTML(s),/Red left/)
  }
})
