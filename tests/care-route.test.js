import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker} from '../src/sim.js'
import {campaign,site,order} from '../src/campaign.js'
import {caretakerStep,caretakerHTML,carePriority,trailConflict} from '../src/caretaker.js'
import {pantryHTML,pantryStatus,needsShipment} from '../src/pantry.js'
import {recruitOrder,sampleTrails} from '../src/recruit.js'

function checking(mode='old'){
  const s=createGame(77,'lean'),w=campaign(s),n=site(w)
  const a=s.ants[0],b=worker(s),f=s.foods[0]
  w.unlocked=true
  order(w,'delegate',n.id)
  recruitOrder(s,mode)
  Object.assign(s,{time:30,sugar:1})
  Object.assign(f,{seen:true,taught:true,amount:0})
  Object.assign(a,{auto:true,source:f.id,task:'forage'})
  Object.assign(b,{auto:false,x:f.x,y:f.y})
  sampleTrails(s)
  function back(){
    Object.assign(b,{x:s.home.x,y:s.home.y})
    s.time=45
    sampleTrails(s)
  }
  caretakerStep(w,n,()=>{})
  return {s,w,n,a,b,f,back}
}

test('care distinguishes outbound trips from returning sugar between decisions and on older saves',()=>{
  const {s,w,n,b}=checking()
  assert.match(caretakerHTML(w,n),/No worker is bringing sugar home/)
  assert.match(pantryHTML(w),/No worker is bringing sugar home/)
  s.care.priority='Waiting for a returning carrier'
  assert.match(carePriority(s),/No worker is bringing sugar home/)
  b.load='sugar'
  assert.match(carePriority(s),/Worker 02 is carrying sugar/)
  s.satellite={outer:b.id}
  assert.match(carePriority(s),/No worker is bringing sugar home/)
  delete s.satellite
  b.visiting=true
  assert.match(carePriority(s),/No worker is bringing sugar home/)
  b.visiting=false
  b.load='protein'
  assert.match(carePriority(s),/No worker is bringing sugar home/)
})

test('the paused Atlas and pantry agree as loads change between care turns',()=>{
  const {s,n,w,a,b,back}=checking()
  back()
  s.care.priority='Balancing stores and brood'
  function both(line){
    const before=structuredClone(w)
    assert.equal(carePriority(s),line)
    assert.ok(caretakerHTML(w,n).includes(line))
    assert.ok(pantryHTML(w).includes(line))
    assert.deepEqual(w,before)
  }
  both('No worker is bringing sugar home')
  b.load='sugar'
  both('Worker 02 is carrying sugar')
  a.task='home'
  a.load='sugar'
  both('2 workers are carrying sugar')
  s.sugar=12
  both('Balancing stores and brood')
  s.sugar=1
  s.care.priority='Worker 01 started a chamber'
  both('Worker 01 started a chamber')
})

test('a running General can be followed only after empty news reaches an entrance',()=>{
  for(const mode of ['old','discovery','gate']){
    const {s,w,n,a,f,back}=checking(mode)
    assert.equal(trailConflict(n),'')
    back()
    const before=structuredClone(w)
    const notice=trailConflict(n)
    assert.match(notice,/Worker 01.*Peach #1.*empty 15s ago/)
    assert.ok(notice.includes('watchScout:'+n.id+':'+a.id))
    assert.ok(pantryHTML(w).includes(notice))
    assert.ok(caretakerHTML(w,n).includes(notice))
    assert.deepEqual(w,before)
    assert.doesNotMatch(caretakerHTML(w,n),/Review sugar aid/)
    Object.assign(site(w,'house'),{owner:'us',sim:createGame(42)})
    assert.match(caretakerHTML(w,n),/pantries::home.*Review sugar aid/)
    assert.doesNotMatch(pantryHTML(w),/Review sugar aid/)
    // A remote windfall that nobody has seen yet cannot silence the report.
    f.amount=21
    assert.equal(trailConflict(n),notice)
    f.fell=35
    assert.equal(trailConflict(n),'')
    delete f.fell
    f.seen=false
    assert.equal(trailConflict(n),'')
    f.seen=true
    s.time=150
    assert.equal(trailConflict(n),'')
  }
})

test('leave explicit orders, healthy reserves, kin and actual carriers alone',()=>{
  const {n,a,f,back}=checking()
  back()
  const change=edit=>{const copy=structuredClone(n);edit(copy.sim,copy.sim.ants[0],copy);return trailConflict(copy)}
  for(const edit of [
    s=>s.sugar=12,s=>s.focus=f.id,s=>s.care.active=false,s=>s.pledge={source:f.id},
    s=>s.opening={id:a.id,active:true},s=>s.satellite={inner:a.id},
    s=>s.recruit.reports[f.id].amount=1,s=>s.recruit.mode='classic',
    s=>s.ants.at(-1).load='sugar',(_,b)=>b.role='carrier',(_,b)=>b.haul={source:f.id},
    (_,b)=>b.auto=false,(_,b)=>b.task='flee',(_,b,c)=>c.owner='kin'
  ])assert.equal(change(edit),'',String(edit))
  assert.match(change((_,b)=>b.health=.42),/Worker 01/)
})

test('one minute of sugar starts the same warning in care and the pantry',()=>{
  const {s,w,n,back}=checking()
  back()
  worker(s)
  Object.assign(site(w,'house'),{owner:'us',sim:createGame(42)})
  s.sugar=3
  s.care.priority='Balancing stores and brood'
  for(const seconds of [61,60,59]){
    s.energy=3*(75-seconds)
    const low=seconds<=60
    assert.equal(pantryStatus(w,n).left,seconds)
    assert.equal(!!trailConflict(n),low)
    assert.equal(needsShipment(w,n),low)
    assert.equal(carePriority(s),low?'No worker is bringing sugar home':'Balancing stores and brood')
  }
})
