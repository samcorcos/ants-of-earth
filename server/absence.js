// node server/absence.js — seven matched seeds per landing, one-minute checks.
// Baseline consumes the player's two teams before any attacks. AI behavior,
// stock, starting guards, site, policy, seed and the server clock are unchanged.
import { advance, apply, createRegion, register } from './region.js'

function measure(id, relief) {
  const times=[]
  let used=0, held=0, name
  for (let i=0;i<7;i++) {
    const w=createRegion(42+10*i)
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
      apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to:id})
    p.relief=relief
    name=w.nodes[id-1].name
    let minute=0
    while(minute<60 && w.nodes[id-1].owner===p.id) {
      advance(w,60)
      minute++
      if(minute===30 && w.nodes[id-1].owner===p.id) held++
    }
    times.push(w.nodes[id-1].owner===p.id?'60+':minute)
    used+=relief-p.relief
  }
  const median=[...times].sort((a,b)=>parseInt(a)-parseInt(b))[3]
  return {name,relief,lossMinutes:times.join(','),median,heldAt30:held,used}
}
console.table([6,7,4,13,33,174].flatMap(id=>[measure(id,0),measure(id,2)]))
