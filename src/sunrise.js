// Public inventory pin in the same local California II frame as the river.
// The length, alignment and protection of the playable edge are invented.
import {bridgePoint} from './sunrise-data.js'
import {riverWet} from './locality.js'
import {dist} from './terrain.js'
import {planRoute} from './trail.js'
import {recordLoss,loss} from './return-path.js'
import {rivalSnagged} from './rival.js'
import {ledgeReturn} from './sunrise-scent.js'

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
  if(!a.load||a.inside||a.visiting||!unsafe(a))return
  recordLoss(s,a,loss.flood)
  a.load=null
  a.job='enter'
  a.reason='Flood swept the load away'
  if(a.rival){
    rivalSnagged(s,a)
    if(a.visible&&s.ants.some(b=>!b.rival&&!b.inside&&dist(a,b)<380))
      report(s,'Red dropped a load in the flood')
    return
  }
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

export default {
  id:'sunrise',applies:s=>!!s.sunrise,
  carrier:(s,a,f)=>f.id===12&&f.x===sunriseBerry.x&&f.y===sunriseBerry.y?ledgeReturn(s,a,f,deck):undefined
}
