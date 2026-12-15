// node tests/load-away.js. Compare private history with the ordinary rolling
// diary while the world keeps advancing in the absence of human orders.
import {createRegion,apply,advance,register} from '../server/region.js'
import assert from 'node:assert/strict'

const results=[]
for(const count of [4,128,256]) {
  const w=createRegion(42)
  const entrants=Array.from({length:count},(_,i)=>{
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse']) apply(w,p,{type:'yard',action})
    const home=w.nodes.find(n=>!n.owner)
    apply(w,p,{type:'found',to:home.id})
    if(i%4>=2)apply(w,p,{type:'outpost',enabled:true})
    return {p,home}
  })
  advance(w,30)
  let offers=0
  for(let i=0;i<count-1;i+=2) {
    const {p,home}=entrants[i],{p:q,home:b}=entrants[i+1]
    apply(w,p,{type:'offer',to:q.id})
    apply(w,q,{type:'accept',to:p.id})
    if(home.links.includes(b.id)){
      apply(w,p,{type:'supply',from:home.id,to:b.id})
      offers++
    }
  }
  for(const hours of [1,8,24,48,72]){
    advance(w,hours*3600-w.tick)
    const alive=new Set(w.nodes.map(n=>n.owner))
    const row={count,hours,offers,assisted:0,noSite:0,lostWithOutpost:0,foundingInLog:0,pactInLog:0}
    for(const {p} of entrants) {
      if(!alive.has(p.id)){
        row.noSite++
        if(p.outpost)row.lostWithOutpost++
      }
      if(p.chronicle.some(s=>s.includes('founded at')))row.foundingInLog++
      if(p.chronicle.some(s=>s.includes('opened their supply lines')))row.pactInLog++
      if(p.milestones.received)row.assisted++
      assert.ok(p.qualified && p.home.brood===3)
      assert.ok(p.milestones.found && p.milestones.pact)
    }
    results.push(row)
  }
}
console.table(results)
