import {apply,advance,createRegion,register} from '../server/region.js'
function branch(w,act){
 const [a,b]=w.players.slice(-2)
 const [left,right]=[w.nodes[49],w.nodes[52]]
 let paid=0
 for(const t of [120,180]){
  advance(w,t-w.tick)
  if(act && a.id===right.owner && right.guard>2 && a.stock>=8){
    apply(w,a,{type:'rear',to:53,source:t===120?'sun':'mixed'});paid++
  }
 }
 advance(w,350-w.tick)
 return [Number(a.id===right.owner),Number(b.id===left.owner),paid]
}
const result={entered:0,eligible:0,paidOnce:0,paidTwice:0,control:0,paid:0,controlPair:0,paidPair:0,better:[],worse:[]}
for(let seed=1;seed<=70;seed++){
 const w=createRegion(seed)
 const a=register(w),b=register(w)
 for(const [p,to] of [[a,53],[b,50]]){
   for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
   apply(w,p,{type:'found',to})
 }
 apply(w,a,{type:'forage',to:53,action:'move',x:800,y:330})
 advance(w,10)
 apply(w,a,{type:'forage',to:53,action:'teach'})
 advance(w,110)
 result.entered++
 if(!a.skill?.roads || w.nodes[52].owner!==a.id || w.nodes[52].guard<3 || a.stock<8)continue
 result.eligible++
 apply(w,a,{type:'practice',job:'roads',from:53})
 const [c,d]=branch(structuredClone(w),false)
 const [p,q,paid]=branch(w,true)
 result.paidOnce+=Number(paid===1);result.paidTwice+=Number(paid===2)
 result.control+=c;result.controlPair+=c*d
 result.paid+=p;result.paidPair+=p*q
 if(p>c)result.better.push(seed)
 if(p<c)result.worse.push(seed)
}
console.log(JSON.stringify(result))
