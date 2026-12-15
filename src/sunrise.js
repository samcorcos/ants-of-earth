// Public inventory pin in the same local California II frame as the river.
// The length, alignment and protection of the playable edge are invented.
import {bridgePoint} from './sunrise-data.js'
import {riverWet} from './locality.js'
import {planRoute} from './trail.js'

const [x]=bridgePoint
export const deck=[{x,y:895},{x,y:1380}]
export const sunriseBerry={x:2450,y:1550}
export function prepareSunrise(s){
  s.sunrise=true
  Object.assign(s.foods[12],sunriseBerry)
}
export const ledge=p=>Math.abs(p.x-x)<36&&p.y>=deck[0].y&&p.y<=deck[1].y
export const unsafe=p=>p.x>=1700&&riverWet(p)&&!ledge(p)

export function sweep(s,a,report){
  if(!a.load||a.inside||!unsafe(a))return
  a.load=null
  a.job='enter'
  a.reason='Flood swept the load away'
  const e=s.ecology
  e.loss++
  if(!e.lastSweep||s.time-e.lastSweep>6){
    e.lastSweep=s.time
    report(s,'Flood took a load · cross on the Sunrise ledge or wait for low water','alarm')
  }
}
export function sunriseOptions(s){
  const f=s.foods[12],time=s.ecology.age%150
  const phase=time<65?'Low water':time<100?'Rising':'Flood'
  const left=time>=100?150-time:100-time
  const detail=phase+' · '+left+'s to '+(time>=100?'low water':'flood')
  const mouth={detail,time}
  if(f.x!==sunriseBerry.x||f.y!==sunriseBerry.y||!f.seen||!f.amount)return mouth
  return {...mouth,fruit:f,direct:planRoute(s,f),shelter:planRoute(s,f,deck)}
}
export function drawSunrise(c){
  c.save()
  c.lineWidth=1
  c.translate(deck[0].x,deck[0].y)
  const h=deck[1].y-deck[0].y
  c.fillStyle='#12323287';c.fillRect(-31,7,78,h)
  const g=c.createLinearGradient(-38,0,38,0)
  for(const [a,b] of [[0,'#40362a'],[.08,'#ddd0ae'],[.2,'#a59474'],[.35,'#b4ae91'],[.75,'#97886b'],[1,'#695c42']])g.addColorStop(a,b)
  c.fillStyle=g;c.fillRect(-36,0,72,h)
  for(let i=0;i<h;i+=61){
    c.fillStyle='#524633';c.fillRect(-36,i,72,2)
    c.fillStyle='#fff0bf';c.fillRect(-36,i+2,72,1)
    for(const u of [-27,27]){
      c.beginPath();c.arc(u,i+12,4,0,Math.PI*2)
      c.fillStyle='#4a453b';c.fill();c.strokeStyle='#e6ce94';c.stroke()
    }
  }
  c.strokeStyle='#ecdfa3';c.setLineDash([12,11]);c.lineWidth=2
  c.beginPath();c.moveTo(0,0);c.lineTo(0,h);c.stroke()
  c.restore()
}
