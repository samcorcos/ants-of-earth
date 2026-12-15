// A player can use a record to draft a route. No map information is
// transferred to the new colony. The source must be independently observed.
import {planRoute} from './trail.js'
import {webRisk} from './webs.js'
import {dist,point} from './terrain.js'

function distance(p,a,b){
  const x=b.x-a.x,y=b.y-a.y
  const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)))
  return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)
}

// Fit the route editor's eight waypoints. Split the least accurate leg,
// retaining major bends ahead of tiny steering corrections.
export function recoverBends(home,source,track){
  const path=[home,...track.slice().reverse(),source]
  const kept=[0,path.length-1]
  while(kept.length<10){
    let worst=7,pick,slot
    for(let i=1;i<kept.length;i++){
      const a=kept[i-1],b=kept[i]
      for(let j=a+1;j<b;j++){
        const d=distance(path[j],path[a],path[b])
        if(d>worst){worst=d;slot=i;pick=j}
      }
    }
    if(!slot)break
    kept.splice(slot,0,pick)
  }
  return kept.slice(1,-1).map(i=>point(path[i]))
}

export function retrace(n,r){
  if(!r||!n?.sim||n.owner!=='us'||n.sim.over)return
  const s=n.sim
  if((r.groundSeed??r.seed)!==(s.groundSeed??s.seed)||r.habitat!==n.id)return
  if(r.fate!=='Delivered'||r.fromCache||!r.path.length)return
  if((r.home||s.relocated)&&dist(r.home||{x:1150,y:1200},s.home)>1)return {note:'The entrance has moved. Draw a new trail from your current nest.'}
  if(r.shaft&&dist(r.path.at(-1),r.shaft)<70)return {note:'This carrier used a side entrance. The planner starts at the main gate.'}
  const f=s.foods.find(f=>f.seen&&f.amount>0&&f.kind===r.cargo&&dist(f,r.source)<1)
  if(!f)return {note:'Find food at the old source again to compare routes.'}
  const points=recoverBends(s.home,f,r.path)
  const plan=planRoute(s,f,points),direct=planRoute(s,f)
  if(!plan.path.length||!direct.path.length)return {note:'The old path is blocked.'}
  const estimate=p=>p.seconds+'s'+(p.hot?' · hot':'')+(p.mud?' · mud':'')+(p.risk?' · rival':'')+(webRisk(s,p.path)?' · web':'')
  return {points,id:f.id,note:'Today’s round trip · old trail ~'+estimate(plan)+' / direct ~'+estimate(direct)+
    '. Review the draft before replacing any trail.'}
}
