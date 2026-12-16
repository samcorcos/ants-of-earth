// Read-only projection of the loaded leg at Willow Creek. Follow the same
// geometry, daylight and one-second flood samples as a normal trip. No map
// knowledge, worker position or cargo is copied from the recorded walk.
import {relayPicker} from './relay-duty.js'
import {dist,exposed,heat,route} from './terrain.js'
import {pantryPath,shaftPath} from './tunnels.js'
import {carryPace} from './descent.js'
import {unsafe,ledge,sunriseBerry,deck} from './sunrise.js'
import {ledgeScent} from './sunrise-scent.js'
import {pantryTime} from './economy.js'

function ready(s,f){
  return s.sunrise&&s.habitat==='creek'&&s.ecology&&f?.seen&&f.amount&&
    f.id===12&&dist(f,sunriseBerry)<1
}
function atHome(s){
  const a=s.ants.find(b=>b.id===s.player&&!b.rival)
  if(a&&!a.auto&&!a.load&&!a.haul&&!a.visiting&&a.task==='idle'&&
    (a.inside&&a.walked?.length||!a.inside&&dist(a,s.home)<1))return a
}

const rate=30
function tunnel(points){
  let ticks=1
  for(let i=1;i<points.length;i++)ticks+=Math.ceil(dist(points[i-1],points[i])*rate/95)
  return ticks
}
const store=tunnel(pantryPath)+3*rate
const eastStore=tunnel(shaftPath.slice(pantryPath.length-1))+3*rate

function project(s,path,a){
  const returning=!!a?.load
  let ticks=a?(a.inside?tunnel(a.walked):0):tunnel(pantryPath)
  const clock=s.ecology.age+(s.ecology.fraction||0)
  let crossed=false,sheltered=false,risk
  function leg(p,q,loaded){
    const speed=loaded?53*(a?carryPace(a):1):a?94:70
    const length=dist(p,q)
    if(!length){if(returning)ticks++;return}
    let d=0
    while(d<length){
      const x=p.x+(q.x-p.x)*d/length,y=p.y+(q.y-p.y)*d/length
      ticks++
      const t=ticks/rate
      d=Math.min(length,d+speed*(exposed(x,y)?1-.65*heat(s.time+t):1)/rate)
      if(!loaded)continue
      const second=Math.floor(clock+t+1e-7)
      if(second===Math.floor(clock+t-1/rate+1e-7))continue
      const at={x:p.x+(q.x-p.x)*d/length,y:p.y+(q.y-p.y)*d/length}
      if(ledge(at))sheltered=true
      if(unsafe(at)){
        crossed=true
        if(second%150>=100)risk??={at,in:Math.round(t)}
      }
    }
  }
  if(returning){
    for(let i=1;i<path.length;i++)leg(path[i-1],path[i],true)
  }else{
    for(let i=1;i<path.length;i++)leg(path[i-1],path[i],false)
    ticks++ // Rejoin the pickup point before following the standing line home.
    for(let i=path.length-1;i>0;i--)leg(path[i],path[i-1],true)
  }
  const underground=returning&&s.shaft&&dist(path.at(-1),s.shaft)<1?eastStore:store
  return {risk,seconds:Math.round((ticks+underground)/rate),crossed,ledge:sheltered&&!crossed}
}

const time=r=>r.risk?'flood risk in ~'+r.risk.in+'s':'~'+r.seconds+'s'
const pantry=s=>pantryTime(s,s.ants.filter(a=>!a.rival&&!a.visiting).length)
const supply=left=>left?'Sugar for ~'+left+'s':'No sugar left'

export function crossingPreview(s,f,plan,gather=true){
  if(!ready(s,f)||!plan.path.length)return
  const a=gather?atHome(s):undefined
  if(gather&&!a)return
  const who=a?'Worker '+a.number:f.name+' · carrier'
  const trip=project(s,plan.path,a)
  const left=pantry(s)
  const caution=plan.risk?' A rival is nearby.':''
  const tip=trip.risk?'A flood can take this load. Bend the trail onto the ledge.':
    (trip.ledge?'The ledge protects this load. ':'')+
    (left<=trip.seconds?'Stores may run out first. Check other carriers.':
      'About '+(left-trip.seconds)+'s to spare if the path stays clear.')
  const scent=!gather&&f.taught&&ledgeScent(s,f,deck[1])
  const chain=s.lineage?.species==='trail'?' Unmarked trips break the bonus chain.':''
  const choice=scent?'Let ants choose · Auto checks for ledge scent (~'+scent+'s left) at pickup in rising or high water.'+chain:tip
  return {detail:who+' · '+time(trip)+' · '+supply(left),tip:choice+caution}
}

export function compareCrossing(s,f,r,plan,direct){
  if(!ready(s,f)||r.rise==null)return
  const a=atHome(s)
  // Recorded turns round to tenths. A direct trip also bends around rocks,
  // and retracing those same corners does not earn a second option.
  const same=plan.path.length===direct.path.length&&plan.path.every((p,i)=>dist(p,direct.path[i])<.1)
  const old=project(s,plan.path,a),cut=same?old:project(s,direct.path,a)
  const left=pantry(s)
  const now=s.ecology.age%150
  const phase=now<100?'flood in '+(100-now)+'s':'low water in '+(150-now)+'s'
  const label=same?'Direct again':old.ledge?'Ledge':'Old trail'
  const who=a?'Worker '+a.number:'A carrier leaving the pantry'
  const choice=label+' '+time(old)+(same?'':' · Direct '+time(cut))
  const note=who+' now · '+choice+'. '+supply(left)+' at current use. Estimates ignore traffic and other loads.'
  return {worker:a?.number,old,cut,left,label,phase,choice,note,direct:direct.path}
}

// A bend replaces the rest of this one return, including the leg after
// the clicked point. A marker on the ledge can still cut across water.
export function bendPreview(s,a,marker){
  if(!s.sunrise||s.habitat!=='creek'||!s.ecology||!a?.load||a.inside||
    a.task!=='home'||!a.target||!a.path?.length||a.grip||a.inspecting||a.errand||
    relayPicker(s,a)||Math.max(a.x,marker.x)<1700)return
  const out=route(s,a,marker)
  if(!out.length)return
  const back=route(s,out.at(-1),a.target)
  if(!back.length)return
  const keep=project(s,[a,...a.path],a)
  const bend=project(s,[a,...out,...back],a)
  if(!keep.crossed&&!bend.crossed&&!keep.ledge&&!bend.ledge)return
  const eta=r=>r.risk?'flood risk '+(r.risk.in?'~'+r.risk.in:'<1')+'s':'~'+r.seconds+'s'
  return {keep,bend,detail:'Keep '+eta(keep)+' · Right-click '+eta(bend)}
}
