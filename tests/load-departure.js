import {apply,advance,createRegion,register,snapshot} from '../server/region.js'
import assert from 'node:assert/strict'

for(const count of [32,128,256]) for(const seed of [42,1,2]) {
  const w=createRegion(seed)
  const people=[]
  for(let i=0;i<count;i++){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
    people.push(p.id)
  }
  advance(w,120)
  const ready=people.filter(id=>w.nodes.some(n=>n.owner===id)&&w.players[id-1].stock>=12)
  for(const mode of ['plain','duty']) {
    const t=structuredClone(w)
    if(mode==='duty') for(const id of ready){
      const p=t.players[id-1]
      apply(t,p,{type:'duty',action:'start',to:t.nodes.find(n=>n.owner===id).id})
    }
    const outcome=[]
    for(const h of [1,4,8,24]){
      advance(t,3600*h-t.tick)
      const sites=new Set(t.nodes.map(n=>n.owner))
      outcome.push(ready.filter(id=>sites.has(id)).length)
    }
    const defeated=ready.find(id=>!t.nodes.some(n=>n.owner===id))
    if(!defeated)continue
    const home=snapshot(t,t.players[defeated-1],'home').me.landing
    const recovery=[]
    for(const rally of [false,true]){
      const z=structuredClone(t),p=z.players[defeated-1]
      assert.ok(p.recovering)
      apply(z,p,{type:'found',to:home.id,rally})
      let lived=0
      for(;lived<1800 && z.nodes[home.id-1].owner===p.id;lived+=15)advance(z,15)
      recovery.push(lived)
    }
    console.log({seed,count,mode,eligible:ready.length,survival:outcome,site:home.id,recovery})
  }
}
