// The optional long haul lives inside the private detour. Capturing a nest
// destroys the worker, the prepaid load and the memory of a successful run.
import {fieldLimit,spill} from './field.js'
const roads={root:[0,4,5,6],moss:[0,1,2,3,6]}
const valid=road=>road==='root'||road==='moss'
const name=road=>road==='root'?'Root':'Moss'
const cost=8

// A recently delivered exchange can feed one more recruit. Losing either
// end invalidates the prior journey even if that port is later reclaimed.
export function extraUntil(w,n){
  const lane=w.players[n.owner-1].skill?.relay
  if(!lane||lane.from!==n.id||lane.at+90<=w.tick)return 0
  const other=w.nodes[lane.to-1]
  return (n.occupation??0)===lane.origin && other?.owner===lane.partner &&
    (other.occupation??0)===lane.end ? lane.at+90 : 0
}

function leg(w,r,road,phase,from){
  const path=roads[road], step=phase==='out'?1:-1
  r.from=from
  r.to=path[path.indexOf(from)+step]
  r.phase=phase
  r.start=w.tick
  r.end=w.tick+(phase==='out'?2:phase==='home'?3:1)
}
function launch(w,n,p,out,back,auto){
  const d=n.detour,f=d.freight??={}
  n.guard--
  p.stock-=cost
  d.readyAt=w.tick+75
  delete f.report
  f.run={out,auto}
  if(back)f.run.back=back
  leg(w,f.run,out,'out',0)
}
function depart(w,r){
  leg(w,r,r.back,'home',6)
}
function drop(w,r,at){
  const road=at===6?'moss':roads.root.includes(at)?'root':'moss'
  delete r.load
  leg(w,r,road,'retreat',at)
}

// Reject stale decisions in the read-only planning phase. Only commit
// a new trail, payment or leg when the checked order is performed.
export function planCarrier(w,n,p,c,check,newTrail){
  check(n.owner===p.id,'Lead a worker from a nest you own.')
  const d=n.detour??newTrail(), f=d.freight,r=f?.run
  if(c.action==='leave'){
    check(!r&&d.readyAt<=w.tick,'Relief is already committed.')
    check(n.guard>=2 && p.stock>=cost,'Send one guard with eight stock. Leave a guard at the nest.')
    check(valid(c.road),'Choose Moss or Root.')
    return ()=>{
      n.detour=d
      launch(w,n,p,c.road,null,false)
    }
  }
  if(c.action==='teach'){
    check(!r&&f?.last,'Bring a full load home first.')
    return ()=>{
      f.auto={...f.last}
      f.report='Route taught. Carriers launch at harvest with two to six guards and 20 stock.'
    }
  }
  if(c.action==='stop'){
    check(f?.auto,'No repeat journeys scheduled.')
    return ()=>{
      delete f.auto
      f.report='Repeat trips stopped. The quick trail is available after recovery.'
    }
  }
  check(r,'No worker on the supply trail.')
  if(c.action==='return'){
    check(!r.drop&&(r.phase==='out'||r.phase==='stores')&&valid(c.road),'Choose the road home before departing Stores.')
    return ()=>{
      r.back=c.road
      if(r.phase==='stores')depart(w,r)
    }
  }
  check(c.action==='drop'&&!r.drop&&r.phase!=='retreat','The worker is already returning light.')
  // Never teleport through an exposed segment. The next marker is still
  // resolved on schedule even if the worker abandons the cargo.
  return ()=>{
    if(r.phase==='stores')drop(w,r,6)
    else r.drop=true
  }
}

export function repeat(w,n,blocked){
  const d=n.detour, f=d?.freight
  if(!f?.auto||f.run||d.readyAt>w.tick||n.guard<2||n.guard>6)return
  const p=w.players[n.owner-1]
  if(p.stock<20)return
  if(blocked(w,n)&&(f.auto.out==='root'||f.auto.back==='root')){
    f.report='Carriers waiting for the scout to leave Root.'
    return
  }
  launch(w,n,p,f.auto.out,f.auto.back,true)
}

export function arriveCarrier(w,n,blocked,log){
  const d=n.detour, f=d?.freight, r=f?.run
  if(r?.end!==w.tick)return
  if(r.phase==='stores')return drop(w,r,6)
  const at=r.to
  const report=text=>{
    delete f.run
    f.report=text
    log(w,n.name+' · '+text,[n.owner],n.region)
  }
  if(((r.from===4&&at===5)||(r.from===5&&at===4))&&blocked(w,n))
    return report('Scout cut Root. Lost one guard and eight stock. '+
      (r.load&&spill(w,n)?'A ration fell by the seeds.':'Try Moss or clear the scout.'))
  if(at===0){
    const supplied=r.drop?0:r.load??0
    delete f.run
    const limit=fieldLimit(w,n)
    n.guard=Math.min(limit,n.guard+1)
    const guards=Math.min(limit-n.guard,supplied)
    n.guard+=guards
    if(n.guard===12)n.mustered=true
    if(!supplied)return report('Worker back on guard duty. The eight stock are lost.')
    f.last={out:r.out,back:r.back}
    d.uses++
    report(name(r.out)+' out, '+name(r.back)+' home. Worker returned with '+guards+' of '+supplied+' guards.')
    return
  }
  if(r.drop||r.phase==='retreat')return drop(w,r,at)
  if(at===6){
    r.load=extraUntil(w,n)?9:8
    if(r.back)return depart(w,r)
    r.phase='stores'
    r.from=6
    r.start=w.tick
    r.end=w.tick+20
    return
  }
  leg(w,r,r.phase==='out'?r.out:r.back,r.phase,at)
}
