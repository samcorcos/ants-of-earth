import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,register,apply,advance,migrate,snapshot} from '../server/region.js'
import {turn as center} from '../server/sunrise.js'
import {turn as point} from '../server/natoma.js'
import {firstLesson} from '../src/founding-plan.js'
import {workerField} from '../src/shared-field.js'
import {nearTurn,turnEstimate} from '../src/frontier-aim.js'
import {guardReturn} from '../src/frontier-guard.js'
import {ledgeAt,riverTrip,riverAdvice} from '../src/frontier-sunrise.js'
import {tipAt,lakeTrip,pointAdvice} from '../src/frontier-natoma.js'

const inside={x:705,y:111},outside={x:711,y:111},seed={x:712,y:205}
const reload=w=>migrate(JSON.parse(JSON.stringify(w)))
const go=(w,t)=>advance(w,t-w.tick)
function join(w,to){
  const p=register(w)
  apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
  apply(w,p,{type:'found',to})
  return p.id
}
function view(w,id,to){
  const s=snapshot(w,w.players[id-1],to===28?2:1)
  const n=s.nodes.find(n=>n.id===to)
  const f=workerField(s,to),i=f?.sites.indexOf(to),a=f?.workers[i]
  const act=cmd=>apply(w,w.players[id-1],{type:'forage',to,ground:f.id,...cmd})
  const move=p=>act({action:'move',x:p.x,y:p.y})
  const read=p=>turnEstimate(f,i,s.tick,n,a,p,to===28?riverTrip:lakeTrip)
  const choice=()=>{
    const b={},span={}
    const root={querySelector:()=>({querySelector:k=>k==='button'?b:span})}
    const advise=to===28?riverAdvice:pointAdvice
    advise(root,{f,tick:s.tick,send:act},n,a,s.me)
    assert.equal(b.disabled,false)
    assert.equal(b.textContent,to===28?'Take east cache':'Take west seed')
    return {hint:span.textContent,take:b.onclick}
  }
  return {s,n,f,i,a,act,move,read,choice}
}

// Send guards from Ford to take Laurel. Heron cannot see the learned
// turn. Ford sees no incoming claim until Heron actually sends it.
function defend(first){
  const w=createRegion(42),id=join(w,28),gate=()=>view(w,id,28)
  gate().move(first)
  go(w,3)
  gate().move(seed)
  go(w,13)
  const other=join(w,32)
  gate().act({action:'teach'})
  for(const t of [120,210]){
    go(w,t)
    apply(w,w.players[id-1],{type:'rear',to:28,source:'mixed'})
  }
  apply(w,w.players[id-1],{type:'claim',from:28,to:27})
  assert.equal(gate().n.guard,5)
  assert.equal(gate().a.earned,5)
  return {w,id,other}
}

function answer(start,p,pause=0,attack=211){
  let w=reload(start.w)
  const gate=()=>view(w,start.id,28)
  const before=gate()
  assert.deepEqual(ledgeAt(before.f,p.x,p.y),center)
  assert.deepEqual(before.a.route[1],seed)
  const forecast=before.read(p)
  before.move(p)
  assert.equal(gate().a.auto,false)
  assert.equal(gate().a.leg.end,213)
  go(w,attack)
  apply(w,w.players[start.other-1],{type:'claim',from:32,to:28})
  go(w,213+pause)
  w=reload(w)
  const {s,n,f,a,choice}=gate(),claim=s.routes.find(r=>r.to===28)
  assert.deepEqual(a.steps,[p])
  assert.equal(a.cohort.generation,1)
  assert.equal(n.guard,4)
  assert.equal(claim.arrival,attack+12)
  const cue=guardReturn(s,n,f,a,claim)
  const {hint,take}=choice()
  take()
  const pickup=gate().a.leg.end
  go(w,219)
  const due=gate().a.leg?.end
  go(w,224)
  const result=gate()
  return {forecast,cue,hint,pickup,due,owner:result.n.owner,guards:result.n.guard,worker:result.a}
}

test('a learned inside turn saves the daughter and one load. A centered turn ties and a nearby exposed line drops the seed',()=>{
  const start=defend(inside)
  const hit=answer(start,inside)
  assert.match(hit.forecast,/Worker 2.*Seed in 5s.*Back in 12s/)
  assert.match(hit.hint,/At your turn.*Seed in 2s.*Back in 9s/)
  assert.match(hit.cue,/1s before the claim/)
  assert.equal(hit.pickup,215)
  assert.equal(hit.due,222)
  assert.equal(hit.owner,start.id)
  assert.equal(hit.guards,0)
  assert.equal(hit.worker.earned,6)
  const tie=answer(start,center)
  assert.match(tie.forecast,/Worker 2.*Seed in 6s.*Back in 13s/)
  assert.match(tie.cue,/loaded return would tie/)
  assert.equal(tie.due,223)
  assert.equal(tie.owner,start.other)
  const loss=answer(start,outside)
  assert.match(loss.forecast,/flood strips/)
  assert.match(loss.hint,/flood strips/)
  assert.doesNotMatch(loss.cue,/With the seed now/)
  assert.match(loss.worker.report,/Sunrise flood took the load/)
  assert.equal(loss.worker.earned,5)
})

test('the same quick turn arrives before renewal on the other learned trail. Waiting for the seed gives up the gate',()=>{
  const start=defend(center)
  const early=answer(start,inside)
  assert.match(early.forecast,/1s too early/)
  assert.match(early.hint,/1s too early/)
  assert.match(early.cue,/Wait 1s for seed.*tie.*claim settles first/)
  assert.equal(early.owner,start.id)
  assert.equal(early.worker.report,'No seed ready on arrival.')
  assert.equal(early.worker.earned,5)
  const later=answer(start,inside,1)
  assert.match(later.hint,/Back in 9s/)
  assert.match(later.cue,/loaded return would tie/)
  assert.equal(later.pickup,216)
  assert.equal(later.due,223)
  assert.equal(later.owner,start.other)
  // One second later, the automatic snap beats the quick turn, with
  // time to bring the next ripe seed home ahead of the claim.
  const safe=answer(start,center,0,212)
  const fast=answer(start,inside,0,212)
  assert.equal(safe.owner,start.id)
  assert.equal(fast.owner,start.id)
  assert.equal(safe.worker.earned,6)
  assert.equal(fast.worker.earned,5)
  assert.match(fast.cue,/Wait 1s for seed.*1s before/)
})

test('the enlarged turn at Cove uses the mapped point, including mud on the loaded return and a weather change',()=>{
  const p={x:173,y:138}
  const results=[]
  for(const start of [9,32,57]){
    let w=createRegion(42)
    go(w,start)
    const id=join(w,15),gate=()=>view(w,id,15)
    const initial=gate(),{f}=initial
    assert.deepEqual(tipAt(f,p.x,p.y),point)
    assert.equal(nearTurn({x:p.x-5,y:p.y},point),false)
    const trip=lakeTrip(f,w.tick,0,p)
    const end=start+trip.seconds
    assert.match(initial.read(p),new RegExp('West cache.*Back in '+trip.seconds+'s'))
    initial.move(p)
    go(w,gate().a.leg.end)
    const {hint,take}=gate().choice()
    assert.ok(hint.includes('Back in '+(end-w.tick)+'s'),hint)
    take()
    assert.equal(gate().a.leg.end,trip.pickup)
    go(w,trip.pickup)
    w=reload(w)
    go(w,end-1)
    assert.equal(gate().a.leg.end,end)
    assert.equal(gate().a.load,2)
    go(w,end)
    assert.equal(gate().a.earned,1)
    assert.deepEqual(gate().a.route[0],p)
    results.push(trip.seconds)
  }
  assert.deepEqual(results,[22,12,21])
})

test('an away worker or last guard has no turn preview. A spill hides the pickup prediction and a retained worker keeps her turn',()=>{
  const {w,id}=defend(inside)
  const {n,f,i,a}=view(w,id,28)
  const preview=(gate=n,post=a)=>turnEstimate(f,i,w.tick,gate,post,inside,riverTrip)
  assert.equal(preview({...n,guard:1}),undefined)
  assert.equal(preview({...n,guard:undefined}),undefined)
  assert.equal(preview(n,{...a,owner:0}),undefined)
  assert.equal(preview(n,{...a,away:true}),undefined)
  const changed={...n,family:{generation:2,bias:60}}
  assert.match(preview(changed),/Worker 3/)
  assert.match(preview(changed,{...a,keptFor:2}),/Worker 2/)
  f.crops[2].until=w.tick+4
  assert.match(preview(),/ration may disappear/)
  assert.doesNotMatch(preview(),/Back in|Seed in/)
})
