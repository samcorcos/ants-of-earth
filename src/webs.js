import {dist,point} from './terrain.js'
import {rivalSnagged} from './rival.js'

// Garden only. Low tangle webs can catch ground traffic with sticky threads.
// Choosing a patch from recent passages, leaving an empty line and the time
// needed to break silk are compressed game rules, not measured rates.
export const radius=56, warning=16, empty=28, clear=5
export const redLoss='Red lost a load in the silk'
const sampleLife=85

// Use worker sight, never the camera. The resetting spinner and the
// disappearance of a neglected web can both give away distant traffic.
export function visibleWeb(s){
  const w=s.web
  if(w&&s.ants.some(a=>!a.rival&&!a.inside&&dist(a,w)<380-radius))return w
}

function report(s,text,kind='info'){
  s.events.push({time:s.time,text,kind})
  if(s.events.length>40)s.events.shift()
  s.message=text
}

// Sample one actual stride of each laden return near its nest. Neither an
// idle crowd nor a rich but unvisited food source can attract the spider.
// The center has to be walked ground, even on a detour around a boulder.
function observe(s,p){
  for(const a of s.ants){
    if(!a.load||a.inside){delete a.webLogged;continue}
    if(!a.moving||a.webLogged)continue
    // The garden includes contested patches once our scouts find the
    // food. Red traffic there keeps counting even after the scout leaves.
    if(a.visiting)continue
    const f=s.foods[a.source]
    if(!f?.seen||dist(f,a)<95)continue
    const d=a.rival?dist(a,s.rival):Math.min(dist(a,s.home),s.shaft?dist(a,s.shaft):Infinity)
    if(d>240||d<125)continue
    a.webLogged=true
    p.traces.push({...point(a),time:s.time,source:f.id,angle:a.angle})
  }
  while(p.traces.length>60||p.traces[0]?.time<s.time-sampleLife)p.traces.shift()
}

function build(s,p){
  // Require four distinct passages in the same small area. Multiple
  // converging food lines can share this vulnerability.
  let best,visits=3
  for(const a of p.traces){
    if(!s.foods[a.source]?.amount)continue
    const traffic=p.traces.filter(b=>dist(a,b)<=radius).length
    if(traffic>visits){best=a;visits=traffic}
  }
  if(!best)return
  const now=s.time
  s.web={...point(best),source:best.source,angle:best.angle,visits,
    born:now,ready:now+warning,ends:now+86,last:now,losses:0,clearing:0}
  p.traces=[]
  for(const a of s.ants)delete a.webLogged
  p.built++
  if(visibleWeb(s))report(s,'Spider spinning across the '+s.foods[best.source].name+' trail · '+warning+'s to detour or clear it','alarm')
}

function abandon(s,p,text,delay){
  p.next=s.time+delay
  p.traces=[]
  if(visibleWeb(s))report(s,text)
  s.web=null
}

function snag(s,p,w,a){
  // No change to a player's chosen route. The carrier escapes by dropping
  // her load. Returning empty cannot count as a delivery or teach a route.
  const load=a.load
  a.load=null
  if(a.roseDrop)delete a.roseDrop
  if(a.task==='home')a.job='enter'
  a.afterDrop=null
  a.health=Math.max(.01,a.health-.15)
  a.reason='Escaped the web · lost '+load
  if(a.rival)rivalSnagged(s,a)
  else p.lost++
  w.losses++
  w.ready=s.time+18
  w.strike=s.time
  if(!a.rival)report(s,'Silk snagged a carrier · '+load+' lost. Bend the trail or stand on the web.','alarm')
  else if(a.visible&&!a.visiting)report(s,redLoss)
}

// Call after perception, every sixth simulation tick. All observations and
// cooldowns live on this garden's own clock so a camera switch changes none.
export function stepWeb(s){
  if(s.habitat!=='garden'||s.over)return
  const p=s.spider??={traces:[],next:0,built:0,lost:0,cleared:0,abandoned:0}
  const w=s.web
  if(s.ecology?.phase==='Rain'){
    p.traces.length=0
    if(w)abandon(s,p,'Rain tore the spider silk from the trail.',0)
    return
  }
  if(!w){
    if(s.time<p.next)return
    const before=p.traces.at(-1)
    observe(s,p)
    // Avoid warnings when the garden is about to be washed clean.
    if(p.traces.length>=4&&before!==p.traces.at(-1)&&(!s.ecology||s.ecology.age%150<105-warning))build(s,p)
    return
  }
  if(s.time>=w.ends||s.time-w.last>=empty){
    p.abandoned++
    return abandon(s,p,'The spider left its old web. The crossing is clear.',18)
  }
  // A guard patrolling the affected segment can protect a passing load.
  // Sustained disturbance also brings down the web. A lone worker under
  // manual control can do the same by staying on the silk.
  const clearing=s.ants.some(a=>!a.rival&&!a.inside&&!a.load&&a.task!=='flee'&&
    ((!a.auto&&dist(a,w)<radius)||(a.role==='guard'&&dist(a,w)<90)))
  w.clearing=clearing?w.clearing+.2:0
  if(w.clearing>=clear-1e-8){
    p.cleared++
    return abandon(s,p,'Workers broke the sticky strands. The spider withdrew.',60)
  }
  for(const a of s.ants){
    if(a.inside||!a.load||dist(a,w)>radius)continue
    w.last=s.time
    if(!clearing&&s.time>=w.ready)snag(s,p,w,a)
  }
}

export function webRisk(s,path){
  const w=visibleWeb(s)
  if(!w||!path?.length)return false
  return path.some((b,i)=>{
    if(!i)return dist(w,b)<=radius
    const a=path[i-1],dx=b.x-a.x,dy=b.y-a.y
    const t=Math.max(0,Math.min(1,((w.x-a.x)*dx+(w.y-a.y)*dy)/(dx*dx+dy*dy||1)))
    return Math.hypot(a.x+t*dx-w.x,a.y+t*dy-w.y)<=radius
  })
}
