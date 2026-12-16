// The flight ledger carries earlier flights and projections. Replacements
// stay with the nest where the queen took over. Join them only for display.
function landing(w,flight){
  const ledger=w.ledger||[]
  if(!flight)return ledger.find(r=>r.id==='home'&&r.seed===w.seed)??{id:'home',seed:w.seed}
  if(!Number.isFinite(flight.marker)||!Number.isFinite(flight.climate))return
  // A site can be settled several times. Require a unique recorded landing
  // with the inherited draw before using its colony seed.
  const matches=ledger.filter(r=>{
    const h=r.lineage?.history?.at(-1)
    return r.id===flight.habitat&&h?.generation===flight.generation&&h.choice===flight.choice&&
      h.climate===flight.climate&&h.marker===flight.marker
  })
  if(matches.length===1)return matches[0]
}

function replacements(w,l,previous,flight){
  const parent=landing(w,previous),child=landing(w,flight)
  if(!Number.isInteger(parent?.seed)||!Number.isFinite(child?.born))return []
  const n=w.nodes.find(b=>b.id===parent.id)
  if(!n||n.name!==child.parent)return []
  const line=parent.lastLineage??(n.sim?.seed===parent.seed?n.sim.lineage:null)
  if(!line||!Number.isFinite(l.origin)||line.origin!==l.origin)return []
  const records=(line.successionLog||[]).filter(q=>
    q.generation>(previous?.generation??0)&&q.generation<flight.generation&&Number.isFinite(q.climate)&&
    q.time>=(parent.born??0)&&q.time<=child.born)
  return records.map(q=>{
    // The log remembers a neighboring male. Show the full set of size
    // genes only while this exact queen's family record survives.
    const family=q.generation===line.generation&&q.climate===line.genes.climate?line.family:null
    return {...q,successor:true,name:n.name,habitat:n.id,family}
  })
}

export function familyHistory(w,l){
  const history=l?.history||[],added=[]
  let previous
  for(const h of history){
    if(!h.choice)continue
    if(h.generation>(previous?.generation??0)+1)added.push(...replacements(w,l,previous,h))
    previous=h
  }
  // A 250-generation projection may fall between a succession and a flight.
  return added.length?[...history,...added].sort((a,b)=>a.generation-b.generation):history
}
