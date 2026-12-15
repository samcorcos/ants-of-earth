// Atlas decisions schedule foraging. Only residents and food on hand at
// departure can pay. A plum report changes the route, never the budget.
import {dist,passable} from './terrain.js'

const preparation=40

export function baseSim(n){
  return n.owner==='red'?n.redNest:n.id==='home'&&n.owner==='us'?n.sim:null
}

export function eligible(n){
  const s=baseSim(n)
  return s&&!s.over&&!s.rival.exodus&&!(s.quiet>s.time)&&!(s.rival.ready>s.time)&&
    s.ants.filter(a=>a.rival&&!a.visiting).length>=6
}

export function redPlan(n,target,shortcut=false){
  const s=baseSim(n)
  s.rival.flight={planned:s.time,to:target.id,name:target.name,shortcut}
}

// The exposed protein parcel is part of the actual pantry until it is
// stolen or spent. A worker must get there in person, past nest defenders.
function raidCache(s,plan,surface){
  const a=s.ants.find(a=>a.id===s.player)
  if(!a||a.auto||a.inside||a.load||a.task!=='idle'||dist(a,plan.cache)>38)return false
  s.rival.protein--
  a.load='protein'
  a.source=-1
  surface(s,a,s.home,'home','Carrying Red’s protein home · flight delayed')
  a.job='deposit'
  delete plan.cache
  delete plan.due
  plan.raided=s.time
  return true
}

export function prepareFlight(n,cost,surface){
  const s=baseSim(n),r=s.rival,p=r.flight
  // Do not tie up every Red site forever if this patch runs dry.
  if(!eligible(n)||s.time>(p.due==null?p.planned+185:p.due+60)){delete r.flight;return}
  if(p.cache&&r.seen&&n.id==='home'&&r.protein&&raidCache(s,p,surface))return
  if(!p.cache){
    if(r.sugar<cost.sugar||r.protein<cost.protein||s.time-p.raided<15)return
    p.cache=passable(s,{x:r.x-115,y:r.y+30})
    p.due=s.time+preparation
  }
  return s.time+1e-6>=p.due
}

export function redFlight(n,cost,shortcut=false){
  if(!eligible(n))return
  const s=baseSim(n),r=s.rival,outpost=n.owner==='red'
  const balance=outpost?Math.min(n.stores,r.sugar):r.sugar
  if(balance<cost.sugar||r.protein<cost.protein)return
  const fast=!shortcut&&r.raceUntil>s.time&&balance>=cost.sugar+4
  r.sugar=balance-cost.sugar-(fast?2:0)
  r.protein-=cost.protein
  if(outpost)n.stores=r.sugar
  r.ready=s.time+145
  delete r.flight
  delete r.raceUntil
  return {fast,originSeed:s.seed,outpost,shortcut}
}

export function redCache(s){
  const r=s.rival,p=r.flight
  if(!r.seen||!p?.cache||!r.protein)return
  const left=Math.ceil(p.due-s.time-1e-6)
  return {point:p.cache,text:'Raid protein · '+p.name+(left>0?' · '+left+'s':' · stocking')}
}

// A field token for the exposed part of the nest's provisioning effort.
export function drawCache(ctx,s,zoom){
  const c=redCache(s)
  if(!c)return
  ctx.save()
  ctx.translate(c.point.x,c.point.y)
  const radius=25+3*Math.sin(s.time*4)
  ctx.beginPath()
  ctx.arc(0,0,radius,0,Math.PI*2)
  ctx.lineWidth=2/zoom
  ctx.strokeStyle='#ff936b'
  ctx.fillStyle='#371c1dcc'
  ctx.fill()
  ctx.stroke()
  for(const [x,y,angle] of [[-7,3,-.5],[4,6,.5],[3,-6,.24]]){
    ctx.beginPath()
    ctx.ellipse(x,y,9,6,angle,0,Math.PI*2)
    ctx.fillStyle='#f4805e'
    ctx.strokeStyle='#4c1c12'
    ctx.lineWidth=2
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}
export function cacheHint(s){
  const p=s.rival.flight
  if(!s.rival.seen||!p)return
  if(s.time-p.raided<15)return ['Flight disrupted','You took one protein. Red must prepare again. Race them to '+p.name+'.']
  if(!redCache(s))return
  return ['Red prepares for '+p.name,'Race them in Atlas or tap Raid protein by their nest to delay takeoff. Beware guards.']
}
