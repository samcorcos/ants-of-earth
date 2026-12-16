import {timeLeft} from './trip-time.js'
// The campaign clock and a newly founded nest's local clock can be hours
// apart. Use the journey for the warning and the local ants for the actual
// encounter. Losing a source cancels theft but cannot recall ants in combat.
export function raiding(w,t){
  const base=w.nodes.find(n=>n.id===t.from)
  if(!base)return false
  if(t.destSeed!=null&&w.nodes.find(n=>n.id===t.to)?.sim?.seed!==t.destSeed)return false
  if(!t.local)return base.owner==='red'&&(t.redSeed==null||base.redNest?.seed===t.redSeed)
  return base.sim?.seed===t.sourceSeed&&!base.sim?.over&&base.sim?.ants.some(a=>a.rival&&!a.visiting)
}
// A successful counterattack can land between the party entering the
// yard and its withdrawal. Keep the watch on those particular visitors.
export function inField(w,t){
  if(!t.raiders?.length)return false
  const s=w.nodes.find(n=>n.id===t.to)?.sim
  return !!s?.incursion&&(t.destSeed==null||s.seed===t.destSeed)&&
    s.ants.some(a=>a.visiting&&t.raiders.includes(a.id))
}
export function raidFor(w,id=w.active){
  return w.trips.find(t=>t.kind==='theft'&&t.to===id&&t.field&&t.progress<1&&(raiding(w,t)||inField(w,t)))
}
export const wave=t=>t.from+'@'+t.start
export {timeLeft}

// The field party enters the yard during the last 20 seconds. Keep the
// journey's timeLeft intact for the separate pantry deadline.
export const raidDuration=45,raidFieldTime=20,gateRadius=76
export function raidClock(s,t){
  const left=timeLeft(t)
  if(t.field&&!s.incursion&&!t.raiders){
    const until=left-raidFieldTime
    return until>0?'Red in '+until+'s':'Red arriving'
  }
  return left+'s left'
}

// A route ends on entering the yard. The campaign still tracks the party until
// the theft check, or until stranded visitors leave the yard.
export function travelProgress(t){
  if(t.kind!=='theft'||!t.field)return t.progress
  const travel=t.duration-raidFieldTime
  return travel>0?Math.min(1,t.progress*t.duration/travel):1
}
export function raidSchedule(w,t){
  const left=timeLeft(t)
  if(!raiding(w,t))return {tag:'Red stranded',clock:'no theft · '+left+'s left'}
  const theft='theft '+left+'s'
  if(!t.field)return {tag:'Theft in '+left+'s',clock:theft}
  const gate=left-raidFieldTime
  if(!t.raiders&&gate>0)return {tag:'Red raid in '+gate+'s',clock:'entry '+gate+'s · '+theft}
  return {tag:'Red in yard',clock:'in yard · '+theft}
}
export const tripClock=(w,t)=>t.kind==='theft'?raidSchedule(w,t).clock:timeLeft(t)+'s'

// Measure the assigned party against the same ring drawn in the field.
// A worker inside the nest can still have the surface coordinates of a door.
export function gateStatus(s){
  const party=s.group
  if(party?.mode!=='gate')return ''
  const entry=s.incursion?.entry||s.shaft||s.home
  let present=0,coming=0
  for(const m of party.members){
    const a=s.ants.find(b=>!b.rival&&b.id===m.id)
    if(!a)continue
    if(!a.inside&&Math.hypot(a.x-entry.x,a.y-entry.y)<=gateRadius)present++
    else coming++
  }
  return present+' at gate · '+coming+' coming'
}
