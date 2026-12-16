import {onRelay} from './relay-duty.js'
import {canLeaveByAge} from './cohorts.js'
// Workers leave the patch for both legs of a regional contest. Keep their
// identities and reserve their space so a hatch cannot displace them.
export function muster(a){
  const s=a.sim
  const local=s.ants.filter(b=>!b.rival)
  const cap=Math.floor(local.length/3)
  const ready=local.filter(b=>b.id!==s.player&&b.auto&&!b.haul&&!b.load&&!b.errand&&!onRelay(s,b)&&b.health>=.8&&
    b.cooldown<=s.time&&!s.group?.members.some(m=>m.id===b.id)&&
    ['idle','guard','scout','forage','escort'].includes(b.task)&&canLeaveByAge(s,b))
  // Protect nursing staff, then favor guards and workers already at home.
  const value=b=>(b.role==='guard'?4:b.role==='nurse'?-4:0)+(b.inside?2:b.task==='idle'?1:0)
  const party=ready.sort((b,c)=>value(c)-value(b)).slice(0,cap)
  const power=party.length+a.defense
  const reason=local.length<4?'Raise four workers before contesting a site':
    s.sugar<5?'Need five sugar to outfit a party':
    party.length===0?'Wait for a healthy free worker on Auto':''
  // During the heat watch the last available sisters can matter more
  // here than on a raid. Keep the same eligibility and priority order.
  const spare=local.length-8
  const smaller=!reason&&s.history?.holding&&spare>0&&spare<party.length?
    {party:party.slice(0,spare),power:spare+a.defense}:null
  return {party,power,reason,cap,smaller}
}
export function mobilize(a,hold=false){
  const full=muster(a)
  if(full.reason)return {reason:full.reason}
  if(hold&&!full.smaller)return {reason:'No smaller heat party available now'}
  const {party,power}=hold?full.smaller:full
  const s=a.sim
  s.sugar-=5
  s.outgoing=(s.outgoing||0)+party.length
  s.ants=s.ants.filter(b=>!party.includes(b))
  return {party,power,sourceSeed:s.seed}
}

export function returnParty(n,t){
  const s=n.sim
  if(s?.seed!==t.sourceSeed||s.over||!['us','kin'].includes(n.owner))return 'Returning party lost its home at '+n.name
  s.outgoing=Math.max(0,(s.outgoing||0)-t.party.length)
  for(const b of t.party){
    // Rejoin through the main entrance. The previous foraging target might
    // no longer exist. The colony can assign a fresh task on the next tick.
    Object.assign(b,{x:s.home.x,y:s.home.y,inside:false,task:'idle',moving:false,
      path:[],target:null,drive:null,wait:0,progress:0,source:-1,outbound:null,
      crumbs:[{x:s.home.x,y:s.home.y}],walked:[],markedTrip:false,
      reason:'Returned from the expedition'})
    delete b.traffic
    s.ants.push(b)
  }
  s.sugar+=t.spoils||0
  return 'Back at '+n.name+' · '+partyNames(t.party)+(t.spoils?' brought '+t.spoils+' sugar':' returned')
}

export const partyNames=party=>(party.length===1?'Worker ':'Workers ')+party.map(b=>b.number).join(', ')
