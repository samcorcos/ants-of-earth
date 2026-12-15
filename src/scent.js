// Nest odor is a social signal. It is independent of reproductive isolation.
// A successful introduction binds the current two colonies, not their terrain.
export const tolerance=18
export const scentGap=(a,n)=>Math.abs((a.sim.lineage?.recognition??100)-(n.sim.lineage?.recognition??100))
export const familiar=(a,n)=>a.sim.familiar?.[n.id]!=null&&
  a.sim.familiar[n.id]===n.sim.seed&&n.sim.familiar?.[a.id]===a.sim.seed

export function scentBarrier(w,route){
  if(!route)return
  for(let i=1;i<route.length;i++){
    const a=w.nodes.find(n=>n.id===route[i-1]),b=w.nodes.find(n=>n.id===route[i])
    if(!a?.sim||!b?.sim)continue
    const gap=scentGap(a,b)
    if(gap>tolerance&&!familiar(a,b))return {from:a.id,to:b.id,gap}
  }
}
export function scentAdvice(w,barrier){
  if(!barrier)return ''
  const a=w.nodes.find(n=>n.id===barrier.from),b=w.nodes.find(n=>n.id===barrier.to)
  return '<p class="alarm">Scent gap '+barrier.gap+' · '+a.name+' → '+b.name+
    '. One of three carriers will be turned away. A single adoption between these nests opens the route to everyone.</p>'
}
