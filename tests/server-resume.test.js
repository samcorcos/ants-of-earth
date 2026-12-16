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
