// Compare identical treaty renewals and two orders, with all resident AI.
// Loss is sampled every 15 seconds and censored at one uninterrupted hour.
import {createRegion,advance,apply,register} from '../server/region.js'

export function settle(w,to) {
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse']) apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to})
  return p
}

function loss(seed,mode) {
  const w=createRegion(seed), a=settle(w,4), b=settle(w,13)
  apply(w,a,{type:'orchard',to:4,mode})
  apply(w,b,{type:'orchard',to:13,mode})
  while(w.tick<3600 && w.nodes[3].owner===a.id && w.nodes[12].owner===b.id) {
    if(w.tick%300===0) {
      apply(w,a,{type:'offer',to:b.id})
      apply(w,b,{type:'accept',to:a.id})
    }
    advance(w,15)
  }
  return w.tick
}

export function orchardPair(seed){
  return {seed,rest:loss(seed,'rest'),exchange:loss(seed,'exchange')}
}

if(import.meta.main){
  const rows=[]
  for(let i=0;i<35;i++){
    const pair=orchardPair(42+10*i)
    pair.delta=pair.exchange-pair.rest
    rows.push(pair)
    console.log(JSON.stringify(pair))
  }
  const values=rows.map(r=>r.delta).sort((a,b)=>a-b)
  console.error({median:values[17],later:values.filter(x=>x>300).length,earlier:values.filter(x=>x< -300).length})
}
