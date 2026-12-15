// This chapter asks whether a selected family actually produced workers in
// the place it suits. An imported worker or a change in weather cannot do it.
import {cost} from './lineage.js'

export const climateSide=id=>['garden','forest','creek'].includes(id)?'wet':
  ['house','desert','coast'].includes(id)?'dry':undefined

export function recordCohort(s,b,worker){
  const l=s.lineage
  if(!l||b.natal||!(l.history?.at(-1)?.breeding||l.replacements))return
  if(l.cohort?.generation!==l.generation)
    l.cohort={generation:l.generation,number:worker.number}
}

export function branches(w){
  const sites=[]
  for(const n of w.nodes){
    if(!['us','kin'].includes(n.owner)||!n.sim||n.sim.over||n.id==='home')continue
    const s=n.sim,l=s.lineage
    if(!l?.genes)continue
    const workers=s.ants.filter(a=>!a.rival&&!a.visiting).length
    const upkeep=cost(l.genes.climate,n.id)
    const family=l.cohort?.generation===l.generation?l.cohort:null
    sites.push({id:n.id,name:n.name,workers,upkeep,family,fed:s.sugar>0,
      ready:workers>=4&&s.sugar>0&&upkeep<0,
      side:climateSide(n.id)})
  }
  return sites
}
export function adaptationProof(w){
  const sites=branches(w).filter(b=>b.ready)
  const taught=sites.find(b=>b.family)
  const other=taught&&sites.find(b=>b.side!==taught.side)
  if(!other)return
  return {time:w.time,branches:[taught,other]}
}

export function adapted(w){
  return !!adaptationProof(w)
}

export function emergence(f){
  return 'Worker '+f.number+(f.generation>=250?' emerged under model generation ':' emerged in generation ')+f.generation
}

export function adaptationAdvice(w){
  const rows=branches(w).map(b=>{
    const label=b.upkeep<0?Math.abs(b.upkeep)+'% lower':b.upkeep?b.upkeep+'% higher':'ordinary'
    const progress=b.workers<4?b.workers+'/4 workers':!b.fed?'needs sugar':b.ready?'settled':'try local selection'
    const family=b.family?' · '+emergence(b.family):''
    return '<li>'+b.name+' · '+b.side+' · '+label+' family upkeep · '+progress+family+'</li>'
  }).join('')
  return 'Keep one wet branch (Garden, Creek or Sierra) and one dry branch (Pantry, Mojave or Dunes). Each needs four resident workers, sugar and lower climate upkeep. Independent kin count. At one of these sites, open Lineage and apply a projection or choose a new queen. Raise a worker from an egg laid afterward. Earlier brood keep their inherited traits. Dig if the nursery is full.'+(rows?'<ul>'+rows+'</ul>':'')
}
