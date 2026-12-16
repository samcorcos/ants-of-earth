import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {apply,advance,register,createRegion,snapshot,migrate,VERSION} from '../server/region.js'
import {firstLesson} from '../src/founding-plan.js'
import {formerGate,formerTrail,oldTurnAt} from '../src/frontier-memory.js'
import {trailhead} from '../src/frontier-paths.js'


// Deliberately walk 31 units past the standard ledge target.
const turn={x:712,y:76},seed={x:712,y:205}
function join(w,to){
  const p=register(w)
  apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
  apply(w,p,{type:'found',to})
  return p
}
const go=(w,t)=>advance(w,t-w.tick)
const load=w=>migrate(JSON.parse(JSON.stringify(w)))
const claim=(w,p,from,to)=>apply(w,p,{type:'claim',from,to})
const rear=(w,p)=>apply(w,p,{type:'rear',to:28,source:'mixed'})
const order=(w,p,action,pos)=>apply(w,p,{type:'forage',to:28,ground:27,action,...pos})
function view(w,p){
  const s=snapshot(w,p,2),n=s.nodes.find(n=>n.id===28)
  const f=s.grounds?.find(g=>g.id===27),a=f?.workers[1],event=s.me.milestones.loss
  return {s,n,f,a,event,old:formerTrail(s,n,f,a),card:event?formerGate(s,event,x=>x,(id,text)=>id+' '+text):''}
}
function contest(last=false){
  const w=createRegion(42),p=join(w,28)
  order(w,p,'move',turn)
  go(w,3)
  order(w,p,'move',seed)
  go(w,14)
  const q=join(w,32)
  order(w,p,'teach')
  go(w,120)
  rear(w,p)
  if(last){
    go(w,210)
    rear(w,p)
    claim(w,p,28,9)
    order(w,p,'move',{x:712,y:107})
  }
  go(w,211)
  if(!last){
    claim(w,p,28,27)
    claim(w,p,28,9)
  }
  claim(w,q,32,28)
  if(last){
    go(w,213)
    order(w,p,'move',seed)
  }
  go(w,223)
  return {w,p,q}
}
function restore(){
  const {w,p,q}=contest()
  go(w,255)
  claim(w,p,27,28)
  claim(w,p,27,28)
  go(w,270)
  return {w,p,q}
}

test('only the old owner gets the ledger, and the old turns wait for an actual new occupation',()=>{
  const saved=contest(),w=load(saved.w)
  const p=w.players[saved.p.id-1],q=w.players[saved.q.id-1]
  const lost=view(w,p)
  assert.equal(lost.event.tick,223)
  assert.equal(lost.event.trail.points,undefined)
  assert.equal(lost.old,undefined)
  assert.match(lost.card,/Worker 2.*5 deliveries.*5 stock.*east seed.*1 turn.*Reclaim/)
  assert.doesNotMatch(lost.card,/trailhead/)
  const winner=view(w,q)
  assert.equal(winner.old,undefined)
  assert.equal(winner.a,null)
  assert.doesNotMatch(JSON.stringify(winner.s),/"turns"|"points":\[\{"x":825,"y":56\},\{"x":712/)
  assert.throws(()=>order(w,p,'move',turn),/nest you own/)
  go(w,255)
  claim(w,p,27,28)
  claim(w,p,27,28)
  go(w,270)
  const back=view(w,p)
  assert.equal(back.a,null)
  assert.equal(back.n.family,undefined)
  assert.equal(trailhead(back.s,28,0),undefined)
  assert.match(back.card,/trailhead:28:2 Revisit Ford/)
  assert.deepEqual(back.old.points,[{x:825,y:56},turn,seed])
  const v={former:back.old,showFormer:true}
  assert.deepEqual(oldTurnAt(v,715,76),turn)
  assert.equal(oldTurnAt(v,712,107),undefined)
  v.showFormer=false
  assert.equal(oldTurnAt(v,715,76),undefined)
  assert.equal(view(w,q).old,undefined)
  assert.throws(()=>order(w,p,'teach'),/Bring food back/)
  back.old.points[1].x++
  assert.deepEqual(view(w,p).old.points[1],turn)
  const otherGate={...back.n,occupation:0}
  assert.equal(formerTrail(back.s,otherGate,back.f,null),undefined)
  const shifted=structuredClone(back.f)
  shifted.crops[2].x+=2
  assert.equal(formerTrail(back.s,back.n,shifted,null),undefined)
})

test('a lost last nest remembers the proven turn, never the unfinished leg that tied the claim',()=>{
  const {w,p,q}=contest(true)
  assert.equal(w.nodes[27].owner,q.id)
  const seen=snapshot(w,p,2)
  assert.ok(seen.me.recovering)
  const event=seen.me.milestones.defeat
  assert.match(event.text,/Field worker 2 was due home that second/)
  assert.equal(event.trail.points,undefined)
  assert.equal(event.trail.turns,1)
  assert.deepEqual(load(w).players[p.id-1].milestones.defeat.trail.points[1],turn)
  assert.equal(snapshot(w,q,2).me.milestones.capture.trail,undefined)
})

test('the faster new route feeds first, but only rewalking the old bend qualifies a new daughter at maturity',()=>{
  const start=restore()
  for(const ledge of [true,false]){
    let w=load(start.w)
    const p=()=>w.players[start.p.id-1],here=()=>view(w,p())
    const move=point=>order(w,p(),'move',point)
    const past=here().old
    const home=here().n.guard
    if(ledge){
      move(past.points[1])
      assert.equal(here().n.guard,home-1)
      go(w,273)
      w=load(w)
      assert.deepEqual(here().old,past)
    }
    move(past.points.at(-1))
    const arrived=ledge?284:280
    go(w,arrived-1)
    assert.equal(here().a.trips,0)
    go(w,arrived)
    assert.equal(here().a.earned,1)
    assert.equal(here().a.auto,false)
    assert.equal(!!here().old,!ledge)
    order(w,p(),'teach')
    go(w,315)
    assert.deepEqual(here().a.leg.to,ledge?turn:seed)
    w=load(w)
    go(w,329)
    assert.equal(here().a.earned,ledge?2:1)
    if(!ledge)assert.match(here().a.report,/Sunrise flood took the load/)
    go(w,387)
    assert.equal(p().stock,80)
    assert.equal(here().n.guard,12)
    if(!ledge){
      assert.throws(()=>rear(w,p()),/automatic delivery or a trade/)
      continue
    }
    rear(w,p())
    assert.equal(p().stock,72)
    assert.equal(here().n.guard,10)
    assert.equal(here().n.family.brood.generation,1)
  }
})

test('older records create no turns and malformed route data never reaches the client',()=>{
  const legacy=JSON.parse(gunzipSync(readFileSync(new URL('fixtures/frontier/cargo-v7.json.gz',import.meta.url))))
  assert.deepEqual(load(legacy),{...legacy,version:VERSION})
  const older=JSON.parse(gunzipSync(readFileSync(new URL('fixtures/frontier/assignment-v6.json.gz',import.meta.url))))
  assert.deepEqual(load(older),{...older,version:VERSION})
  const {w,p}=restore()
  const read=()=>view(w,p).event
  const event=p.milestones.loss,saved=event.trail
  delete event.trail
  const prior=load(w)
  assert.equal(view(prior,prior.players[p.id-1]).old,undefined)
  for(const bad of [
    {occupation:2},{occupation:-1},{site:27},{site:'28'},{owner:p.id+1},{version:2},{trips:0},{source:-1},
    {points:[]},{points:[turn,null,seed]},{points:[turn,{x:1,y:411},seed]},
    {points:Array(15).fill(seed)},{points:[turn,{x:NaN,y:0},seed]}
  ]){
    event.trail={...saved,...bad}
    assert.equal(read().trail,undefined)
    assert.equal(read().text,'Grove 2 took Ford.')
  }
  event.trail=structuredClone(saved)
  event.trail.points[1]={x:711.5,y:107.5,untrusted:1}
  assert.deepEqual(read().trail.points[1],{x:711.5,y:107.5})
})
