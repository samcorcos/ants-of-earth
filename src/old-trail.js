// A player can use a record to draft a route. No map information is
// transferred to the new colony. The source must be independently observed.
import {planRoute} from './trail.js'
import {webRisk} from './webs.js'
import {dist,point} from './terrain.js'
import {compareCrossing} from './flood-walk.js'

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
  const water=compareCrossing(s,f,r,plan,direct)
  if(water)return {points,id:f.id,water,note:water.note}
  const estimate=p=>cost(s,p)
  return {points,id:f.id,note:'Today’s round trip · old trail ~'+estimate(plan)+' / direct ~'+estimate(direct)+
    '. Review the draft before replacing any trail.'}
}

function cost(s,p){
  return p.seconds+'s'+(p.hot?' · hot':'')+(p.mud?' · mud':'')+
    (p.risk?' · rival':'')+(webRisk(s,p.path)?' · web':'')
}

// The delivery record belongs to recordTrace. Only remember which one the
// player steered this session. A preview isn't a standing order or a save field.
const guided=new WeakMap()
export function rememberBend(s,a){
  const record=s.traceRuns?.[a.id],food=s.foods[a.source]
  if(record&&food)guided.set(s,{record,food,fell:food.fell})
}

export function taughtReturn(n,fresh=false){
  const s=n.sim,entry=guided.get(s)
  if(!entry||!entry.record.fate||fresh&&entry.offered)return
  const {record,food}=entry
  if(fresh)entry.offered=true
  if(!food?.amount||food.fell!==entry.fell||!food.seen)return
  return returnDraft(n,record,food)
}

function returnDraft(n,record,food){
  const s=n.sim,draft=retrace(n,record)
  if(!draft?.points?.length||draft.id!==food.id)return
  const current=planRoute(s,food,food.planned?.points)
  const saved=planRoute(s,food,draft.points)
  const title=food.name+' #'+(food.id+1)+' · ~'+cost(s,saved)+' vs ~'+cost(s,current)+(food.planned?' marked':' direct')
  return {...draft,title,current,marked:!!food.planned}
}

// Before Orders opens, Brood can copy a return Worker 01 actually stored.
// This preview reads the existing recording, including after a reload. It
// never changes the outbound trail or submits a new standing order.
export function firstReturn(n,id){
  const s=n?.sim
  if(!s||n.id!=='home'||s.rooms||s.issued!==1||s.over||n.owner!=='us')return
  const f=s.foods[id]
  if(!f?.seen||!f.taught||!f.amount||f.heavy||f.planned||f.alarm>s.time)return
  // An ordinary Repeat can replace the latest walk while the founding
  // trip remains in the archive. Prefer the newest real bend still there.
  const matches=r=>r.worker===1&&r.rooms===0&&r.seed===s.seed&&!r.sampled&&
    r.generation===(s.lineage?.generation??0)&&r.fate==='Delivered'&&
    r.cargo===f.kind&&r.name===f.name&&r.source&&dist(r.source,f)<1&&r.start>=(f.fell||0)
  for(let i=(n.memories?.length??0)-1;i>=0;i--){
    const r=n.memories[i]
    if(!matches(r))continue
    const draft=returnDraft(n,r,f)
    if(!draft)continue
    // A shortest path already winds around obstacles. Offer only a bend
    // beyond the same seven-unit tolerance used to recover the markers.
    const direct=draft.current.path
    if(draft.points.some(p=>direct.slice(1).every((q,i)=>distance(p,direct[i],q)>7)))return draft
  }
}

export function forgetBend(s,food){
  if(guided.get(s)?.food===food)guided.delete(s)
}

export function drawComparison(ctx,draft,zoom){
  if(!draft)return
  ctx.save()
  ctx.setLineDash([3/zoom,5/zoom])
  ctx.lineWidth=3/zoom
  ctx.strokeStyle='#e5d3ff'
  ctx.beginPath()
  for(const p of draft.current.path)ctx.lineTo(p.x,p.y)
  ctx.stroke()
  ctx.restore()
}
