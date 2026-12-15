import {planRoute} from './trail.js'

const east={x:1650,y:805}
export function shorePlan(s){
  const f=s.foods[10],pass=s.shoreCrossing
  const phase=pass?'Garden · '+pass.seconds+'s via '+pass.via:'Mapped shore · low water'
  if(!f?.seen)return {phase,scout:{x:1315,y:586}}
  const direct=planRoute(s,f),bridge=planRoute(s,f,[east])
  if(!f.amount||!direct.mud||bridge.mud||!bridge.path.length)return {phase,pass,spent:true}
  return {phase,pass,food:f.name,id:f.id,direct,bridge}
}

export function shoreOverlay(c,p,k){
  c.save()
  c.lineCap=c.lineJoin='round'
  for(const route of [p.direct,p.bridge]){
    if(!route)continue
    c.beginPath()
    for(const q of route.path)c.lineTo(q.x,q.y)
    c.lineWidth=7/k;c.strokeStyle='#0d201ac9';c.stroke()
    if(route.mud)c.setLineDash([6/k,7/k])
    c.lineWidth=3.3/k;c.strokeStyle=route.mud?'#ffad88':'#d9ffa0';c.stroke()
    c.setLineDash([])
  }
  if(p.pass){
    c.beginPath()
    for(const q of p.pass.trace.path)c.lineTo(q.x,q.y)
    c.strokeStyle='#fffce6';c.lineWidth=3/k;c.setLineDash([1/k,8/k]);c.stroke()
    c.setLineDash([])
  }
  const q=p.scout||east
  c.beginPath();c.arc(q.x,q.y,6/k,0,Math.PI*2)
  c.fillStyle='#d9ffa0';c.fill();c.strokeStyle='#13200f';c.lineWidth=2/k;c.stroke()
  c.restore()
}
