// A call reserves a single arriving load, never a permanent forager.
// The sister must still be free to turn around when she reaches the pantry.
import {onRelay} from './relay-duty.js'
import {dist} from './terrain.js'

export const inboundLift=(s,a)=>s.ants.find(b=>b!==a&&b.rival===a.rival&&!b.load&&b.source===a.source&&
  (b.task==='forage'||b.task==='tunnel'&&b.outbound?.job==='forage'))

const worker=a=>'Worker '+String(a.number).padStart(2,'0')
const waiting=(s,a)=>a&&!a.rival&&!a.inside&&!a.load&&a.task==='waiting'&&
  s.foods[a.source]?.heavy&&s.foods[a.source].amount>0&&!inboundLift(s,a)
const arriving=(s,b)=>b&&!b.rival&&b.auto&&b.load&&
  (b.task==='deposit'||(b.task==='home'||b.task==='tunnel')&&b.job==='deposit')&&
  !b.haul&&!b.errand&&!b.visiting&&!b.grip&&!b.inspecting&&!b.afterDrop&&!b.nextJob&&!b.resumeWork&&
  (b.role==='general'||b.role==='carrier')&&b.health>=.8&&b.cooldown<=s.time&&
  !onRelay(s,b)&&!s.group?.members.some(m=>m.id===b.id)&&
  !(s.opening?.active&&s.opening.id===b.id)

export function carrierForLift(s,a){
  if(s.liftCall||!waiting(s,a))return
  // Prefer a sister at the pantry, then one underground, then the nearest
  // to her own entrance. No prediction of her future path through traffic.
  let next,best=Infinity
  for(const b of s.ants)if(arriving(s,b)){
    const remaining=b.task==='deposit'?-2:b.inside?-1:dist(b,b.target||s.home)
    if(remaining<best){next=b;best=remaining}
  }
  return next
}

export function callAfterDrop(s,a,b){
  s.liftCall={caller:a.id,helper:b.id,source:a.source,until:s.time+60}
  return worker(b)+' will store '+b.load+', then help · C cancels'
}

export function pendingHelper(s,a){
  const c=s.liftCall
  if(!c||a?.id!==c.caller||s.time>=c.until||a.source!==c.source||!waiting(s,a))return
  const b=s.ants.find(b=>b.id===c.helper)
  if(arriving(s,b))return b
}

export function checkCall(s){
  const c=s.liftCall
  if(c&&!pendingHelper(s,s.ants.find(a=>a.id===c.caller)))delete s.liftCall
}

export function liftCue(s,a,canDispatch){
  const b=pendingHelper(s,a)
  if(b)return [worker(b)+' will help',
    'She’ll store '+b.load+' first. C cancels.'+(a.auto?' Both return to Auto after the lift.':' T to resume Auto after the lift.'),'help']
  if(canDispatch)return
  const next=carrierForLift(s,a)
  if(next)return ['Call after delivery',worker(next)+' is carrying '+next.load+'. Press C to send her here after she unloads.','help']
}
