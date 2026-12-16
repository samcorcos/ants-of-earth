// The bright tiles are always exposed during breakfast. Foot traffic can
// draw someone to the edges too. Time is sampled by the habitat clock.
import {planRoute} from './trail.js'

const paths={
  tiles:[],
  north:[{x:1180,y:965},{x:1460,y:965}],
  south:[{x:1170,y:1310},{x:1480,y:1310}]
}
export const rimRadius=68
const lanes=['north','south','tiles']
const opposite=side=>side==='north'?'south':'north'
export const pretty=side=>side[0].toUpperCase()+side.slice(1)
const crumbs=n=>n+(n===1?' crumb':' crumbs')
function lane(a){
  if(a.inside||a.x<=1210||a.x>=1430)return
  if(a.y>1000&&a.y<1280)return 'tiles'
  if(a.y>=912&&a.y<=1000)return 'north'
  if(a.y>=1280&&a.y<=1368)return 'south'
}

export function kitchenOrder(s,id,report){
  if(!lanes.includes(id)||s.habitat!=='house'||s.over)return false
  const f=s.foods[0]
  if(!f.seen||!f.amount||f.name!=='Jam')return false
  const plan=planRoute(s,f,paths[id])
  if(!plan.path.length)return false
  // Use ordinary trail orders, including expiry if food later moves.
  f.planned={path:plan.path,points:plan.waypoints,placed:s.time}
  report(s,pretty(id)+' · jam route set for the next trip')
  return true
}

function fresh(s){
  const rhythm=(s.seed+Math.floor(s.ecology.age/150))>>>0
  return {signs:[],last:{},crumbs:0,banked:0,visits:0,coveredJam:0,singleFile:false,
    threshold:3+rhythm%2,delay:10+rhythm%5,usual:rhythm%2?'south':'north'}
}

function reward(s,a,k,report){
  // Picking up toast is not a deposit. A lost load never earns it.
  if(a.toast==null)return
  if(a.career?.delivered>a.toast){
    k.banked++
    s.sugar++
    report(s,'Toast carried home with jam · +1 sugar')
    delete a.toast
  }else if(!a.load||a.source!==0)delete a.toast
}

function endCheck(k){
  k.watched=k.next=null
  k.crumbs=0
  k.singleFile=false
}

export function kitchenStep(s,ants,t,report){
  const e=s.ecology
  if(!e.kitchen||!t)e.kitchen=fresh(s)
  const k=e.kitchen
  for(const a of ants)reward(s,a,k,report)
  if(t>=115||e.swept||k.coveredJam)return endCheck(k)
  if(k.next&&t>=k.at){
    k.watched=k.next
    k.next=null
    k.visits++
    k.crumbs=2
    k.signs=[]
    report(s,'Footsteps on the '+k.watched+' edge · toast fell '+opposite(k.watched))
  }
  // Count passes, never a line on the map or a stationary worker. An ant
  // entering and leaving the band on a single crossing counts only once.
  k.signs=k.signs.filter(p=>p.time>t-42)
  for(const a of ants){
    const side=lane(a)
    if(!side||a.x<1250||a.x>1390||!a.moving)continue
    if(a.load==='sugar'&&a.source===0&&k.crumbs&&side===opposite(k.watched)&&a.toast==null){
      a.toast=a.career?.delivered||0
      k.crumbs--
    }
    if(k.last[a.id]>t-4)continue
    k.last[a.id]=t
    if(side!==k.watched)k.signs.push({side,time:t})
  }
  if(k.next||t<47||t+k.delay>=115)return
  // A bare counter attracts no one. If the main trail catches the eye,
  // the diner leans in from their usual side. Subsequent attention moves
  // only in response to real traffic along the other edge.
  const count={north:0,south:0,tiles:0}
  for(const p of k.signs)count[p.side]++
  const side=k.watched?opposite(k.watched):
    count.north===count.south?k.usual:count.north>count.south?'north':'south'
  if(count[side]<k.threshold&&(k.watched||count.tiles<k.threshold))return
  k.next=side
  k.at=Math.max(65,t+k.delay)
  const shift=side+' edge watched in '+(k.at-t)+'s. Shift '+opposite(side)+'.'
  const lid=lidRisk(s)?' The diner covers crowded jam. Try Single file.':''
  report(s,'Chair scraping · '+(hidingJam(s)?
    'Auto jam trips paused until 115s. Carriers can finish their trip.':shift+lid),'alarm')
}

// Only a person drawn by real passes can see a crowd at the jam. The
// warning is for a known dish. The physical rule uses moving workers.
export function lidRisk(s){
  const e=s.ecology,k=e.kitchen,f=s.foods[0]
  return !!((k?.next||k?.watched)&&!e.swept&&e.age%150<115&&f.seen&&f.amount&&
    (k.singleFile||s.ants.some(a=>!a.rival&&a.id!==s.player)))
}
function atRim(a,f){
  return !a.inside&&a.moving&&!a.rival&&a.source===f.id&&
    (a.task==='forage'||a.load==='sugar')&&Math.hypot(a.x-f.x,a.y-f.y)<=rimRadius
}
function crowded(s,ants){
  const jam=s.foods[0]
  let count=0
  for(const a of ants)if(atRim(a,jam)&&++count===2)return true
  return false
}
export function kitchenExposure(s,ants){
  const watched=s.ecology.kitchen?.watched
  let amount=0
  for(const a of ants){
    const side=lane(a)
    if(side==='tiles'||(side&&side===watched))amount+=11
  }
  return amount
}

export function kitchenOrders(s,actions){
  const e=s.ecology,k=e.kitchen,t=e.age%150,f=s.foods[0]
  if(k?.coveredJam)return 'Lid on · '+k.coveredJam+' loads left. The jar reopens in '+(115-t)+
    's. Loaded workers keep their jam. Try Single file next breakfast.'
  if(e.swept)return 'Jam wiped away. Quiet returns in '+(150-t)+'s. Try a different edge next time.'
  if(f.seen&&f.amount&&f.name==='Jam'){
    for(const side of ['tiles','north','south']){
      const selected=f.planned?.placed>=(f.fell||0)&&f.planned.points?.length===paths[side].length&&
        f.planned.points.every((p,i)=>p.x===paths[side][i].x&&p.y===paths[side][i].y)
      actions.push({id:side,label:(selected?'✓ ':'')+pretty(side)+' trail',disabled:selected})
    }
  }
  let risk=''
  if(lidRisk(s)){
    actions.push({id:'space',label:k.singleFile?'End single file':'Single file',disabled:hidingJam(s)})
    risk=hidingJam(s)?'Keep hand orders clear of the watched rim. ':k.singleFile?'One Auto trip out at a time. Orders in progress continue. ':
      'The diner covers the jam if two ants meet at the rim. Single file spaces Auto trips. '
  }
  const off=hidingJam(s)?(s.focus===0?'Focus':'Auto jam trips')+' paused until 115s. ':
    e.policy&&t<47?'Auto jam trips pause at 47s. ':''
  const status=off+e.harvest+(e.harvest===1?' jam load':' jam loads')+' · exposure '+e.exposure+'%. '
  if(t>=115)return status+'Inspection over. Quiet returns in '+(150-t)+'s.'
  const goal=risk+(e.success||e.harvest>=3||e.breakfast?'Keep jam open until 115s. ':
    'Bring 3 loads or 1 at breakfast (65–115s). Keep jam open. ')
  if(k?.next)return status+(k.watched?pretty(k.watched)+' watched now. ':'')+pretty(k.next)+' edge watched in '+(k.at-t)+'s. Shift '+opposite(k.next)+' for toast. '+goal
  if(k?.watched)return status+'Avoid tiles and the '+k.watched+' edge. '+(k.crumbs?
    crumbs(k.crumbs)+' of toast '+opposite(k.watched)+' · carry jam there for +1 sugar. ':
    crumbs(k.banked)+' banked. ')+goal
  return status+goal+'Jam adds 1 sugar. Ten worker-seconds on bright tiles at breakfast trigger cleaning. Busy trails attract attention.'
}

// Hide holds new Auto trips, including generalists balancing stores. Trips
// in progress can clear the counter and hand-directed trips remain legal.
export function hidingJam(s){
  if(s.habitat!=='house'||!s.ecology?.policy)return false
  const t=s.ecology.age%150
  return t>=47&&t<115
}

function kitchen(s,e,ants,delivered,t,{warn,report,replenish,achieve}){
  const jam=s.foods[0]
  const active=t>=65&&t<115
  if(t===0){
    e.exposure=0
    e.swept=false
    e.harvest=0
    e.breakfast=0
    replenish(jam,36)
  }
  kitchenStep(s,ants,t,report)
  if(e.swept)jam.amount=0
  if(active&&e.policy)warn(s,jam)
  const k=e.kitchen
  if(active&&!e.swept&&!k.coveredJam){
    e.exposure=Math.min(100,e.exposure+kitchenExposure(s,ants))
    if(e.exposure>=100){
      e.swept=true
      jam.amount=0
      if(s.focus===jam.id)s.focus=-1
      s.trails=[]
      e.loss++
      report(s,'Footsteps! The jam was wiped away until the next quiet spell.','alarm')
    }else if(k.watched&&jam.amount&&crowded(s,ants)){
      // No extra food is created. The lid protects what is left, never
      // anything already on a worker. Arrival before the lid still pays.
      k.coveredJam=jam.amount
      jam.amount=0
      endCheck(k)
      e.exposure=0
      e.loss++
      report(s,'Two ants at the rim · jam covered until 115s. Loaded carriers keep their sugar.','alarm')
    }
  }
  const loads=delivered.filter(id=>id===jam.id).length
  if(loads&&!e.swept){
    // Condensed sugar is worth an extra unit, even outside breakfast.
    s.sugar+=loads
    e.harvest+=loads
    if(active)e.breakfast+=loads
  }
  if(t===115&&k.coveredJam){
    jam.amount=k.coveredJam
    k.coveredJam=0
    report(s,'Lid off · '+jam.amount+' loads left. Try Single file next breakfast.')
  }else if(t===115&&!e.swept&&(e.harvest>=3||e.breakfast>0)){
    achieve(s,'A safe jam trail survived breakfast')
  }
}

export default {
  id:'kitchen',habitat:'house',applies:s=>s.habitat==='house',
  second:kitchen,
  foodPriority(s,f,routes){
    if(f.id!==0)return
    const k=s.ecology?.kitchen
    if(k?.coveredJam||hidingJam(s))return 'avoid'
    // Count real outbound commitments, including those still underground.
    // A worker who has just picked up must clear the rim before the next.
    if(k?.singleFile&&s.ecology.age%150<115&&(routes?.get(0)||s.ants.some(a=>atRim(a,f))))return 'avoid'
  },
  order(s,id,report){
    const e=s.ecology
    const k=e.kitchen
    if(id==='space'&&lidRisk(s)&&!hidingJam(s)){
      k.singleFile=!k.singleFile
      report(s,k.singleFile?'Jam · one outward trip at a time':'Jam · crew free to gather together')
      return true
    }
    if(id==='hide'&&!e.swept&&!k?.coveredJam&&s.sugar>=2&&e.exposure>0){
      s.sugar-=2
      e.exposure=0
      report(s,'Kitchen scent masked')
      return true
    }
    return kitchenOrder(s,id,report)
  },
  orders(s,actions){
    const detail=kitchenOrders(s,actions)
    if(!s.ecology.kitchen?.coveredJam)
      actions.push({id:'hide',label:'Mask floor scent · 2 sugar',disabled:s.ecology.swept||s.sugar<2||!s.ecology.exposure})
    return detail
  }
}
