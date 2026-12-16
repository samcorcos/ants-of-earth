// A pantry is shared. We can identify the worker who deposited a load
// and then fed a larva, never the particular protein portion she used.
const matches=(trip,number,r)=>trip&&r.worker===number&&r.cargo==='protein'&&
  r.fate==='Delivered'&&trip.site===r.habitat&&trip.seed===r.seed&&trip.end===r.end
export const nursedAfter=(b,r)=>b?.nurses?.some(n=>matches(n.trip,n.number,r))

export function nurseryStop(a,r){
  if(a.haul&&a.task==='tunnel'&&a.job==='feed'&&r.cargo==='protein'&&
     r.fate==='Delivered'&&!r.fromCache){
    a.haul.nurseTrip={site:r.habitat,seed:r.seed,end:r.end}
  }
}

// The name and local worker number may both change after migration.
// Only a nurse record on this individual establishes the link.
export function raisedWorker(w,r){
  for(const nest of w.nodes??[]){
    if(nest.owner!=='us')continue
    const a=nest.sim?.ants.find(a=>!a.rival&&nursedAfter(a.career,r))
    if(a)return {nest,a}
  }
}

export function keepMeal(w,s,r){
  if(r.cargo!=='protein'||r.fate!=='Delivered')return false
  return s?.ants.some(a=>matches(a.haul?.nurseTrip,a.number,r))||
    s?.brood.some(b=>nursedAfter(b,r))||!!raisedWorker(w,r)
}

export function nurseJourney(w,a,replays){
  for(const nurse of a?.career?.nurses??[]){
    const site=nurse.trip?.site
    if(!site)continue
    const n=w.nodes.find(n=>n.id===site)
    if(!n)continue
    const list=replays(n)
    const journey=list.findIndex(r=>matches(nurse.trip,nurse.number,r))
    if(journey>=0)return {site,journey,name:list[journey].name,nurse:nurse.number}
  }
}
