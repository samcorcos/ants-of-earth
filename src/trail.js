import {parkPace} from './park.js'
import {muddy,wetEmpty,wetLoaded} from './natoma.js'
import { dist, exposed, point, route } from './terrain.js'
import { pantryPath } from './tunnels.js'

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

  const rivals=s.ants.filter(a=>a.rival&&a.visible&&!a.inside)
  const stretches=[]
  let seconds=serviceSeconds, hot=false, risk=false, mud=false
  for(let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i], length=dist(a,b)
    // Resolve bends in the narrow shaded crack without adding artificial
    // navigation nodes to the simulation or drawing each sample individually.
    const n=Math.ceil(length/10)
    let from=a, stretch
    for(let j=1;j<=n;j++) {
      const to=j===n?b:{x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n}
      const sun=s.heat>0&&exposed((from.x+to.x)/2,(from.y+to.y)/2)
      const wet=s.mode==='natoma'&&muddy((from.x+to.x)/2,(from.y+to.y)/2)
      const danger=rivals.some(p=>nearSegment(p,from,to))
      const pace=s.mode==='park'?parkPace((from.x+to.x)/2,(from.y+to.y)/2,s.time,s.seed):1
      const slow=sun&&s.heat>=.4||pace<.704
      seconds+=(wet?1/(70*wetEmpty)+1/(53*wetLoaded):carrierPace)*length/n/(sun?1-.65*s.heat:pace)
      mud ||= wet
      hot ||= slow
      risk ||= danger
      if (!stretch || stretch.hot!==slow || stretch.risk!==danger || stretch.wet!==wet) {
        stretch={from,to,hot:slow,risk:danger,wet}
        stretches.push(stretch)
      } else stretch.to=to
      from=to
    }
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
