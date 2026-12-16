import {firstCarrier,firstTime,pantryChoice,repeatPlan} from './first-patch.js'
import {banks,intersectsRiver} from './breeze.js'
import {cooledPath,parkWay,preparePark,parkWeather} from './park.js'
import {isWindow} from './cover.js'
import {terrain} from './terrain.js'
import {planRoute} from './trail.js'
import {northRim as north,originalPeach,rimScent} from './canopy.js'

// Compare the two detours under full sun even if the clouds have arrived.
// A selected trail should not jump to another part of the map as time passes.
let last
export function patchRoutes(seed){
  if(last?.seed===seed)return last
  const s={...terrain(seed),seed,time:0,heat:0,ants:[]}
  preparePark(s)
  const time=path=>planRoute(s,s.foods[0],path).seconds
  const way=isWindow(seed)&&time(north)<time(parkWay)?north:parkWay
  const label=isWindow(seed)?way===north?'North rim':'South rim':'Green rim'
  last={seed,way,label,direct:time([]),detour:time(way)}
  if(banks(seed).length){
    last.overlap=[[],north,parkWay].some(markers=>intersectsRiver(seed,[s.home,...markers,s.foods[0]]))
    // The caption describes the plotted choices, including both ramps.
    last.breeze=[[],way].some(markers=>cooledPath([s.home,...markers,s.foods[0]],seed))
  }
  s.time=60
  last.cloud=time([])
  return last
}

// Preview the two trips against the light at this instant. Show the last
// traces at each end separately. A loaded return refreshes the scent at the
// peach before the entrance, so the home reading can outlast the far one.
export function patchPlan(s,focus){
  const f=s.foods[0]
  if(!originalPeach(s,f)||!f.amount)return
  const rim=patchRoutes(s.seed)
  const fresh=loaded=>{
    const mark=rimScent(s,f,loaded)
    return mark?.way===rim.way?mark.seconds:0
  }
  const gate=fresh(false),fruit=fresh(true)
  const scent=gate||fruit?'Scent left · nest '+gate+'s / peach '+fruit+'s':'No fresh rim scent'
  const hint=s.shaft?'Free carriers prefer the east shaft. A marked trail sends them through the main nest.':
    !f.taught&&rim.overlap?'Simulated terrain. Some paths cross mapped water here.':
    !f.taught&&rim.breeze?'The river breeze cools the blue strip. Clouds cool both paths.':
    !f.taught?'Carry a load back on the rim to leave a trail for your sisters.':
    gate||fruit?'Let ants choose. Auto cuts across in clouds. Repeat keeps fresh rim scent alive.':
    'Mark the rim and bring back a load to renew the scent. A direct trail stays short.'
  const direct=planRoute(s,f),bridge=planRoute(s,f,rim.way)
  const a=firstCarrier(s,f,focus)
  const first=a&&{id:a.id,number:a.number,direct:firstTime(s,a,direct),bridge:firstTime(s,a,bridge)}
  const next=repeatPlan(s,f,focus,direct,bridge,!rim.overlap&&rim.label)
  if(next&&rim.overlap)next.hint='Simulated terrain. Some paths cross mapped water here.'
  const offer=!rim.overlap&&pantryChoice(s,f,focus)
  const east=offer?{id:offer.id,number:offer.number,seconds:offer.seconds,
    direct:offer.duration(direct),bridge:offer.duration(bridge),
    hint:'For east, open a trail and use Let ants choose.'+(offer.bonus?' The unmarked load loses Trunk +1.':'')}:undefined
  return {phase:parkWeather(s.time),food:f.name,id:f.id,gate,fruit,scent,hint,label:rim.label,
    direct,bridge,first,next,east}
}
