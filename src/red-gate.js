// The river follows the mapped centerline. Chambers at the four edges
// of the Red gate's exchange area and their flood losses are game rules.
import {dist,route,passable} from './terrain.js'
import {riverWet} from './locality.js'
import {workerSeconds,sugarPerLoad} from './economy.js'

export const gateRadius=80, escortLimit=90
export const lowBank=({x,y})=>riverWet({x,y})||
  riverWet({x,y:y+gateRadius})||riverWet({x,y:y-gateRadius})||
  riverWet({x:x+gateRadius,y})||riverWet({x:x-gateRadius,y})

// Dig on the approach, within the defensive radius of the fruit.
export function nearFruit(s,f){
  const q=route(s,f,s.rival)[0],u=Math.min(1,95/dist(q,f))
  return passable(s,{x:f.x+(q.x-f.x)*u,y:f.y+(q.y-f.y)*u})
}

export function displaceRed(s,cycle,pathFlooded,report){
  const r=s.rival
  if(!r||!lowBank(r)||r.quietUntil||s.reclaim||s.climate?.closed)return
  const team=s.ants.filter(a=>a.rival&&!a.visiting)
  if(!team.length)return
  r.sugar=Math.floor(r.sugar/2)
  if(s.ants.some(a=>!a.rival&&!a.inside&&dist(a,r)<210))
    report(s,'Water reached the Red nest · watch for a queen escort','alarm')
  // Enough sugar to last a full relocation attempt? Defend the old gate.
  if(r.exodus||r.moved||r.outgoing||r.brood.length>1||
    r.deferred?.at>s.time-cycle||
    r.sugar*workerSeconds-r.energy>=escortLimit*team.length)return
  const idle=team.filter(a=>a.inside&&!a.load&&a.task==='idle'&&a.cooldown<=s.time)
  if(idle.length<=r.brood.length)return
  // The gate must have a fresh report with a cycle of food. A patch
  // can disappear after the scout's visit. Never check the real amount.
  const board=r.intel?.board
  let best,walk=Infinity
  for(const id in board){
    const p=board[id],f=s.foods[id]
    if(f?.kind!=='sugar'||f.id===r.deferred?.food||p.avoid>s.time||p.guarded>s.time||
       !(p.at>s.time-escortLimit)||!(p.amount*sugarPerLoad*workerSeconds>=cycle*team.length)||
       riverWet(f))continue
    const goal=nearFruit(s,f)
    if(lowBank(goal))continue
    const path=[r,...route(s,r,goal)]
    if(pathFlooded(s,path))continue
    const length=path.slice(1).reduce((d,p,i)=>d+dist(p,path[i]),0)
    if(length<walk){
      walk=length
      best={guide:idle[0].id,food:f.id,at:s.time,goal}
    }
  }
  if(!best)return
  // Reserve the guide and nurse until the next perception step. A
  // scattered party needs a different source and a full cycle to recover.
  for(const a of idle.slice(0,1+r.brood.length))a.wait=Math.max(.25,a.wait)
  delete r.deferred
  r.exodus=best
}
