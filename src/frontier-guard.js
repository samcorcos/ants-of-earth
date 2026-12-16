import {ledgeChoice} from './frontier-sunrise.js'
import {claimSize} from '../server/gate-rules.js'

// Callers supply the nearest visible hostile route. At the ledge we can
// estimate a pickup. On the return, compare only a committed last leg.
export function guardReturn(s,n,f,a,r){
  if(!a?.away||!f||n.owner!==s.me.id||a.owner!==s.me.id||n.guard!==claimSize-1||
     r?.type!=='claim'||r.to!==n.id||r.owner===s.me.id||r.outpost||r.arrival<=s.tick)return ''
  const short='One guard short now. '
  if(!a.returning){
    const pick=ledgeChoice(f,a,s.tick)
    if(!pick)return short+(a.auto?'Recall':'Home')+' before pickup. A tied return is too late.'
    if(pick.home>=r.arrival)return short+'Even Home now cannot beat the claim.'
    const gap=r.arrival-pick.loaded
    if(pick.wait)return short+'Home now beats the claim. Wait '+pick.wait+'s for seed and she could '+
      (gap===0?'tie. The claim settles first.':
        'return '+Math.abs(gap)+'s '+(gap>0?'before':'after')+' the claim.')
    return short+'Home before pickup. '+(gap===0?'A loaded return would tie. With '+n.guard+' guards, Ford falls.':
      'With the seed now, she could arrive '+Math.abs(gap)+'s '+(gap>0?'before':'after')+' the claim.')
  }
  const leg=a.leg,gate=f.gates[f.sites.indexOf(n.id)]
  if(!gate||!leg||leg.blocked||leg.end<=s.tick||a.queue?.length||leg.to.x!==gate.x||leg.to.y!==gate.y)
    return short+'She must beat the claim. A tie is too late.'
  const ahead=r.arrival-leg.end
  return short+(ahead===0?'Gate tie. The claim is resolved first.':
    'Due '+Math.abs(ahead)+'s '+(ahead>0?'before':'after')+' the claim.')
}
