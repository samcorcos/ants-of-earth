// Only a change of queen needs a snapshot. Preserve the same worker-number
// draw at emergence, with the family in place when the egg was laid. A null
// family keeps pre-flight brood on the unscored founding baseline.
export function rememberBrood(s){
  if(!s.brood?.length)return
  const l=s.lineage,f=l.family
  const family=f?{queen:[...f.queen],sires:[...f.sires]}:null
  const traits={climate:l.genes.climate,search:l.search||'classic',generation:l.generation}
  for(const b of s.brood)b.natal??={family,traits}
}
