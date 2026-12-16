// The existing, private loss page may carry one drawing. This is never a
// worker or a command. A v7 save without it keeps exactly the old history.
const count=n=>Number.isSafeInteger(n)&&n>=0
const position=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
  p.x>=0&&p.x<=900&&p.y>=0&&p.y<=410

function record(t,owner,site){
  if(!count(site)||!site||!count(owner)||!owner)return
  if(!t||t.version!==1||t.owner!==owner||t.site!==site||
     !count(t.occupation)||!count(t.worker)||!t.worker||!count(t.trips)||!t.trips||
     !count(t.earned)||!count(t.source)||t.source>2)return
  // Up to twelve outward steps, a final food point and the gate. A turn
  // made mid-leg may be fractional. Never round an actual recorded bend.
  if(!Array.isArray(t.points)||t.points.length<2||t.points.length>14)return
  for(const point of t.points)if(!position(point))return
  const {occupation,worker,trips,earned,source}=t
  return {version:1,owner,site,occupation,worker,trips,earned,source,points:t.points.map(({x,y})=>({x,y}))}
}

export function preserveTrail(n,p,topic,a,gate,source){
  if(p.ai||n.owner!==p.id||a.owner!==p.id)return
  const history=p.milestones
  const trace=record({version:1,owner:p.id,site:n.id,occupation:n.occupation??0,
    worker:(a.cohort?.generation??0)+1,trips:a.trips,earned:a.earned,
    source,points:[gate,...a.route]},p.id,n.id)
  if(!trace)return
  delete history.loss?.trail
  delete history.defeat?.trail
  history[topic].trail=trace
}

// The owner can remember the lost gate, but only a new occupation can
// display the old turns. Never expose coordinates in a public report.
export function privateHistory(w,p){
  const history=p.milestones
  if(!history?.loss?.trail&&!history?.defeat?.trail)return history
  const result={...history}
  for(const key of ['loss','defeat']){
    if(!history[key]?.trail)continue
    const {trail,...event}=history[key]
    result[key]=event
    const n=w.nodes[event.site-1],trace=record(trail,p.id,event.site)
    if(!trace||!n||n.id!==event.site||n.region!==event.region||
       !count(n.occupation)||n.occupation<=trace.occupation||
       !count(event.tick)||event.tick>w.tick)continue
    const {points,...summary}=trace
    event.trail={...summary,turns:points.length-2}
    if(n.owner===p.id)event.trail.points=points
  }
  return result
}
