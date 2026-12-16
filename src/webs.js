import {onRelay} from './staffing.js'
import {cacheCount} from './cache-news.js'
import {dist,point,route,shadedRoute} from './terrain.js'
import {gate} from './entrances.js'
import {atGate} from './search.js'
import {releaseRoute} from './haul.js'
import {rivalSnagged} from './rival.js'
import {recordLoss,loss} from './return-path.js'

// Garden only. Low tangle webs can catch ground traffic with sticky threads.
// Choosing a patch from recent passages, leaving an empty line and the time
// needed to break silk are compressed game rules, not measured rates.
export const radius=56, warning=16, empty=28, clear=5, passages=4
export const redLoss='Red lost a load in the silk'
const sampleLife=85,nearGate=240,guardReach=90,reset=18,life=86
const snaggedRun='Silk caught the load · Repeat ended'
const gateDistance=(s,p)=>Math.min(dist(p,s.home),s.shaft?dist(p,s.shaft):Infinity)
export const homeWeb=(s,w)=>gateDistance(s,w)<=nearGate
const brushing=(a,w)=>!a.rival&&!a.inside&&!a.load&&a.task!=='flee'&&
  ((!a.auto&&dist(a,w)<radius)||(a.role==='guard'&&dist(a,w)<guardReach))

const clearingPost={
  label:'Clearing silk',
  why:'Holding a crossing near home',
  detail:'She can stop for five seconds while her escort is safe. A clear path also helps Red.'
}

// One roving Guard can finish disturbing silk already underfoot. She never
// walks toward a remote web or abandons a threatened forager to clear one.
export function guardPost(s,a,ward){
  const w=s.web
  if(!w||a.role!=='guard'||!a.auto||!brushing(a,w)||!homeWeb(s,w))return
  if(a.visiting||a.errand||a.haul||a.inspecting||s.group?.members.some(m=>m.id===a.id)||
     s.incursion||s.searchNest?.step==='escort')return
  if(ward){
    const f=s.foods[ward.source]
    const meal=ward.load==='protein'||!ward.load&&f?.seen&&f.kind==='protein'
    if(f?.seen&&f.alarm>s.time||ward.health<1&&dist(a,ward)<300||
       meal&&s.larvae&&!s.protein)return
  }
  for(const b of s.ants){
    if(b===a||b.inside)continue
    if(b.rival){
      if(b.visible&&(dist(a,b)<300||ward&&dist(b,ward)<300))return
    }else if(brushing(b,w)&&(!b.auto||b.task==='idle'&&b.wait>0))return
  }
  return clearingPost
}

// Use worker sight, never the camera. The resetting spinner and the
// disappearance of a neglected web can both give away distant traffic.
// A worker using local reports can consult a witness at either entrance
// while at the nest. Elsewhere she has only her own view of the ground.
export function visibleWeb(s,worker){
  const w=s.web
  if(w&&s.ants.some(a=>!a.rival&&!a.inside&&dist(a,w)<380-radius&&
    (!worker||a===worker||!a.visiting&&atGate(s,worker)&&atGate(s,a))))return w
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
    // Foot traffic is physical. Our scouts may never learn the name of
    // the patch, or even see this spider.
    if(a.visiting)continue
    const f=s.foods[a.source]
    if(!f||dist(f,a)<95)continue
    const d=a.rival?dist(a,s.rival):gateDistance(s,a)
    if(d>nearGate||d<125)continue
    a.webLogged=true
    p.traces.push({...point(a),time:s.time,source:f.id,angle:a.angle})
  }
  while(p.traces.length>60||p.traces[0]?.time<s.time-sampleLife)p.traces.shift()
}

function build(s,p){
  // Require four distinct passages in the same small area. Multiple
  // converging food lines can share this vulnerability.
  let best,visits=passages-1
  for(const a of p.traces){
    // Taking the final drop leaves the same local footsteps as any other load.
    if(!s.foods[a.source])continue
    const traffic=p.traces.filter(b=>dist(a,b)<=radius).length
    if(traffic>visits){best=a;visits=traffic}
  }
  if(!best)return
  const now=s.time
  s.web={...point(best),source:best.source,angle:best.angle,visits,
    born:now,ready:now+warning,ends:now+life,last:now,losses:0,clearing:0}
  p.traces=[]
  for(const a of s.ants)delete a.webLogged
  p.built++
  if(visibleWeb(s)){
    const f=s.foods[best.source]
    const trail=f.seen?'the '+f.name+' trail':'a busy trail'
    report(s,'Spider spinning across '+trail+' · '+warning+'s to detour or clear it','alarm')
  }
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
  const load=a.load,relay=onRelay(s,a)
  const repeat=!a.rival&&!a.visiting&&a.haul&&a.haul.source===a.source
  if(repeat)releaseRoute(s,a,snaggedRun)
  recordLoss(s,a,loss.silk)
  a.load=null
  if(a.roseDrop)delete a.roseDrop
  if(a.task==='home')a.job='enter'
  a.afterDrop=null
  a.health=Math.max(.01,a.health-.15)
  a.reason='Escaped the web · lost '+load
  if(a.rival)rivalSnagged(s,a)
  else p.lost++
  w.losses++
  w.ready=s.time+reset
  w.strike=s.time
  const r=s.satellite
  if(repeat)report(s,'Worker '+String(a.number).padStart(2,'0')+' lost '+load+' to silk · Repeat ended. Mark a detour or risk another trip.','alarm')
  else if(!a.rival&&!a.visiting&&relay&&r.source===a.source){
    const role=a.id===r.outer?'picker':'porter'
    const action=r.closing?'Clear the silk.':cacheCount(r)?'Clear the silk or finish the cache.':'Clear the silk or stop the relay.'
    report(s,'Relay '+role+' '+String(a.number).padStart(2,'0')+' lost '+load+' · '+action,'alarm')
  }else if(!a.rival)report(s,'Silk snagged a carrier · '+load+' lost. Bend the trail or stand on the web.','alarm')
  else if(a.visible&&!a.visiting&&visibleWeb(s))report(s,redLoss)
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
    if(p.traces.length>=passages&&before!==p.traces.at(-1)&&(!s.ecology||s.ecology.age%150<105-warning))build(s,p)
    return
  }
  if(s.time>=w.ends||s.time-w.last>=empty){
    p.abandoned++
    return abandon(s,p,'The spider left its old web. The crossing is clear.',18)
  }
  // A guard patrolling the affected segment can protect a passing load.
  // Sustained disturbance also brings down the web. A lone worker under
  // manual control can do the same by staying on the silk.
  const clearing=s.ants.some(a=>brushing(a,w))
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

// Only the worker whose Repeat just failed changes her automatic choices.
// A new hand order or Repeat goes straight to its usual handler. Focus is
// the colony-wide override. A forgotten or superseded loss has no effect.
export function avoidsSilk(s,a,f){
  const last=s.lastHaul
  if(last?.reason!==snaggedRun||!a||a.rival||a.visiting||a.number!==last.worker||
     s.focus===f.id||last.time+life<=s.time)return false
  const w=visibleWeb(s,s.recruit?a:undefined)
  if(!w){
    // Out of sight she remembers just the failed line for one reset.
    // Clearing an unseen web cannot change her choice.
    return f.id===last.source&&last.time+reset>s.time&&!(f.planned?.placed>=last.time)
  }
  if(w.born>last.time)return false
  // A second source can cross the very same silk. Check a marked return
  // or the automatic route to the nearer usable entrance.
  if(f.planned?.placed>=(f.fell||0))return webRisk(s,f.planned.path)
  const door=gate(s,a,f)
  return webRisk(s,[f,...shadedRoute(s,f,door,route(s,f,door))])
}
