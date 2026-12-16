// Preview routes with the same pathfinder, peak water and visibility rules
// as worker orders. The field board compresses several km into a short walk.
import {river,riverWet,riverWidth} from './locality.js'
import {planRoute} from './trail.js'

// Public bend labels index the Lower American River polyline. These
// positions are on the water. Landings for workers are inferred nearby.
export const riverStarts=[
  {id:'bend',name:'West Bend',vertex:8,seed:38628406,mode:'oak'},
  {id:'hook',name:'South Hook',vertex:25,seed:38620524,mode:'lean'},
  {id:'reach',name:'Upper Reach',vertex:44,seed:38633778,mode:'crossing'}
]
export const riverStart=seed=>riverStarts.find(p=>p.seed===seed)

// Shared by the Fair Oaks to field camera and coordinate checks against
// the independently extracted hydrography. See tests/earth_data.py.
export const fairOaks={x:52,y:114,scale:.095}
export const projected=(x,y)=>[fairOaks.x+x*fairOaks.scale,fairOaks.y+y*fairOaks.scale]
export function homeAnchor(world){
  const index=riverStart(world.seed)?.vertex??8
  return projected(...river[index])
}
const log=[{x:910,y:1230},{x:910,y:1590}]
function wet(path){
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/12)
    for(let j=1;j<=n;j++){
      if(riverWet({x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n}))return true
    }
  }
  return false
}

export function riverPlan(s){
  if(s.habitat!=='creek'||!s.ecology)return null
  const t=s.ecology.age%150
  const phase=t<100?'Flood in '+(100-t)+'s':'Flood · '+(150-t)+'s left'
  const f=s.foods.find(f=>f.id===11&&f.seen)
  if(!f)return {phase,scout:{x:910,y:1750}}
  if(!f.amount)return {phase,spent:true}
  // A later fruit fall can reuse the original slot at a different location.
  const direct=planRoute(s,f),bridge=planRoute(s,f,log)
  if(!wet(direct.path)||wet(bridge.path)||bridge.path.length<4)return {phase,spent:true}
  return {phase,food:f.name,id:f.id,direct,bridge}
}

export function riverOverlay(c,plan,k){
  c.save()
  c.lineCap=c.lineJoin='round'
  c.save()
  c.beginPath()
  c.rect(0,0,3200,2200)
  c.rect(log[0].x-38,log[0].y,76,log[1].y-log[0].y)
  c.clip('evenodd')
  c.beginPath()
  for(const [x,y] of river)c.lineTo(x,y)
  c.strokeStyle='#b0efff9c'
  c.lineWidth=riverWidth(1)+3/k
  c.stroke()
  c.strokeStyle='#146e8aa9'
  c.lineWidth=riverWidth(1)
  c.stroke()
  c.restore()
  function trail(points,color,dash=[]){
    c.beginPath()
    for(const {x,y} of points)c.lineTo(x,y)
    c.lineWidth=7/k;c.strokeStyle='#0d201ac9';c.stroke()
    c.setLineDash(dash.map(n=>n/k))
    c.lineWidth=3.3/k;c.strokeStyle=color;c.stroke()
    c.setLineDash([])
  }
  if(plan.bridge){
    trail(plan.direct.path,'#ffad88',[6,7])
    trail(plan.bridge.path,'#d9ffa0')
  }else trail(log,'#d9ffa0')
  for(const p of log){
    c.beginPath();c.arc(p.x,p.y,5/k,0,Math.PI*2)
    c.fillStyle='#d9ffa0';c.fill();c.strokeStyle='#13200f';c.lineWidth=1.7/k;c.stroke()
  }
  c.restore()
}
