import {onRelay} from './relay-duty.js'
import {retainTraits} from './worker-traits.js'
import {ageInfo,canLeaveByAge,retainLifespan} from './cohorts.js'
import {releaseShift} from './opening.js'
// Cross-nest adoption is a campaign abstraction. Move individuals with their
// careers, reserving space at both ends until a flight is safely received.
import {worker} from './sim.js'
import {migrationRecipient} from './kin-journey.js'

const local=s=>s.ants.filter(a=>!a.rival)
export const available=s=>local(s).filter(a=>!a.visiting&&a.id!==s.player&&a.auto&&!a.haul&&!a.load&&!a.errand&&!onRelay(s,a)&&a.health>=.8&&
  !s.group?.members.some(m=>m.id===a.id)&&!['dig','shaft','feed','flee','deposit','tunnel'].includes(a.task)&&
  canLeaveByAge(s,a))
export function travelRisk(s,count,seconds){
  const elders=available(s).slice(0,count).filter(a=>ageInfo(s,a).left<=seconds)
  return elders.length?elders.map(a=>'#'+a.number).join(', ')+' may die on arrival':''
}
export function freeSpaces(s){
  return s.capacity-s.brood.length-local(s).length-(s.incoming||0)-(s.outgoing||0)
}
// Inherit() samples the recognition score with a change of -18 to +8.
// This game threshold keeps a direct daughter within reach. A wider gap
// between branches takes a single successful introduction. Flight windows,
// marker distance and worker recognition remain separate.
import {tolerance,scentGap,familiar} from './scent.js'
const introducing=(a,n)=>a.sim.introducing?.[n.id]===n.sim.seed
export function readiness(a,n,count){
  const s=a.sim
  if(!n.sim.rooms)return 'Dig the first chamber at '+n.name
  const gap=scentGap(a,n)
  if(gap>tolerance&&!familiar(a,n)){
    if(introducing(a,n)||introducing(n,a))return 'Wait for the first sister to share her scent'
    if(count>1)return 'Scent gap '+gap+' exceeds '+tolerance+' · send one sister first'
  }
  if(freeSpaces(n.sim)<count)return 'Reserve '+count+(count===1?' space at ':' spaces at ')+n.name
  if(local(s).length<count+2)return 'Keep at least two workers here'
  if(s.sugar<count)return 'Pack '+count+' sugar for the trip'
  if(available(s).length<count)return 'Need '+count+' healthy free sisters on Auto'
  return ''
}
export function relocate(a,n,count,pick){
  const s=a.sim
  const team=pick==null?available(s).slice(0,count):available(s).filter(b=>b.id===pick)
  if(team.length!==count)return null
  if(scentGap(a,n)>tolerance&&!familiar(a,n)){
    s.introducing??={}
    s.introducing[n.id]=n.sim.seed
  }
  for(const b of team){
    retainLifespan(s,b)
    retainTraits(s,b)
    b.career.homeSeed??=s.seed
    b.career.originNumber??=b.number
    b.career.originKey??=s.seed+'/'+b.id
    releaseShift(s,b,'Joined a migration')
  }
  s.sugar-=count
  s.ants=s.ants.filter(ant=>!team.includes(ant))
  n.sim.incoming=(n.sim.incoming||0)+count
  s.outgoing=(s.outgoing||0)+count
  return {destSeed:n.sim.seed,sourceSeed:s.seed,party:team.map(b=>({
    career:b.career,role:b.role,origin:b.origin||a.name,health:b.health,
    age:s.time-(b.career?.born||0),number:b.number
  }))}
}
export function settle(a,n,t){
  const count=t.party.length
  const valid=n.sim?.seed===t.destSeed
  const source=a.sim?.seed===t.sourceSeed
  if(valid)n.sim.incoming=Math.max(0,(n.sim.incoming||0)-count)
  if(source)a.sim.outgoing=Math.max(0,(a.sim.outgoing||0)-count)
  const introduction=source&&a.sim.introducing?.[n.id]===t.destSeed
  if(introduction)delete a.sim.introducing[n.id]
  const recipient=migrationRecipient(a,n,t)
  if(!recipient)return 'The migration was lost when both routes closed'
  const s=recipient.sim
  let arrival
  for(const migrant of t.party){
    const b=worker(s)
    b.origin=migrant.origin
    arrival=b.number
    b.career={...migrant.career,born:s.time-migrant.age-t.duration}
    b.health=migrant.health
    b.role=migrant.role
    b.reason=recipient===a?'Returned from '+n.name:'Resettling from '+migrant.origin
  }
  // Record the receiving nests, never alter a worker's inherited lineage.
  // Check the seeds at both ends so a replacement nest starts unfamiliar.
  const change=t.named?' · #'+t.party[0].number+' from '+a.name+' is now #'+arrival:''
  if(recipient===n&&source&&a.owner==='us'&&!a.sim.over){
    a.sim.familiar??={}
    n.sim.familiar??={}
    a.sim.familiar[n.id]=s.seed
    n.sim.familiar[a.id]=a.sim.seed
    if(introduction)return 'One worker settled at '+n.name+' · shared scent now admits groups both ways'+change
  }
  const why=recipient===n?'':valid&&n.owner==='kin'?' · '+n.name+' is independent':' · original nest at '+n.name+' lost'
  return count+' '+(count===1?'worker':'workers')+(recipient===n?' settled at ':' returned to ')+recipient.name+change+why
}
