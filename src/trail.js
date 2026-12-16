import {parkPace} from './park.js'
import {muddy,wetEmpty,wetLoaded} from './natoma.js'
import { dist, exposed, point, route, shadedRoute } from './terrain.js'
import { pantryPath } from './tunnels.js'
import { learnedWalk } from './trail-origin.js'

// One projected carrier circuit, pantry to pantry. Surface pickup is instant.
// Assumes today's heat and positions hold, and a partner is ready at heavy prey.
const pantryWalk = pantryPath.slice(1).reduce((d,p,i)=>d+dist(p,pantryPath[i]),0)/95
const serviceSeconds = 2*pantryWalk+3
const carrierPace = 1/70 + 1/53

function nearSegment(p,a,b) {
  const dx=b.x-a.x, dy=b.y-a.y
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)))
  return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)<45
}

export function planRoute(s,f,waypoints=[]) {
  const empty={path:[],waypoints:[],stretches:[],seconds:0,hot:false,risk:false,mud:false}
  if (!f || f.seen===false || !Array.isArray(waypoints)) return empty
  const path=[point(s.home)], markers=[]
  for(const target of [...waypoints.slice(0,8),f]) {
    if (!Number.isFinite(target?.x)||!Number.isFinite(target?.y)) return empty
    const leg=route(s,path.at(-1),target)
    if (!leg.length) return empty
    for(const p of leg) if(dist(path.at(-1),p)>0)path.push(p)
    // Use the endpoint the game can actually reach, including snapped markers.
    markers.push(path.at(-1))
  }
  markers.pop()
  if(path.length<2)return empty
  return price(s,path,markers)
}

// The unmarked trail teaches the outward walk only. A loaded Auto worker
// gets a fresh path home and can take the shaded crossing. Special routes,
// shafts and a waiting partner need their own forecast.
export function learnedCircuit(s,f){
  if(!f?.seen||!f.amount||f.heavy||f.planned||s.shaft||s.satellite||s.searchNest||s.pacific||
    s.pathId==='mesh'&&s.pathEarned||s.habitat&&s.habitat!=='home'||
    !['oak','lean','crossing'].includes(s.mode))return
  const out=learnedWalk(s,f)
  if(!out?.length||dist(out.at(-1),f)>1)return
  const back=shadedRoute(s,f,s.home,route(s,f,s.home))
  if(!back.length)return
  return price(s,out.concat(back),[],out.length-1)
}

// A marked path pays empty and loaded speed on every leg. A circuit has
// separate legs on either side of the pickup. Fine footprints can also
// consume the last fraction of a tick at each turn.
// A relay picker never takes the tunnel. A porter pays the same pantry
// leg as an ordinary forager. Neither forecast includes the first approach.
export function relayCircuit(s,path,porter){
  return price(s,path,[],0,porter?serviceSeconds:0)
}

function price(s,path,markers,pickup=0,service=serviceSeconds){
  const rivals=s.ants.filter(a=>a.rival&&a.visible&&!a.inside)
  const stretches=[]
  let seconds=service, hot=false, risk=false, mud=false
  for(let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i], length=dist(a,b)
    // Resolve bends in the narrow shaded crack without adding artificial
    // navigation nodes to the simulation or drawing each sample individually.
    const n=Math.ceil(length/10)
    const rate=pickup?(i<=pickup?1/70:1/53):carrierPace
    let from=a, stretch,elapsed=0
    for(let j=1;j<=n;j++) {
      const to=j===n?b:{x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n}
      const sun=s.heat>0&&exposed((from.x+to.x)/2,(from.y+to.y)/2)
      const wet=s.mode==='natoma'&&muddy((from.x+to.x)/2,(from.y+to.y)/2)
      const danger=rivals.some(p=>nearSegment(p,from,to))
      const pace=s.mode==='park'?parkPace((from.x+to.x)/2,(from.y+to.y)/2,s.time,s.seed):1
      const slow=sun&&s.heat>=.4||pace<.704
      const cost=(wet?1/(70*wetEmpty)+1/(53*wetLoaded):rate)*length/n/(sun?1-.65*s.heat:pace)
      if(pickup)elapsed+=cost
      else seconds+=cost
      mud ||= wet
      hot ||= slow
      risk ||= danger
      if (!stretch || stretch.hot!==slow || stretch.risk!==danger || stretch.wet!==wet) {
        stretch={from,to,hot:slow,risk:danger,wet}
        stretches.push(stretch)
      } else stretch.to=to
      from=to
    }
    if(pickup)seconds+=Math.max(1,Math.ceil(elapsed*30))/30
  }
  return {path,waypoints:markers,stretches,seconds:Math.ceil(seconds),hot,risk,mud}
}

export function drawPlan(ctx,s,plan,zoom) {
  if(!plan?.path.length)return
  ctx.save()
  ctx.lineJoin=ctx.lineCap='round'
  ctx.setLineDash([])
  ctx.strokeStyle='#10190fcd'
  ctx.lineWidth=7/zoom
  ctx.beginPath()
  for(const p of plan.path) ctx.lineTo(p.x,p.y)
  ctx.stroke()
  // Distinguish heat and rival warnings by line weight and pattern too.
  for(const {from,to,hot,risk,wet} of plan.stretches) {
    ctx.beginPath()
    ctx.moveTo(from.x,from.y)
    ctx.lineTo(to.x,to.y)
    ctx.strokeStyle=risk?'#ff795f':wet?'#8ae6ff':hot?'#ffd581':'#c0f7c3'
    ctx.lineWidth=(risk?5:hot||wet?4:3)/zoom
    ctx.setLineDash(risk?[1/zoom,7/zoom]:hot||wet?[]:[8/zoom,6/zoom])
    ctx.lineDashOffset=-s.time*14/zoom
    ctx.stroke()
  }
  ctx.setLineDash([])
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.font='bold '+13/zoom+'px "Segoe UI", Arial, sans-serif'
  plan.waypoints.forEach((p,i)=>{
    ctx.beginPath()
    ctx.arc(p.x,p.y,12/zoom,0,Math.PI*2)
    ctx.fillStyle='#182319'
    ctx.fill()
    ctx.lineWidth=2/zoom
    ctx.strokeStyle='#ffe2a1'
    ctx.stroke()
    ctx.fillStyle='#fff5dd'
    ctx.fillText(String(i+1),p.x,p.y+.6/zoom)
  })
  ctx.restore()
}
