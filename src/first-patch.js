import {pantryTime,sugarPerLoad} from './economy.js'
import {gate,shaftCost} from './entrances.js'
import {intersectsRiver} from './breeze.js'
import {isWindow} from './cover.js'
import {parkWeather,cooledPath} from './park.js'
import {originalPeach} from './canopy.js'
import {carryPace} from './descent.js'
import {pantryPath,workTime} from './tunnels.js'
import {rate,pantry,east,onPatch,stored,walk} from './first-duration.js'
import {repeatBlock} from './haul.js'
import {canTeachTrip,handoffGoal} from './first-trip.js'
import {dist,route} from './terrain.js'
import {landmark} from './hazel.js'
import {watchingScout} from './rival.js'
import {contestedPeach,compareGrain,grainPreview,peachMark} from './park-grain.js'

// A fresh worker already at the mouth can start the marked route now.
// The Atlas must never silently reassign a different worker or colony job.
export function firstCarrier(s,f,focus){
  if(!isWindow(s.seed)||!originalPeach(s,f)||f.taught||f.planned||
    focus!==s.player||s.shaft||s.over||s.pacific)return
  const a=s.ants.find(a=>a.id===focus)
  if(!a||a.auto||a.haul||a.load||a.inside||a.grip||a.inspecting||a.task!=='idle'||
    dist(a,s.home)>=1||repeatBlock(s,a,f))return
  return a
}

// A Repeat carrier is already on Auto as she walks out. At the fruit
// she rejoins the head of the reversed path before taking her load home.
export function firstTime(s,a,plan,repeat=true,start=0){
  const path=plan.path
  if(path.length<2||!path.every(onPatch))return
  const pickup=walk(s,path,repeat?70:94,start)+1
  const arrival=walk(s,path.slice().reverse(),53*carryPace(a),pickup)
  return Math.round(stored(s,arrival)/rate)
}

// Opening an entrance doesn't move an established trail. Compare
// one immediate Repeat from the pantry through either entrance.
export function pantryChoice(s,f,focus){
  if(!s.shaft||!isWindow(s.seed)||!originalPeach(s,f)||!f.amount||s.issued!==1||
    s.over||s.pacific||s.searchNest||focus!==s.player||s.pathId==='mesh'&&s.pathEarned)return
  const a=s.ants.find(a=>a.id===focus)
  if(!a?.inside||a.task!=='idle'||a.auto||a.haul||a.load||a.grip||a.inspecting||
    a.walked?.length!==pantryPath.length||dist({x:a.ux,y:a.uy},pantryPath.at(-1))>=1||
    repeatBlock(s,a,f)||gate(s,a,f)!==s.shaft)return
  const path=[s.shaft,...route(s,s.shaft,f)]
  if(path.length!==2||!path.every(onPatch)||dist(path.at(-1),f)>1||route(s,f,s.shaft).length!==1||
    intersectsRiver(s.seed,path))return
  // Unmarked workers turn at the fruit without rejoining the marked line.
  const pickup=walk(s,path,70,east)
  const arrival=walk(s,path.slice().reverse(),53*carryPace(a),pickup)
  const seconds=Math.round(stored(s,arrival,east)/rate)
  const economy=s.lineage?.economy
  const bonus=economy?.policy==='trunk'&&economy.previous===f.id
  const duration=p=>firstTime(s,a,p,true,pantry)
  return {id:a.id,number:a.number,path,seconds,bonus,duration}
}

// A handoff needs one proved load, two more portions and time to
// choose Repeat in Brood. Omit ties at the precision shown to the player.
function handoffTip(s,f,marked,shortcut){
  if(s.firstTrip||!f.taught||f.amount<3||!canTeachTrip(s))return ''
  const pupae=s.brood.filter(b=>b.stage==='pupa')
  const seconds=Math.round(240*Math.min(...pupae.map(b=>1-b.progress)))
  return shortcut<seconds&&seconds<marked?
    ' After one load, pass the run in Brood before Worker 02 emerges in ~'+seconds+'s.':''
}

function pantryForecast(s,f,plan){
  const choice=pantryChoice(s,f,s.player)
  if(!choice)return
  const {number,seconds,bonus,duration}=choice
  const time=duration(plan)
  if(!time)return
  const warning=plan.risk?' · Rival nearby':''
  const east='East ~'+seconds+'s'+(bonus?' without +1':'')+'.'
  const tip=intersectsRiver(s.seed,plan.path)?'Simulated crossing. '+east:
    '“Let ants choose” clears the trail. '+east+' Start Repeat in Orders.'+handoffTip(s,f,time,seconds)
  return {detail:'Worker '+number+' · Repeat via main ~'+time+'s'+(bonus?' · Trunk +1':'')+warning,
    tip,duration}
}

// Count the sugar still available when a queued east shaft would open.
// This assumes the single worker's present upkeep and no other orders.
// The cost is paid at completion. Round the safe collection window down.
function shaftWindow(s,a,loads=2){
  if(!s.rooms||s.issued!==1||s.stats.delivered!==2-loads||s.searchNest||s.incoming||s.sugar<1||
    s.lineage&&s.lineage.species!=='trail')return
  const spare=s.sugar+loads*sugarPerLoad-shaftCost
  if(spare<0)return
  const upkeep=pantryTime({...s,sugar:spare+1},1)
  const dig=workTime(s,'shaft'),limit=upkeep-dig-1
  if(loads===2&&limit<1||limit>80||s.brood.some(b=>b.stage==='pupa'&&(1-b.progress)*240<=upkeep))return
  // Only a marked pickup earns the first half of a Trunk pair. Editing
  // after pickup preserves that mark. Both proposed second trips use it.
  const economy=s.lineage?.economy
  const bonus=a.tripRecord?.marked&&economy?.policy==='trunk'&&(loads===2||economy.previous===a.source)
  // At current upkeep the extra marked sugar covers one more meal.
  // Check both the price and the smaller window for keeping a reserve.
  const funded=bonus?pantryTime({...s,sugar:spare+2},1)-dig-1:limit
  return {limit,bonus,funded}
}

function inbound(s,f,focus){
  if(!isWindow(s.seed)||!originalPeach(s,f)||!f.amount||focus!==s.player||s.shaft||s.over||s.pacific)return
  const a=s.ants.find(a=>a.id===focus)
  if(s.pathId==='mesh'&&s.pathEarned)return
  if(!a?.auto||a.haul?.source!==f.id||a.source!==f.id||a.load!=='sugar'||a.task!=='home'||
    a.job!=='deposit'||a.grip||a.inspecting||a.inside||a.afterDrop||a.traffic||!a.path.length||dist(a.path.at(-1),s.home)>=1||
    !a.path.every(onPatch)||!onPatch(a)||repeatBlock(s,a,f))return
  return a
}

const remaining=(s,a)=>stored(s,walk(s,[a,...a.path],53*carryPace(a)))

function returning(s,f,focus){
  const a=inbound(s,f,focus)
  if(!a)return
  const current=remaining(s,a)
  // After depositing, Auto takes one tick to resume her standing order
  // and walks back from the pantry before starting the new trail.
  const duration=plan=>firstTime(s,a,plan,true,current+1+pantry)
  return {a,duration,load:a.haul.loads+2,home:Math.round(current/rate),shaft:shaftWindow(s,a)}
}

// A loaded repeat can still pass its run to Worker 02. Keep the shaft
// deadline in view and the actual Brood action available on that card.
function shaftOrBrood(s,a,title,hint){
  if(s.firstTrip?.repeat||handoffGoal(s,a,false)?.[2]!=='stores')return [title,hint]
  return [title,hint+' Open Brood to pass the run.','stores']
}

// Give the player time to edit while the first cargo is committed,
// then queue construction from the cutaway while the second is out.
export function shaftChoice(s,a){
  if(!s.rooms||s.shaft||s.issued!==1||!isWindow(s.seed)||a.task!=='home'||a.load!=='sugar'||
    a.source!==0||!originalPeach(s,s.foods[0])||a.inside)return
  if(a.afterDrop?.type==='shaft')return ['East shaft queued',
    'She will dig after unloading. The shaft costs '+shaftCost+' sugar at completion.']
  if(!inbound(s,s.foods[0],a.id))return
  if(!a.haul.loads&&!s.stats.delivered)return ['Choose the next trail',
    shaftWindow(s,a)?'In Orders, edit the peach trail. Her next route may decide if you can afford a shaft. This load stays on course.':
      'In Orders, edit the peach trail to compare her second trip. This load stays on course.','orders']
  if(a.haul.loads!==1)return
  const window=shaftWindow(s,a,1)
  if(!window)return
  const seconds=Math.round(remaining(s,a)/rate)
  if(seconds>window.funded)return shaftOrBrood(s,a,'One more load?',
    'Upkeep may leave less than '+shaftCost+' sugar before the shaft opens. Repeat will keep her gathering.')
  const cost=window.bonus&&seconds<window.limit?'It may leave just 1 sugar.':'It may empty the pantry.'
  return shaftOrBrood(s,a,'Shaft or another load?',
    'View nest → East shaft queues a '+shaftCost+'-sugar dig after delivery and ends Repeat. '+cost)
}

export function repeatPlan(s,f,focus,direct,bridge,rim){
  const trip=returning(s,f,focus)
  if(!trip)return
  const {a,load,shaft,home,duration}=trip
  const brief=duration(direct),detour=duration(bridge),best=Math.min(brief,detour)
  const contested=contestedPeach(s,a,f)
  const watch=s.lineage?.species==='seed'&&watchingScout(s,f)
  const grain=!watch&&!contested&&!direct.risk&&!bridge.risk&&compareGrain(s,a,brief,detour,rim)
  const hint=contested||
    (watch?'Red is watching Peach. Check the yard before changing trails.':grain?.hint)||
    (!shaft?'Current load ~'+home+'s. A new trail changes her next trip.':
    best>shaft.funded?'Upkeep may leave less than '+shaftCost+' sugar for a shaft. Keep gathering.':
    shaft.bonus&&best>shaft.limit?'Trunk line +1 may cover the shaft and empty the pantry.':
    shaft.bonus?'Trunk line +1. Store both within ~'+shaft.limit+'s for a shaft and 1 sugar left.':
    'Store both within ~'+shaft.limit+'s for a '+shaftCost+'-sugar shaft at current upkeep.')
  const mark=rim&&s.lineage?.species==='seed'?' '+peachMark(f,direct,bridge,rim):''
  return {id:a.id,number:a.number,load,hint:hint+mark,direct:brief,bridge:detour,...(grain&&{grain})}
}

function returningForecast(s,f,plan,grain){
  const trip=returning(s,f,s.player)
  if(!trip)return
  const {a,load,shaft,home,duration}=trip,seconds=duration(plan)
  if(!seconds)return
  const warning=plan.risk||watchingScout(s,f)?' · Rival nearby':''
  const contested=contestedPeach(s,a,f)
  const choice=intersectsRiver(s.seed,plan.path)?'Simulated crossing. Her new trail starts next trip.':
    contested?contested:
    grain&&!plan.risk?grainPreview(s,a,seconds,grain):
    !shaft?'The new trail starts after this load.':
    seconds>shaft.funded+1?'Upkeep may leave less than '+shaftCost+' sugar for the shaft.':
    shaft.bonus&&seconds<shaft.limit?'Trunk line +1. A shaft may leave just 1 sugar.':
    shaft.bonus?'Trunk line +1. A shaft may empty the pantry.':
    seconds<shaft.limit?'Opening the shaft may empty the pantry.':
    'Close to upkeep. Save a spare load for the shaft.'
  const label=contested?'next if fruit remains ~':'load '+load+' stored in ~'
  return {detail:'Worker '+a.number+' · '+label+seconds+'s'+warning,
    tip:'Current load ~'+home+'s. '+choice,duration}
}

export function firstForecast(s,f,plan,gather,repeat,grain){
  if(!gather)return returningForecast(s,f,plan,grain)??pantryForecast(s,f,plan)
  const a=firstCarrier(s,f,s.player)
  if(!a)return
  const duration=p=>firstTime(s,a,p,repeat)
  const seconds=duration(plan)
  if(!seconds)return
  const site=landmark(s.seed)
  const place=site?'Hazel Ave · '+site.short+' · ':''
  const warning=plan.risk?' · Rival nearby':''
  const hint=intersectsRiver(s.seed,plan.path)?'Simulated crossing.':
    cooledPath(plan.path,s.seed)?'The blue strip stays cool.':'Clouds cool the clearing.'
  return {detail:'Worker '+a.number+' · first load ~'+seconds+'s'+warning,
    tip:place+parkWeather(s.time)+'. '+hint,duration}
}
