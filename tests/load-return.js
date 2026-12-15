// node tests/load-return.js. Each fork replays one possible login after a
// day away. Count how long a returning founder holds the recommended site.
import {apply,advance,createRegion,register,snapshot} from '../server/region.js'

const sample={better:0,worse:0,equal:0}
for(const seed of [42,1,2,3,4]) {
  const w=createRegion(seed),a=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse']) apply(w,a,{type:'yard',action})
  apply(w,a,{type:'found',to:4})
  advance(w,86400)
  if(!a.recovering) continue
  for(let dt=0;dt<3600;dt+=30) {
    if(dt) advance(w,30)
    const n=snapshot(w,a,'home').me.landing
    const held=[false,true].map(rally=>{
      const t=structuredClone(w)
      apply(t,t.players[a.id-1],{type:'found',to:n.id,rally})
      let lifetime=0
      while(lifetime<600 && t.nodes[n.id-1].owner===a.id){
        advance(t,15)
        lifetime+=15
      }
      return lifetime
    })
    if(held[1]>held[0])sample.better++
    else if(held[1]<held[0])sample.worse++
    else sample.equal++
  }
}
console.log(sample)
