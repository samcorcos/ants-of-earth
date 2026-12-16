// This chapter asks whether a selected family actually produced workers in
// the place it suits. An imported worker or a change in weather cannot do it.
import {cost} from './lineage.js'
import {biasOf} from './worker-traits.js'

export const climateSide=id=>['garden','forest','creek'].includes(id)?'wet':
  ['house','desert','coast'].includes(id)?'dry':undefined

export function recordCohort(s,b,worker){
  const l=s.lineage
  if(!l||b.natal||!(l.history?.at(-1)?.breeding||l.replacements))return
  if(l.cohort?.generation!==l.generation)
    l.cohort={generation:l.generation,number:worker.number}
}

// Sum individual costs. Opposite specialists do not cancel out like an
// average of their climate preferences would. The cost curve is asymmetric.
export function residentClimate(s,habitat=s.habitat){
  let workers=0,load=0,family=null
  const l=s.lineage
  const first=l.cohort?.generation===l.generation?l.cohort:null
  for(const a of s.ants){
    if(a.rival||a.visiting)continue
    workers++
    load+=cost(biasOf(s,a),habitat)
    // A cohort marks the first emergence. It cannot certify that a worker
    // from that generation is still present. A returned local keeps her
    // original nest seed and a new number after resettlement.
    const c=a.career
    if(!first||family||a.number<first.number||
      (c?.inherited?.generation??l.generation)!==l.generation)continue
    if(a.origin&&c?.homeSeed!==s.seed)continue
    family={generation:l.generation,number:a.number}
  }
  return {workers,family,upkeep:workers?Math.round(100*load/workers)/100:0}
}
export function branches(w){
  const sites=[]
  for(const n of w.nodes){
    if(!['us','kin'].includes(n.owner)||!n.sim||n.sim.over||n.id==='home')continue
    const s=n.sim,l=s.lineage
    if(!l?.genes)continue
    const {workers,family,upkeep}=residentClimate(s,n.id)
    sites.push({id:n.id,name:n.name,workers,upkeep,family,fed:s.sugar>0,
      ready:workers>=4&&s.sugar>0&&upkeep<0&&cost(l.genes.climate,n.id)<0,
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
  const label=n=>n<0?Math.abs(n)+'% lower':n?n+'% higher':'ordinary'
  const rows=branches(w).map(b=>{
    const l=w.nodes.find(n=>n.id===b.id).sim.lineage
    const forecast=cost(l.genes.climate,b.id)
    const progress=b.workers<4?b.workers+'/4 workers':!b.fed?'needs sugar':
      forecast>=0?'try local selection':b.upkeep>=0?'raise more local workers':
      l.cohort?.generation===l.generation&&!b.family?'raise another daughter':'settled'
    const family=b.family?' · '+emergence(b.family):''
    return '<li>'+b.name+' · '+b.side+' · '+label(forecast)+' family upkeep'+
      (forecast===b.upkeep?'':' · '+label(b.upkeep)+' resident upkeep')+' · '+progress+family+'</li>'
  }).join('')
  return 'Keep one wet branch (Garden, Creek or Sierra) and one dry branch (Pantry, Mojave or Dunes). Each needs four resident workers, sugar and lower climate upkeep for both residents and future workers. Independent kin count. At one site, open Lineage and apply a projection or choose a new queen. Raise and keep a daughter from an egg laid afterward. Earlier brood keep their inherited traits. Dig if the nursery is full.'+(rows?'<ul>'+rows+'</ul>':'')
}
