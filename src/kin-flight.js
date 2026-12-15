// Independent nests can commit surplus to neighboring vacancies. Compare
// only expected family costs. The actual draw happens once, at takeoff.
import {founders} from './lineage.js'
import {links} from './supply.js'

function candidate(w,a,n,cost){
  const s=a.sim
  if(!n||n.owner!=='wild'||n.id==='home'||n.index>=4&&!w.achieved.creek)return
  if(!links.some(pair=>pair.includes(a.id)&&pair.includes(n.id)))return
  if(w.trips.some(t=>t.to===n.id&&['found','kin','red'].includes(t.kind)))return
  const c=cost(n)
  if(s.sugar<c.sugar+12||s.protein<c.protein+2)return
  const options=founders(s,n.id)
  const fit=options.reduce((x,y)=>y.upkeep<x.upkeep?y:x)
  return {n,index:options.indexOf(fit),fit}
}

export function kinFlightStep(w,a,cost,depart,log){
  const s=a.sim
  if(a.owner!=='kin'||!s||s.over||s.climate?.closed||a.ready>w.time||
      s.stats.fed<(s.lastKinBrood??0)+5||s.ants.filter(b=>!b.rival&&!b.visiting).length<6){
    delete a.intent
    return
  }
  if(a.intent){
    const job=candidate(w,a,w.nodes.find(n=>n.id===a.intent.to),cost)
    if(job&&w.time+1e-5<a.intent.at)return
    delete a.intent
    if(job){
      s.lastKinBrood=s.stats.fed
      return depart(w,a,job.n,job.index,false)
    }
  }
  const options=w.nodes.map(n=>candidate(w,a,n,cost)).filter(Boolean)
  const best=options.sort((x,y)=>x.fit.upkeep-y.fit.upkeep)[0]
  if(!best)return
  a.intent={to:best.n.id,at:w.time+45}
  log(w,a.name+' preparing a queen for '+best.n.name+' · launch first or let kin settle',best.n.id)
}

export function kinWarning(w,n){
  const a=w.nodes.find(a=>a.owner==='kin'&&a.intent?.to===n.id)
  if(!a||n.owner!=='wild'||w.trips.some(t=>t.to===n.id&&t.kind==='found'))return
  const seconds=Math.ceil(a.intent.at-w.time-1e-5)
  const status=a.name+' plans to launch in '+seconds+'s'
  return {kind:'kin',priority:2,id:n.id,seconds,title:'Kin eye '+n.name,status,
    detail:'Send your own queen first to keep control. Otherwise the new nest will govern itself. You can back that branch or reunite later.',
    actions:'<button data-act="inspectSite:'+n.id+'">Compare flights</button>'}
}
