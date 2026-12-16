import {transit} from './kin-relay.js'
// A nest retains one interrupted line, the load that preceded the break,
// and the first recovery. Normal deliveries don't grow a second log.
const lookup=(w,id)=>w.nodes.find(n=>n.id===id)
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
export function rememberPacker(s,a,p){
  a.career??={}
  // Careers travel with migrants. Local id and number can both change.
  a.career.originKey??=s.seed+'/'+a.id
  p.last={number:a.number,id:a.id,time:s.time,key:a.career.originKey}
}
export function lineBreak(w,n,to,kind,cause){
  const old=n.lineBreak
  // An emergency shipment can arrive while the same source is still dry.
  // Preserve the initial relief until a new load creates a distinct episode.
  if(old&&old.seed===n.sim?.seed&&old.to===to&&old.kind===kind&&
      (!old.restored||old.cause===cause&&(!n.exportTrip||n.exportTrip.end<=old.restored.at))){
    old.cause=cause
    return
  }
  const before=n.exportTrip
  n.lineBreak={to,kind,at:w.time,cause,seed:n.sim?.seed,prior:
    before?.destination===to&&before.cargo===kind&&before.seed===n.sim?.seed?before:undefined}
}
export function shipmentStops(w,route){
  return route.slice(1).map(id=>lookup(w,id)?.sim?.seed)
}
export function failedStop(w,t){
  for(const [i,id] of t.route.slice(1).entries()){
    const n=lookup(w,id)
    if(!n?.sim||n.sim.over||t.stops?.[i]!=null&&t.stops[i]!==n.sim.seed)return id
    if(n.owner==='us'||n.owner==='kin'&&id===t.kinEndpoint&&id===t.to)continue
    if(t.route.length!==3||i!==0||!transit(w,id,t.from,t.to))return id
  }
}
export function shipmentReport(w,t,arrived){
  const n=lookup(w,t.from),kind=t.cargo||'sugar'
  if(t.senderSeed!=null&&t.senderSeed!==n.sim?.seed)return
  const pair=n?.sim?.harvestPair
  if(pair?.sentAt!=null&&pair.sentAt===t.start&&pair.from===t.to&&pair.guest.number===t.packedBy)
    pair.delivered=arrived?(t.barrier?4:6):0
  if(!arrived){
    const id=t.interrupted||t.route&&failedStop(w,t)||t.to
    lineBreak(w,n,t.to,kind,'Lost contact at '+lookup(w,id).name)
    return
  }
  const issue=n.lineBreak
  if(issue&&!issue.restored&&issue.to===t.to&&issue.kind===kind&&issue.seed===n.sim?.seed){
    issue.restored={at:w.time,route:t.route||[t.from,t.to],worker:t.packedBy}
  }
}

export function tripList(n){
  const list=[...(n.memories??[])]
  for(const pinned of [n.lineBreak?.prior,n.exportTrip]){
    if(!pinned)continue
    const i=list.findIndex(r=>r.end===pinned.end&&r.seed===pinned.seed&&r.worker===pinned.worker)
    const original=i>=0&&list.splice(i,1)[0]
    list.push(original?.roadReturn?{...pinned,roadReturn:original.roadReturn}:pinned)
  }
  return list
}

export function lineReport(w,n){
  const r=n.lineBreak
  if(!r||!lookup(w,r.to))return ''
  const prior=r.prior
  const worker=prior?.carrierKey?w.nodes.filter(b=>b.owner==='us'&&b.sim).map(b=>({
    at:b,ant:b.sim.ants.find(a=>!a.rival&&a.career?.originKey===prior.carrierKey)
  })).find(pair=>pair.ant):null
  const link=worker?'<button data-act="packer:'+worker.at.id+':'+worker.ant.id+'">Follow her at '+worker.at.name+' · now Worker '+worker.ant.number+'</button>':''
  const status=r.restored?'First delivery back at '+time(r.restored.at)+' · '+r.restored.route.map(id=>lookup(w,id).name).join(' → '):
    r.seed!==n.sim?.seed?'Previous settlement':n.sim.pledge?.to===r.to?'Awaiting delivery':'No further delivery recorded'
  return '<details><summary>Last interruption · '+lookup(w,r.to).name+' · '+time(r.at)+'</summary>'+
    '<p>'+r.cause+' · '+r.kind+'<br>'+status+'</p>'+
    (prior?'<button data-act="replayBreak:'+n.id+'">Replay Worker '+prior.worker+' on '+prior.name+'</button>'+link:'')+'</details>'
}
