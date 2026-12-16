import {startWorkers,startCarriers} from './resume-opening.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,createRegion,register,snapshot} from '../server/region.js'

function populate(seed){
  const w=createRegion(seed)
  for(let i=0;i<32;i++){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
    apply(w,p,{type:'outpost',enabled:true})
  }
  return w
}

test('a single replay and frequent saves preserve outpost choices across changing borders',()=>{
  for(const seed of [42,93]){
    const w=populate(seed),opening=w.nodes.map(n=>n.owner)
    let split=structuredClone(w)
    // Cross harvest, AI and arrival boundaries at different offsets. The
    // saved world must be sufficient to resume any unfinished expedition.
    const steps=[7,8,12,3,19,1,10]
    let crossed=false
    for(let i=0;i<10;i++){
      for(const step of steps){
        advance(split,step)
        if(split.routes.some(r=>r.outpost))crossed=true
      }
      split=JSON.parse(JSON.stringify(split))
    }
    assert.ok(crossed)
    assert.ok(split.nodes.some((n,i)=>opening[i]&&n.owner!==opening[i]))
    advance(w,600)
    assert.deepEqual(JSON.parse(JSON.stringify(w)),split)
    assert.deepEqual(snapshot(w,w.players.at(-1),'home'),snapshot(split,split.players.at(-1),'home'))
  }
})

test('a full replay matches active play through changing worker posts, expiring pacts and carrier returns',()=>{
  const w=populate(42),[a,b]=w.players.filter(p=>!p.ai)
  apply(w,a,{type:'offer',to:b.id})
  apply(w,b,{type:'accept',to:a.id})
  startWorkers(w)
  startCarriers(w)
  assert.equal(w.tick,25)
  assert.equal(w.nodes.filter(n=>n.detour?.freight?.run).length,8)
  assert.equal(w.nodes.filter(n=>n.detour?.freight?.auto).length,8)
  assert.ok(Object.values(w.grounds).some(f=>f.workers.some(a=>a?.auto)))
  const copy=w=>JSON.parse(JSON.stringify(w))
  let active=copy(w)
  for(const until of [29,30,44,45,60,125,299,300,301,600]){
    advance(w,until-w.tick)
    while(active.tick<until)advance(active,1)
    active=copy(active)
    assert.deepEqual(copy(w),active)
    assert.deepEqual(snapshot(w,a,'home'),snapshot(active,active.players[a.id-1],'home'))
    if(until===44)assert.ok(w.nodes.filter(n=>n.detour?.freight?.last).length>8)
  }
  assert.equal(w.deals.length,0)
})
