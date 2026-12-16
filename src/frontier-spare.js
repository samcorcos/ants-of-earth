import {capacity} from '../server/corridor.js'
import {guardReserve,nextHarvestAt} from '../server/gate-rules.js'
import {turn as point} from '../server/natoma.js'
import {turn as ledge} from '../server/sunrise.js'
import {atLake,seedTimes} from './frontier-natoma.js'
import {atRiver,seedForecast} from './frontier-sunrise.js'

const same=(p,q)=>p&&q&&p.x===q.x&&p.y===q.y
const mine=(s,n,a)=>a&&n.owner===s.me.id&&a.owner===s.me.id

// Switching policy while she is out leaves the old trip in flight. Match
// the actual turns, including those already walked, instead of guessing
// from policy, last delivery, the report or the time since a diversion.
export function activeSpare(s,n,a){
  if(!mine(s,n,a)||!a.away||a.retreat||a.recalled||!a.leg||a.leg.blocked)return
  if(!a.auto&&!(a.returning&&a.load))return
  const spare=a.paths?.[1]
  if(!spare?.length)return
  const trip=a.returning?a.steps:[...a.steps,a.leg.to,...a.queue]
  if(trip.length===spare.length&&trip.every((p,i)=>same(p,spare[i])))return spare
}

// Enabling Harvest can launch immediately. Compare a loaded seed round
// trip with the first scheduled check after the main crop regrows. The
// owner can see both clocks, never another colony's future orders.
export function spareChoice(s,n,f,a){
  const {tick,me}=s
  if(!f||!mine(s,n,a)||!a.auto||a.away||a.wait||a.retry>tick||me.policy!=='harvest'||
     n.guard<=guardReserve||n.siegeUntil>tick||me.job?.job==='roads'&&me.job.from===n.id)return
  const spare=a.paths?.[1],fruit=f.crops[0]
  if(!spare||!same(a.route?.at(-1),fruit)||fruit.ready<=tick)return
  const river=f.sites[1]===n.id&&atRiver(f)
  if(!river&&!(f.sites[0]===n.id&&atLake(f)))return
  const seed=f.crops[river?2:1]
  if(seed.until||seed.ready>tick||!same(spare.at(-1),seed))return
  if(spare.length!==1&&!(spare.length===2&&same(spare[0],river?ledge:point)))return
  const generation=n.family?.generation
  const next=generation&&generation!==a.cohort?.generation&&generation!==a.keptFor?n.family:a.cohort
  const number=(next?.generation??0)+1
  const index=spare.length-1
  if(me.stock>=capacity(me)){
    // Already following Harvest. An open family choice can make room,
    // but the reserve, other deliveries and rivals still count.
    const check=nextHarvestAt(tick)
    if(!index||!a.duty||fruit.ready<=check||me.harvest||n.family?.brood||
       n.readyAt>tick||me.stock<8||n.guard-2<=guardReserve||
       !Object.values(me.skill??{}).some(proof=>proof.from===n.id))return
    return 'Full pantry. A daughter costs 8 stock + 2 guards. Worker '+number+
      ' could take the '+(river?'ledge':'point')+' in '+(check-tick)+'s.'
  }
  if(a.duty)return
  const via=index?(river?'via ledge':'via point'):'direct'
  const intro='Harvest spare · Next trip · Worker '+number+' '+via+' · '
  const seconds=river?seedForecast(f,tick,next?.bias)[index].seconds:seedTimes(f,next?.bias)[index]
  if(!seconds)return intro+'High water would take this load.'
  const check=nextHarvestAt(fruit.ready-1)-tick
  return intro+seconds+'s round trip now. '+(seconds<=check?'Back by':'Misses')+
    ' the '+fruit.name.toLowerCase()+' check in '+check+'s.'
}
