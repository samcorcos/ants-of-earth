// Most workers share the active family. Freeze that baseline only when a
// worker moves, or a new breeding queen takes over. Old saves start here.
export function retainTraits(s,a){
  if(a.rival||a.visiting||!s.lineage||!a.career)return
  const l=s.lineage
  a.career.inherited??={climate:l.genes.climate,search:l.search||'classic',generation:l.generation}
}
export const biasOf=(s,a)=>a?.career?.inherited?.climate??s?.lineage?.genes?.climate??0
export function meanBias(s){
  let sum=0,n=0
  for(const a of s?.ants||[])if(!a.rival&&!a.visiting){sum+=biasOf(s,a);n++}
  return n?sum/n:biasOf(s)
}
