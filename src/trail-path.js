// Repeated trips and simultaneous routes are demonstrated by returning
// workers. An order, cached route or exported load alone proves nothing.
export const paths=[
  {id:'trunk',title:'The familiar trail',ending:'relay',
    goal:'At two nests, mark a trail with the map icon in Orders. Choose Repeat under Send me and bring back two loads on that trail.',
    reward:'For 90 seconds after a repeat pair, a hand-sent sugar convoy can leave 8 seconds ahead. It spends one extra sugar when you have eight or more.'},
  {id:'mesh',title:'Two trails, one pantry',ending:'roads',
    goal:'At two nests, mark two trails. Have different workers deliver from both within 60 seconds. Use Repeat to split the crew.',
    reward:'Each pair of routes can spend one sugar to speed loaded workers on marked trails by 25% for 45 seconds. Six sugar must remain.'}
]
const local=n=>n.owner==='us'&&n.sim&&!n.sim.over&&n.sim.lineage?.species==='trail'
const proof=s=>s.trailPractice?.started===s.pathStarted?s.trailPractice:null
const pair=(s,r,a,b)=>{
  r.story='Worker '+a.number+' and '+b.number+' · '+a.name+' and '+b.name
  if(s.pathEarned&&s.sugar>=7&&!(r.fast>s.time)){
    s.sugar--
    r.fast=s.time+45
  }
}

export function trailDelivery(s,trip,a){
  if(!trip.marked||trip.started!==s.pathStarted)return
  const r=proof(s)??(s.trailPractice={started:s.pathStarted})
  const f=s.foods[trip.source]
  if(!f)return
  if(s.pathId==='trunk'){
    if(!trip.repeat||a.haul?.source!==trip.source)return
    const h=a.haul
    if(h.trained!==s.pathStarted||h.placed!==trip.placed){
      h.trained=s.pathStarted
      h.placed=trip.placed
      r.first='Worker '+a.number+' · '+f.name+' · one load stored. Keep her on Repeat.'
      return
    }
    r.story='Worker '+a.number+' · '+f.name+' twice'
    r.ready=s.time+90
  }else if(s.pathId==='mesh'){
    r.loads=(r.loads||[]).filter(x=>s.time-x.at<=60&&x.worker!==a.id)
    const next={worker:a.id,number:a.number,name:f.name+' #'+(f.id+1),source:f.id,at:s.time}
    const prev=r.loads.find(x=>x.source!==f.id)
    if(prev){
      pair(s,r,prev,next)
      r.loads=r.loads.filter(x=>x!==prev)
    }else r.loads.push(next)
  }
}

export const rushAvailable=s=>s.pathId==='trunk'&&s.pathEarned&&s.sugar>=8&&proof(s)?.ready>s.time
export const meshPace=(s,a)=>s.pathId==='mesh'&&s.pathEarned&&!a.rival&&a.load&&a.tripRecord?.marked&&proof(s)?.fast>s.time?1.25:1

export function stepPath(w,p){
  if(p.completed!=null)return
  const trained=w.nodes.filter(n=>local(n)&&proof(n.sim)?.story)
  if(trained.length<2)return
  p.completed=w.time
  p.story=trained.map(n=>n.name+' · '+proof(n.sim).story).join(' / ')
}

export function describePath(w,p){
  const here=w.nodes.find(n=>local(n)&&n.id===w.active)?.sim
  const r=here&&proof(here)
  if(p.completed!=null){
    const t=(p.id==='trunk'?r?.ready:r?.fast)-here?.time
    return p.story+(t>0?' · '+(p.id==='trunk'?'Express packing':'Fast returns')+' here for '+Math.ceil(t)+'s.':'')
  }
  const nests=w.nodes.filter(local)
  return nests.map(n=>{
    const r=proof(n.sim),x=r?.loads?.at(-1)
    const left=x&&Math.ceil(x.at+60-n.sim.time)
    const hint=left>0?'Send a sister to another trail within '+left+'s.':'Mark trails in Orders.'
    return n.name+' · '+(r?.story?'✓ '+r.story:r?.first||hint)
  }).join(' / ')+(nests.length<2?' Establish a second nest.':'')
}

// Keep the picked-up walk even if Orders changes while she is outside.
// H can reissue the same return. Ignore duplicate points and extra stops
// on straight segments, but keep any real bend or reversal.
function turns(a,path){
  const walk=[a]
  for(const q of path){
    const p=walk.at(-1),t=walk.at(-2)
    const dx=q.x-p.x,dy=q.y-p.y
    if(Math.hypot(dx,dy)<1e-6)continue
    if(t&&dx*(p.x-t.x)+dy*(p.y-t.y)>=0&&Math.abs(dx*(p.y-t.y)-dy*(p.x-t.x))<1e-6)walk.pop()
    walk.push(q)
  }
  return walk
}
export function redirectMarkedReturn(a,next){
  const t=a.tripRecord
  if(a.inside||a.task!=='home'||!a.path.length)return
  if(next){
    const old=turns(a,a.path),walk=turns(a,next)
    if(old.length===walk.length&&old.every((p,i)=>Math.hypot(p.x-walk[i].x,p.y-walk[i].y)<1e-6))return
  }
  // Diverting still feeds the pantry. It ends the Mesh speed bonus,
  // marked-trip credit and any chance of sharing this particular return.
  t.marked=false
}
