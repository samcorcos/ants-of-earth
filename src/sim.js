import {spareTrip,spareGoal} from './next-fruit.js'
import {inboundLift,carrierForLift,callAfterDrop,pendingHelper,checkCall} from './lift-call.js'
import {spentSugar} from './sugar.js'
import {freeForager,helpResponder,liftBlock,relayPicker} from './staffing.js'
import {handOff,finishHandOff} from './hand-off.js'
import {pioneerReceipt,layClutch,clutchTime} from './founding.js'
import {dragOrder,dragStep,scrapStep,takeScrap,dropGrip} from './drag.js'
import {cropReceipt,cropPause} from './crop.js'
import {searchStep,interruptSearch} from './resettle.js'
import {firstDeparture,firstReceipt} from './first-trip.js'
import {recordCohort} from './adaptation.js'
import {redirectMarkedReturn,meshPace} from './trail-path.js'
import {firstDigRun,nurseryDig,queuePatch,releaseRoute,startRoute,followScent,haulStep,soloCarrier,repeatBlock} from './haul.js'
import {handler,stepMechanics,habitatRule,terrainRule,returnCarrier,afterAging,
  speciesRule,mealPortions,feedCrop,upkeepRule,groundPace} from './mechanics/index.js'
import {recordClash,survivorStatus} from './clash.js'
import {pickedFruit,weighFruit} from './harvest.js'
import {huntReceipt,huntTarget,restPrey,spareBreeder,scouting,checkPrey} from './prey.js'
import {advanceContact} from './contact.js'
import {atGate,emptySearch,hungryScent,searchTarget,recordSearch,observeHarvest} from './search.js'
import {advanceOpening,releaseShift,shareFind,pairedFind,pairedReceipt} from './opening.js'
import {rivalPace,initRival,rivalSense,rivalObserve,rivalPartner,rivalRepelled} from './rival.js'
import {migrationSense,proposeMove} from './exodus.js'
import {redGoal,redReceipt} from './red-reserve.js'
import {packDeposit} from './pledge.js'
import {checkCacheGuard} from './cache-watch.js'
import {advanceSatellite,cacheDrop,shuttle,shuttlePickup} from './satellite.js'
import {nutrition,meal,rememberMeal} from './brood.js'
import {hatchFrame,strong,frameLoad,carryPace} from './descent.js'
import {ageWorkers,succeedWorker} from './cohorts.js'
import {sampleTrails,recruitSense,gateScout,deliveredReport} from './recruit.js'
import {prepareTraffic} from './traffic.js'
import {gate,startShaft,finishShaft,shaftCost} from './entrances.js'
import {shaftPath,workTime} from './tunnels.js'
import {reserveTarget,workerSeconds,sugarPerLoad,starvationTime} from './economy.js'
import {configureScenario} from './scenarios.js'
import {beginShadow,trackShadow,shadowTarget} from './shadow.js'
import {planRoute} from './trail.js'
import {terrain,route,dist,point,passable,recordFootstep,exposed,heat,shadedRoute} from './terrain.js'
import {entrance,pantryPath,queenPath,nursePath,digPaths} from './tunnels.js'

function notify(s,text,kind='info'){
  s.message=text
  s.events.push({time:s.time,text,kind})
  if(s.events.length>40) s.events.shift()
}

export function worker(s,rival=false,brood){
  const a={career:{born:s.time,delivered:0,fed:0,dug:0,finds:0,escapes:0},...point(rival?s.rival:s.home),id:s.next++,rival,angle:-.6,moving:false,
    load:null,task:'idle',role:'general',auto:true,inside:false,reason:'Ready to scout',progress:0,
    target:null,path:[],walked:[],crumbs:[],wait:0,source:-1,visible:!rival,
    health:1,cooldown:0,ux:entrance.x,uy:entrance.y}
  const c=rival?s.rival:s
  c.issued=(c.issued??(s.ants.filter(v=>v.rival===rival).length+c.stats.lost))+1
  a.number=c.issued
  if(brood?.natal&&!rival)a.career.inherited={...brood.natal.traits}
  hatchFrame(s,a,brood?.natal?.family,brood)
  s.ants.push(a)
  return a
}

function credit(a,entry){
  a.career??={born:0}
  a.career[entry]=(a.career[entry]||0)+1
}

function colony(){
  return {sugar:4,protein:0,rooms:0,capacity:4,energy:0,
    brood:[{stage:'pupa',progress:.25},{stage:'larva',progress:0}],
    larvae:1,pupae:1,lay:0,hungry:0,focus:-1,stats:{delivered:0,fed:0,lost:0}}
}
export function createGame(seed=42,mode='oak',groundSeed=seed){
  const s={...terrain(groundSeed),...colony(),ants:[],seed,groundSeed,player:0,next:0,
    time:0,heat:0,trails:[],events:[],message:'',over:false,tick:0}
  Object.assign(s.rival,colony(),{rooms:1,capacity:7})
  configureScenario(s,mode)
  const first=worker(s)
  first.auto=false
  first.crumbs=[point(first)]
  worker(s,true)
  worker(s,true)
  s.foods[6].known=s.foods[7].known=true
  notify(s,'Follow a scent to find food')
  return s
}

function reset(a,task='idle',reason='Awaiting orders',nextPath){
  if(a.load&&a.tripRecord?.marked)redirectMarkedReturn(a,nextPath)
  // Close a freehand stroke at key-up or when a click takes over. A
  // visibility-graph route already supplies all its own endpoints.
  if(a.task==='drive'&&task!=='drive'&&!a.load&&!a.rival&&a.crumbs?.length&&dist(a,a.crumbs.at(-1))>.01){
    a.crumbs.push(point(a))
    if(a.crumbs.length>120)a.crumbs.shift()
  }
  if(a.scentId!=null)delete a.scentId
  if(task!=='escort'&&a.relieveAt!=null)delete a.relieveAt
  if(a.nextJob&&!(a.task==='tunnel'&&task===a.job))delete a.nextJob
  Object.assign(a,{task,reason,shadowId:null,path:[],target:null,progress:0,wait:0,moving:false,drive:null})
}
function walkNest(a,path,job,reason,door){
  a.outbound=null
  const old=a.walked
  let i=0
  while(i<Math.min(old.length,path.length)&&dist(old[i],path[i])<.01) i++
  const back=old.slice(Math.max(0,i-1)).reverse()
  if(a.inside && back.length && dist(back[0],{x:a.ux,y:a.uy})<.01) back.shift()
  // Home can enter directly within 15 units. If she was already on the
  // final leg to this entrance, it is the same marked return.
  reset(a,'tunnel',reason,door&&a.tripRecord?.marked?[door]:undefined)
  a.inside=true
  a.path=back.concat(path.slice(i))
  a.job=job
  a.walked=old
  a.destination=path
}

export function surface(s,a,to,job,reason,via=null){
  if(a.inside){
    const east=!via&&job==='forage'&&gate(s,a,to)===s.shaft
    walkNest(a,east?shaftPath:[entrance],'exit',east?'Leaving through the east shaft':'Returning to daylight')
    a.outbound={to:point(to),job,reason,via}
    return
  }
  let path=via?.length?via.map(point):route(s,a,to)
  if(a.auto&&!via)path=shadedRoute(s,a,to,path)
  reset(a,job,reason,path)
  a.path=path
  a.target=point(to)
}

function nest(s,a,job='enter',door=gate(s,a)){
  if(a.load) job='deposit'
  const c=a.rival?s.rival:s
  if(!a.inside&&dist(a,door)>15){
    surface(s,a,door,'home',a.load?'Bringing '+a.load+' to storage':'Returning to the nest')
    a.job=job
    return
  }
  if(!a.inside){
    a.walked=door===s.shaft?shaftPath.slice():[entrance]
    a.ux=a.walked.at(-1).x
    a.uy=a.walked.at(-1).y
    a.crumbs=[]
    a.markedTrip=false
  }
  const paths={deposit:pantryPath,feed:nursePath,attend:nursePath,dig:digPaths[c.rooms],visit:queenPath}
  const reasons={deposit:'Delivering to the pantry',feed:'Walking to the nursery',attend:'Taking a shift in the nursery',dig:'Reaching the dig site',visit:'Visiting the queen'}
  walkNest(a,paths[job]||pantryPath,job,reasons[job]||'Entering the nest',door)
}

export function harvest(s,a,f,reason){
  a.source=f.id
  // A marked trail is a standing order. Rejoin at the nest so a carrier
  // never jumps sideways or cuts through a rock when assigned in the field.
  if(!a.rival&&f.planned&&f.planned.placed>=(f.fell||0)&&(a.inside||dist(a,f)>80)){
    // A standing order must not become a learned trail, even if cleared
    // while this worker is still on the outbound leg.
    a.markedTrip=true
    const approach=a.inside||dist(a,s.home)<1?[]:route(s,a,s.home)
    return surface(s,a,f,'forage','Following your route to '+f.name,approach.concat(f.planned.path.slice(1)))
  }
  const fromHome=!a.rival&&a.auto&&f.taught&&(a.inside||dist(a,s.home)<35)&&gate(s,a,f)!==s.shaft
  const learned=fromHome&&terrainRule(s.mode)?.carrier?.(s,a,f)
  if(learned)return surface(s,a,f,'forage',learned.reason,learned.path)
  const via=fromHome&&dist(a,s.home)<35&&f.line?.length?f.line:null
  surface(s,a,f,'forage',reason||(via?'Following the '+f.name+' trail':'Seeking '+f.kind+' at '+f.name),via)
}

const roles=['general','carrier','nurse','scout','guard']
const onFoodRoute=b=>b.task==='forage'||b.task==='waiting'||b.task==='tunnel'&&b.outbound?.job==='forage'
const feeding=b=>b.task==='feed'||(b.task==='tunnel'||b.task==='home')&&b.job==='feed'

function setRole(s,id,role){
  const b=s.ants.find(v=>!v.rival&&v.id===id)
  if(!b||!roles.includes(role)) return
  releaseRoute(s,b,'Role changed')
  releaseShift(s,b)
  b.role=role
  b.auto=true
  b.afterDrop=null
  if(b.nextJob)delete b.nextJob
  // Keep a meal in transit and finish an excavation that's already under way.
  if(!b.load&&!['dig','flee'].includes(b.task)){
    reset(b,'idle','Taking up '+role+' duties')
    b.outbound=null
    b.source=-1
  }
  notify(s,'Worker '+(b.number??b.id+1)+' · '+role)
}

// Explore neighboring unvisited sectors, turning toward a scent only within
// sniffing distance. Never consult distant, undiscovered food or rival locations.
function scout(s,a){
  if(s.recruit&&gateScout(s,a,surface))return
  const probe=searchTarget(s,a,'sugar')
  if(probe)return surface(s,a,probe.point,'scout',probe.why)
  s.surveyed??={}
  const team=s.ants.filter(v=>!v.rival&&v!==a&&v.task==='scout'&&v.target)
  const visited=s.surveyed
  let score=Infinity, destination
  const scent=s.foods.filter(f=>!f.seen&&f.amount&&dist(a,f)<530)
    .sort((u,v)=>dist(a,u)-dist(a,v))[0]
  if(scent) return surface(s,a,scent,'scout','Tracking an unfamiliar scent')
  for(let i=0;i<70;i++){
    const p={x:160+320*(i%10),y:155+315*Math.floor(i/10)}
    const age=s.time-(visited[i]??-3600)
    const redundant=team.some(b=>dist(p,b.target)<330)
    const value=dist(a,p)+Math.max(0,300-age)*8+(redundant?1800:0)
    if(value<score){score=value;destination=p}
  }
  surface(s,a,destination,'scout','Searching ground beyond known trails')
}

function escort(s,a){
  if(speciesRule(s)?.escort?.(s,a,surface,harvest))return
  const team=s.ants.filter(b=>!b.rival&&b!==a)
  let best=-Infinity, ward
  for(const b of team){
    if(b.inside||!(b.load||onFoodRoute(b))||b.task==='flee') continue
    const f=s.foods[b.source]
    const risk=s.ants.some(v=>v.rival&&v.visible&&dist(v,b)<300)
    const covered=team.some(v=>v.task==='escort'&&v.escortId===b.id)
    const value=(risk?800:0)+(f?.alarm>s.time?400:0)+(b.load?150:0)
      +(a.escortId===b.id?200:0)-(covered?500:0)-dist(a,b)/4
    if(value>best){best=value;ward=b}
  }
  if(a.role==='guard'){
    const post=habitatRule(s)?.guardPost?.(s,a,ward)
    if(post){
      a.escortId=null
      reset(a,'idle',post.label)
      a.wait=.4
      return
    }
  }
  a.escortId=ward?.id??null
  if(!ward){
    if(!a.inside&&dist(a,s.home)>60) return surface(s,a,s.home,'move','Returning to guard the entrance')
    reset(a,'idle','Guarding the entrance until a forager leaves')
    a.wait=.5
    return
  }
  surface(s,a,ward,'escort','Escorting worker '+(ward.number??ward.id+1)+' until she returns')
  a.refresh=s.time+.4
}

export function canBend(s,a){
  return a?.load&&!a.inside&&a.task!=='flee'&&!a.errand&&!relayPicker(s,a)
}

const noSugar='Digging needs one sugar'
function digBlocked(s,a){
  if(s.ants.some(b=>!b.rival&&a!==b&&(b.task==='dig'||(['home','tunnel'].includes(b.task)&&b.job==='dig'))))return 'One worker is already digging'
  if(s.rooms>=4)return 'All chambers excavated'
  if(!s.sugar)return noSugar
}
function feedBlocked(s){
  if(!s.protein)return 'Bring protein to the nest first'
  if(!s.larvae)return 'No hungry larvae'
  if(!mealPortions(s))return 'Need fungal food · bring fruit and keep a Nurse underground'
}
export function command(s,c,continuing=false){
  if(!s.liftCall&&s.satellite?.guard==null)return issue(s,c,continuing)
  const result=issue(s,c,continuing)
  if(s.liftCall)checkCall(s)
  if(s.satellite?.guard!=null)checkCacheGuard(s)
  return result
}
function issue(s,c,continuing){
  if(c.type==='repeat'&&c.helper!=null&&!s.over){
    const f=s.foods[c.id],b=soloCarrier(s,f)
    if(!b||b.id!==c.helper)return notify(s,'This sister is busy')
    startRoute(s,b,f,harvest,notify)
    if(b.haul)releaseShift(s,b,'Assigned a route')
    return
  }
  if(c.type==='drag'&&!s.over){
    const result=dragOrder(s,c.key,surface,harvest)
    notify(s,result)
    return !!s.drag||result.startsWith('Workers ')
  }
  const a=s.ants.find(v=>v.id===s.player)
  if(c.type==='checkPrey'&&a&&!s.over)return checkPrey(s,a,c.key,harvest,notify,surface)
  // Refusal keeps the route. Stored protein can fund a stop between
  // loads, after unloading sugar or after opening the chamber.
  if(c.type==='feed'&&(a?.haul||a?.afterDrop)&&a.load!=='protein'&&!s.over&&!c.resume){
    if(c.queue&&a.haul?.feedOnce){
      delete a.haul.feedOnce
      return notify(s,'Skipping the nursery · Repeat stays on')
    }
    const why=feedBlocked(s)
    if(why)return notify(s,why)
    if(c.queue&&a.haul){
      if(feeding(a))return notify(s,'Feeding now · then back to the trail')
      const digging=a.task==='dig'||a.task==='tunnel'&&a.job==='dig'
      if(digging||a.load==='sugar'&&a.haul.source===a.source){
        a.haul.feedOnce=true
        return notify(s,digging?'Finish digging, feed, then repeat':
          a.haul.digOnce?'Unload, feed, dig, then repeat':'Unload, feed once, then repeat')
      }
      if(a.haul.digOnce)return notify(s,'Finish this trip and dig first · K skips the dig')
      if(!a.load&&s.foods[a.haul.source]?.seen&&(a.task==='idle'||a.task==='forage'||
          a.task==='tunnel'&&a.job==='exit'&&a.outbound?.job==='forage')){
        nest(s,a,'feed')
        return notify(s,'Feed from the pantry, then repeat')
      }
      return notify(s,'Finish this trip before feeding · Repeat stays on')
    }
  }
  // A dig that cannot start must not cost the worker her repeat route,
  // shared carry, shelter search or any other assignment.
  if(c.type==='dig'&&a&&!s.over){
    if(c.queue&&a.haul?.digOnce){
      delete a.haul.digOnce
      return notify(s,'Skipping the dig · Repeat stays on')
    }
    // Pressing K again at the dig site must not release her route.
    if(a.haul&&(a.task==='dig'||['home','tunnel'].includes(a.task)&&a.job==='dig'))return
    const why=digBlocked(s,a)
    if(why&&!(why===noSugar&&a.load==='sugar'))return notify(s,why)
  }
  // The yard can show another sister’s sightings even while we unload.
  // Confirm personal sight and free jaws before touching any assignment.
  const shadow=c.type==='shadow'&&a&&!s.over&&shadowTarget(s,a,c.id)
  if(c.type==='shadow'&&!shadow)return
  if(s.group?.retry&&s.player===s.group.lead&&!['trail','assign','help','role','nutrition'].includes(c.type))s.group.retry.canceled=true
  if(!a||s.over) return
  if(a.load&&c.type==='move'&&c.queue===true&&Number.isSafeInteger(c.scentId))
    return queuePatch(s,a,c,notify)
  if(a.resumeWork&&!continuing&&!['assign','help','follow','switch','trail','role','nutrition'].includes(c.type))delete a.resumeWork
  if(s.drag){
    const target=c.type==='switch'||c.type==='role'?s.ants.find(v=>v.id===c.id):a
    if(target?.grip&&!['assign','trail','nutrition','help','follow','releaseHaul'].includes(c.type))notify(s,dropGrip(s))
  }
  if(s.searchNest){
    const target=c.type==='switch'?s.ants.find(v=>v.id===c.id):a
    if(target?.inspecting&&!['assign','trail','nutrition','role','help','follow','releaseHaul'].includes(c.type))
      interruptSearch(s,notify)
    if(s.searchNest?.step==='escort'&&['feed','visit'].includes(c.type))return notify(s,'Queen and brood are on the move')
  }
  if(c.type==='move'&&c.repeat===true){
    const f=Number.isSafeInteger(c.scentId)&&s.foods[c.scentId]
    if(!f||f.x!==c.x||f.y!==c.y)return notify(s,'Choose a food scent')
    if(f.seen)startRoute(s,a,f,harvest,notify)
    else followScent(s,a,f,surface,notify)
    if(a.haul)releaseShift(s,a,'Assigned a route')
    return
  }
  if(c.type==='repeat'){
    startRoute(s,a,s.foods[c.id],harvest,notify)
    if(a.haul)releaseShift(s,a,'Assigned a route')
    return
  }
  // A nursery stop belongs to this load. It follows the carrier if
  // we switch sisters. It never redirects a later trip or spends in advance.
  if(c.type==='feed'&&c.resume&&a.haul){
    if(feeding(a))return notify(s,'Feeding now · then back to the trail')
    if(a.load!=='protein'||a.source!==a.haul.source)return notify(s,'Bring back a protein load first')
    if(a.haul.feedOnce){
      delete a.haul.feedOnce
      return notify(s,a.haul.digOnce?'Unload, dig, then repeat':'Skipping the nursery · Repeat stays on')
    }
    if(!s.larvae)return notify(s,'No hungry larvae')
    if(!mealPortions(s))return notify(s,'Need fungal food · keep a Nurse underground')
    a.haul.feedOnce=true
    return notify(s,a.haul.digOnce?'Unload, feed, dig, then repeat':'Unload, feed once, then repeat')
  }
  if(c.type==='dig'&&c.queue&&firstDigRun(s,a)){
    a.haul.digOnce=true
    return notify(s,'After delivery · dig for one sugar, then Repeat · K skips the dig')
  }
  if(c.type==='dig'&&c.queue&&nurseryDig(s,a)){
    a.haul.digOnce=true
    return notify(s,'Feed, dig for one sugar, then repeat · K skips the dig')
  }
  if(c.type==='releaseHaul'){
    const b=s.ants.find(v=>!v.rival&&v.id===c.id)
    if(b?.haul)releaseRoute(s,b,'Released')
    return
  }
  if(a.haul&&['drive','move','food','cancel','dig','shaft','feed','visit','retreat','home','shadow','auto','exit','enter','joinScout'].includes(c.type))
    releaseRoute(s,a,'Orders changed')
  // Queue chamber orders throughout a return trip, including the surface.
  // A repeated order must preserve the route and the unloading timer.
  const chamber=['feed','dig','shaft','visit'].includes(c.type)
  if(a.load&&(chamber||a.inside&&['food','move','east','exit','home','drop','enter'].includes(c.type))){
    const returning=a.task==='home'&&a.job==='deposit'&&!relayPicker(s,a)
    const depositing=a.task==='deposit'||(a.task==='tunnel'&&a.job==='deposit')
    if(!returning&&!depositing) nest(s,a)
    if(!['home','drop','enter'].includes(c.type)){
      a.auto=false
      a.afterDrop={...c}
      notify(s,'After delivery · '+c.type)
    }
    return
  }
  if(['feed','dig'].includes(c.type)&&(a.task===c.type||(['home','tunnel'].includes(a.task)&&a.job===c.type))) return
  const f=s.foods.find(v=>v.id===c.id)
  const mechanic=handler(s,c.type)
  if(mechanic)return mechanic(s,a,c,notify,command)
  switch(c.type){
    // A pantry handoff is only valid for the two workers and fruit
    // pictured together. Reject a stale click before assigning either.
    case 'splitFruit': {
      if(typeof c.key!=='string'||!c.key.startsWith('splitFruit:')||
        spareGoal(s,a)?.[2]!==c.key||digBlocked(s,a))
        return notify(s,'The fruit or workers changed. Check the yard.')
      const [,source,helper]=c.key.split(':')
      const b=s.ants.find(v=>v.id===Number(helper))
      startRoute(s,b,s.foods[Number(source)],harvest,notify,false)
      notify(s,'Worker '+b.number+' repeating '+s.foods[Number(source)].name+' · Worker '+a.number+' digging')
      return issue(s,{type:'dig',queue:true})
    }
    case 'joinScout': {
      const pair=pairedFind(s)
      if(!pair||pair.food.id!==c.id||c.partner!=null&&c.partner!==pair.partner.id)return notify(s,'No free pair at this find')
      const {scout,food,partner}=pair
      releaseShift(s,scout,'Called to the beetle')
      a.auto=false
      harvest(s,partner,food,'Meeting Worker '+scout.number+' at the beetle')
      harvest(s,scout,food,'Lifting with Worker '+partner.number)
      s.opening.lift={source:food.id,partner:partner.id,back:[],until:s.time+90}
      return notify(s,'Two workers heading to the beetle')
    }
    case 'nutrition':return notify(s,nutrition(s,c.plan))
    case 'shadow':return beginShadow(s,a,shadow)
    case 'role':
      return setRole(s,c.id,c.role)
    case 'trail': {
      if(!f?.amount||!f.seen)return notify(s,'This source is unavailable')
      // A later mark or explicit clear wins over a hand walk still on its way home.
      const forgetRevisit=()=>{
        for(const b of s.ants)if(b.revisit?.source===f.id)delete b.revisit
      }
      if(c.points===null){
        forgetRevisit()
        // Only undoing a first Brood lesson can restore the distinct
        // outbound walk. A normal Orders release still clears both.
        const shortcut=s.mode==='oak'&&s.firstTrip?.source===f.id&&s.firstTrip.repeat&&f.planned?.points?.length===0
        const resume=c.resumeWalk===true&&s.habitat==='home'&&(!s.rooms||shortcut)&&s.issued===1&&
          f.taught&&f.line?.length&&f.planned?.placed>=(f.fell||0)
        f.planned=null
        if(!resume)f.line=null
        return notify(s,resume?'Worker 01’s outward trail restored':'Workers can choose their path again')
      }
      const plan=planRoute(s,f,c.points)
      if(!plan.path.length)return notify(s,'The trail is blocked')
      forgetRevisit()
      f.planned={path:plan.path,points:plan.waypoints,placed:s.time}
      return notify(s,f.name+' route set · applies on the next trip')
    }
    case 'assign':
      if(c.id!==-1&&(!f?.seen||!f.amount)) return notify(s,'Find an active food source first')
      s.focus=c.id
      for(const b of s.ants) if(!b.rival&&freeForager(s,b)&&!b.load&&['idle','forage','scout','waiting'].includes(b.task)) reset(b)
      if(f?.heavy&&!s.ants.some(v=>!v.rival&&freeForager(s,v)&&strong(v))&&s.ants.filter(v=>!v.rival&&freeForager(s,v)).length<2){
        return notify(s,'Beetles take two · pair a worker or lead the harvest')
      }
      if(f&&s.issued===1&&!a.auto)return notify(s,'Focus set · waiting for a worker on Auto')
      return notify(s,f?'Free workers will collect '+f.name:'Workers will balance stores')
    case 'follow':
    case 'switch': {
      const b=s.ants.find(v=>!v.rival&&v.id===c.id)
      if(!b) return
      if(a!==b&&!a.inspecting&&!a.grip){
        a.afterDrop=null
        if(a.nextJob)delete a.nextJob
        handOff(a)
      }
      if(c.type==='switch'){releaseRoute(s,b,'Under direct control');delete b.resumeWork;b.auto=false}
      s.player=b.id
      return notify(s,'Following worker '+(b.number??b.id+1))
    }
    case 'auto':
      if(a.scentId!=null)delete a.scentId
      if(a.nextJob)delete a.nextJob
      a.afterDrop=null
      a.auto=true
      return notify(s,'Worker released to colony duties')
    case 'help': {
      const waiting=s.foods[a.source]
      if(pendingHelper(s,a)){
        delete s.liftCall
        return notify(s,'Call cancelled · the delivery continues')
      }
      if(a.task==='waiting'&&inboundLift(s,a))return notify(s,'A sister is already coming')
      const b=helpResponder(s,a)
      if(!b){
        const next=carrierForLift(s,a)
        return notify(s,next?callAfterDrop(s,a,next):'No free worker to answer')
      }
      if(waiting?.heavy&&waiting.amount&&['forage','waiting'].includes(a.task)) harvest(s,b,waiting)
      else surface(s,b,a,'assist','Answering your call')
      return notify(s,'A worker is on her way')
    }
    case 'drive':
      if(a.inside||!(c.dx||c.dy)) return
      a.auto=false
      if(a.afterDrop)a.afterDrop=null
      reset(a,'drive','Under direct control')
      a.drive={x:c.dx,y:c.dy}
      return
    case 'bend': {
      if(!canBend(s,a)||!Number.isFinite(c.x)||!Number.isFinite(c.y))return
      // Detour for this load only. Keep the chosen entrance, any standing
      // trail and work queued after unloading.
      const door=a.task==='home'&&a.target?a.target:gate(s,a)
      const out=route(s,a,c)
      if(!out.length)return
      const back=route(s,out.at(-1),door)
      if(!back.length)return
      if(!a.haul)a.auto=false
      surface(s,a,door,'home','Carrying '+a.load+' via your marker',out.concat(back))
      a.job='deposit'
      return
    }
    case 'move':
      if(!Number.isFinite(c.x)||!Number.isFinite(c.y)) return
      a.auto=false
      if(a.afterDrop)a.afterDrop=null
      surface(s,a,c,'move','Walking to your marker')
      if(Number.isSafeInteger(c.scentId)){
        const clue=s.foods[c.scentId]
        if(clue&&clue.x===c.x&&clue.y===c.y&&!a.load)a.scentId=c.scentId
      }
      return
    case 'food':
      if(a.load) return notify(s,'Take your load home first')
      if(!f?.seen||!f.amount) return notify(s,'No food available here')
      a.auto=false
      harvest(s,a,f)
      return
    case 'east':
      if(!a.inside||!s.shaft)return
      releaseRoute(s,a,'Orders changed')
      a.auto=false
      return walkNest(a,shaftPath,'exit','Leaving through the east shaft')
    case 'shaft': {
      const reason=startShaft(s)
      if(reason)return notify(s,reason)
      break
    }
    case 'exit':
      if(!a.inside) return
      a.auto=false
      a.outbound=null
      return walkNest(a,[entrance],'exit','Returning to daylight')
    case 'enter':
      if(dist(a,gate(s,a))>75) return notify(s,'Move closer to the nest entrance')
      break
    case 'retreat':
      a.auto=false
      if(a.inside) return
      if(a.afterDrop)a.afterDrop=null
      surface(s,a,s.home,'flee','Retreating from danger')
      return
    case 'cancel':
      if(s.track?.lookout?.id===a.id)delete s.track.lookout
      a.afterDrop=null
      a.auto=false
      reset(a)
      return
    case 'dig': {
      const why=digBlocked(s,a)
      if(why)return notify(s,why)
      break
    }
    case 'feed': {
      const why=feedBlocked(s)
      if(why)return notify(s,why)
      break
    }
    case 'drop':
      if(!a.load) return notify(s,'No load to deliver')
      break
    case 'visit': case 'home': break
    default:return
  }
  // Desktop controls offer the other nursery job after this one. Recheck
  // supplies and occupancy at completion. Nothing is reserved or prepaid.
  const current=a.task==='tunnel'?a.job:a.task
  if(c.queue&&a.inside&&!a.auto&&(current==='feed'&&c.type==='dig'||current==='dig'&&c.type==='feed')){
    a.nextJob=c.type
    return notify(s,current==='feed'?'Dig after feeding · Z stops both':'Feed after digging · Z stops both')
  }
  if(!a.haul)a.auto=false
  nest(s,a,['home','drop'].includes(c.type)?'enter':c.type,c.east===false?s.home:c.east&&s.shaft?s.shaft:gate(s,a))
}

// Run the surviving order once, on the worker who actually unloaded.
export function afterCredit(s,a){
  if(!a.afterDrop||a.id!==s.player||s.over||a.load)return
  const queued=a.afterDrop
  a.afterDrop=null
  command(s,queued,true)
}

function work(s,a,c,dt){
  const job=a.task
  a.progress+=dt/workTime(s,job,a.rival)
  if(a.progress<.999999) return
  const next=a.nextJob
  const call=s.liftCall
  const answer=call?.helper===a.id&&pendingHelper(s,s.ants.find(v=>v.id===call.caller))===a
  reset(a)
  if(job==='deposit'&&a.load){
    const units=a.load==='sugar'?sugarPerLoad:1
    c[a.load]+=units
    credit(a,'delivered')
    c.stats.delivered++
    if(a.haul&&a.haul.source===a.source)a.haul.loads++
    if(!a.rival&&s.firstClutch)pioneerReceipt(s,a)
    if(s.opening?.lift)pairedReceipt(s,a)
    if(s.hunt)huntReceipt(s,a)
    habitatRule(s)?.deposit?.(s,a)
    if(a.rival){redReceipt(s,a);proposeMove(s,a)}
    if(!a.rival){
      if(s.crop)cropReceipt(s,a)
      speciesRule(s)?.deposit?.(s,a)
      recordSearch(s,a)
      if(a.sharedPick)weighFruit(s,a,units)
      const packed=packDeposit(s,a,units)
      const f=s.foods[a.source]
      if(a.revisit){
        const r=a.revisit
        delete a.revisit
        if(f?.id===r.source&&(f.fell??0)===r.fell&&!f.planned)f.line=r.line
      }
      firstReceipt(s,a,f,units,packed)
      const solo=f?.heavy&&strong(a)&&a.pairedAt==null
      if(solo)credit(a,'solo')
      notify(s,packed?'Packed '+packed+' '+a.load+' for export':solo?'Worker '+a.number+' lifted '+f.name+' alone · +1 protein':'Stored '+units+' '+a.load,'delivery')
      if(f){
        f.taught=true
        f.fades=s.time+240
      }
    }
    const feedOnce=a.haul?.feedOnce&&a.haul.source===a.source
    if(a.haul?.feedOnce)delete a.haul.feedOnce
    a.load=null
    a.source=-1
    if(answer){
      delete s.liftCall
      return harvest(s,a,s.foods[call.source],'Answering your call at the beetle')
    }
    if(feedOnce){
      if(mealReady(s))return nest(s,a,'feed')
      if(!a.haul.meals)notify(s,'No meal needed or available · returning to the trail')
    }
    if(a.haul?.digOnce)return chamberStop(s,a)
    if(a.afterDrop&&a.id===s.player){
      // A marked load or an escort may pay the last unit later in this
      // same campaign tick. Only defer a rejection until credit settles.
      const job=a.afterDrop.type
      const short=job==='shaft'?s.sugar<shaftCost:job==='dig'?!s.sugar:job==='feed'&&!s.protein
      if(!short||!a.tripRecord)afterCredit(s,a)
    }
  }else if(job==='shaft'){
    if(finishShaft(s)){
      spentSugar(s,'shaft')
      credit(a,'dug')
      notify(s,'East entrance opened · watch both gates','dig')
    }else notify(s,'The shaft needs six sugar to open')
  }else if(job==='dig'&&c.sugar&&c.rooms<4){
    c.sugar--
    if(!a.rival)spentSugar(s,'chamber')
    credit(a,'dug')
    c.rooms++
    if(c.buildTo<=c.rooms)c.buildTo=0
    c.capacity+=3
    if(!a.rival) notify(s,'Chamber opened · room for three more','dig')
  }else if(job==='feed'&&(a.rival||s.searchNest?.step!=='escort')&&c.protein&&mealPortions(c)){
    const larva=c.brood.find(b=>b.stage==='larva')
    if(larva){
      speciesRule(c)?.consume?.(c)
      c.protein--
      credit(a,'fed')
      const note=meal(c,a,larva)
      if(c.firstClutch&&c.time<=clutchTime&&c.stats.fed)c.firstClutch.fed=true
      if(!a.rival) notify(s,note)
    }
  }else if(!a.rival) notify(s,'Supplies ran out')
  if(job==='dig'&&a.haul?.feedOnce){
    delete a.haul.feedOnce
    if(mealReady(s))return nest(s,a,'feed')
    notify(s,'No meal needed or available · returning to the trail')
  }
  if(job==='feed'&&a.haul){
    delete a.haul.nurseTrip
    if(a.haul.digOnce)return chamberStop(s,a)
  }
  if(next&&a.id===s.player&&!a.auto)command(s,{type:next},true)
}

// A sister may already be feeding this larva. Count real meals and
// workers already committed to the nursery at the moment of service.
function mealReady(s){
  const serving=s.ants.filter(b=>!b.rival&&feeding(b)).length
  return s.searchNest?.step!=='escort'&&Math.min(s.larvae,s.protein,mealPortions(s))>serving
}

// Nothing is prepaid. Another worker can still finish the chamber or
// use the last sugar before this worker finishes feeding.
function chamberStop(s,a){
  delete a.haul.digOnce
  const why=digBlocked(s,a)
  if(why||s.rooms||s.searchNest)return notify(s,(why||'Plans changed')+' · skipping the dig')
  nest(s,a,'dig')
}

// A held load cannot feed the nest. At an empty pantry, a generalist
// can coordinate with sisters in the tunnel or within inspection range.
// She doesn't know the cargo or intent of a carrier across the yard.
const localRelief=(a,b)=>b.inside||dist(a,b)<180
const bringingSugar=(a,b)=>localRelief(a,b)&&(b.load?
  b.load==='sugar'&&(b.task==='home'||b.task==='deposit'||b.task==='tunnel'&&b.job==='deposit'):
  b.task==='scout'&&b.reason===emptySearch)
function needsSugar(s,a){
  return !s.sugar&&s.hungry>0&&s.focus<0&&!a.rival&&a.role==='general'&&
    !a.load&&!a.errand&&!a.afterDrop&&!a.nextJob&&freeForager(s,a)&&atGate(s,a)&&
    !(s.opening?.active&&s.opening.id===a.id)&&
    !(s.pledge?.state==='packing'&&s.pledge.emigrant===a.id)
}
function trySweet(s,a,choice){
  if(a.inside||choice?.kind==='sugar'||choice?.heavy||!needsSugar(s,a))return
  const local=hungryScent(s,a)
  if(!local||s.ants.some(b=>b!==a&&!b.rival&&!b.visiting&&(
    bringingSugar(a,b)||localRelief(a,b)&&onFoodRoute(b)&&s.foods[b.source]?.kind==='sugar')))return
  a.source=-1
  a.markedTrip=false
  surface(s,a,local.point,'scout',emptySearch)
  return true
}

function travelTunnel(s,a,dt){
  const p=a.path[0]
  if(p){
    const d=dist({x:a.ux,y:a.uy},p)
    const t=d===0?1:Math.min(1,dt*95/d)
    a.angle=Math.atan2(p.y-a.uy,p.x-a.ux)
    a.moving=true
    a.ux+=(p.x-a.ux)*t
    a.uy+=(p.y-a.uy)*t
    if(t===1){
      a.path.shift()
      const idx=a.walked.findIndex(v=>dist(v,p)<.01)
      if(idx<0) a.walked.push(p)
      else a.walked.length=idx+1
    }
    return
  }
  a.walked=a.destination.slice()
  if(a.job==='exit'){
    a.inside=false
    Object.assign(a,point(a.rival?s.rival:a.walked.length>1&&s.shaft?s.shaft:s.home))
    a.crumbs=[point(a)]
    const clue=a.scentId
    reset(a)
    const out=a.outbound
    a.outbound=null
    if(out){
      // A returning sister may have reached the entrance while this
      // forager was still walking the tunnel. Reconsider here, never by
      // calling back a sister already outside. Personal routes stay hers.
      if(out.job==='forage'&&a.auto&&!a.rival&&!a.haul&&s.focus<0&&
        !(s.opening?.active&&s.opening.id===a.id)&&deliveredReport(s,s.foods[a.source])?.amount===0){
        a.source=-1
        a.reason='Trail reported empty · choosing again'
        return
      }
      if(out.job==='forage'&&trySweet(s,a,s.foods[a.source]))return
      surface(s,a,out.to,out.job,out.reason,out.via)
      if(clue!=null&&out.job==='move')a.scentId=clue
      if(out.relieveAt!=null)a.relieveAt=out.relieveAt
    }
  }else{
    const labels={shaft:'Opening east entrance',deposit:'Storing '+a.load,feed:'Feeding a larva',dig:'Excavating space for three more'}
    reset(a,labels[a.job]?a.job:'idle',labels[a.job]||'Resting in the nest')
  }
}

// Count committed labor as well as stores. Without this, a one-load deficit
// can send every worker outward while a hungry larva waits at the entrance.
function auto(s,a,c){
  if(a.load) return nest(s,a)
  if(s.scrap&&takeScrap(s,a,nest,surface))return
  if(!a.rival&&s.searchNest?.step==='escort'&&a.role==='nurse'){
    if(a.inside)return surface(s,a,s.searchNest.goal,'move','Accompanying the brood')
    a.wait=.5
    a.reason='Waiting for the nursery to settle'
    return
  }
  if(a.haul&&haulStep(s,a,harvest,notify))return
  if(s.satellite&&shuttle(s,a,surface))return
  if(a.role==='scout') return scout(s,a)
  if(a.role==='guard') return escort(s,a)
  const team=s.ants.filter(b=>b.rival===a.rival)
  const carriers={sugar:0,protein:0}
  const hungry=needsSugar(s,a)
  const routes=new Map()
  let nurses=0, waitingNurses=0, available=0
  // A tender or a sister on a short fruit shift cannot answer a lift.
  // A new colony Focus explicitly replaces the shift.
  const committed=s.opening?.active&&s.focus<0?s.opening.id:null
  for(const b of team){
    if(freeForager(s,b)&&b.id!==committed) available++
    if(b.load){
      if(!hungry||b.load!=='sugar'||bringingSugar(a,b))carriers[b.load]++
      // The player has reached the pantry and will feed after unloading.
      // Check the live order each time so cancelling frees the meal.
      if(b.id===s.player&&!b.auto&&b.task==='deposit'&&b.afterDrop?.type==='feed')nurses++
    }else if(onFoodRoute(b)){
      const source=s.foods[b.source]
      if(!source||hungry&&source.kind==='sugar'&&!localRelief(a,b)) continue
      carriers[source.kind]++
      routes.set(source.id,(routes.get(source.id)||0)+1)
    }else if(feeding(b)) nurses++
    else if(b.role==='nurse'&&b.auto&&!b.haul) waitingNurses++
  }
  const meals=!a.rival&&s.searchNest?.step==='escort'?0:Math.min(c.larvae,c.protein,mealPortions(c))-nurses
  if(a.role==='nurse'){
    if(meals>0) return nest(s,a,'feed')
    if(!a.inside) return nest(s,a,'attend')
    if(dist({x:a.ux,y:a.uy},nursePath.at(-1))>1) return nest(s,a,'attend')
    a.wait=.5
    a.reason=c.larvae&&!mealPortions(c)?'Waiting for a fungal crop':c.larvae&&!c.protein?'Tending brood · waiting for protein':'In the nursery · watching for hungry larvae'
    return
  }
  if(a.role!=='carrier'&&meals>waitingNurses) return nest(s,a,'feed')
  if(!a.rival&&speciesRule(s)?.relief?.(s,a,nest))return
  const base=a.rival?c:s.home
  // A reserve target is a floor for autonomous demand. Higher targets commit
  // more workers to foraging and deplete the nearest sweet sources earlier.
  const goal=a.rival?redGoal(s):reserveTarget(c,team.length)
  const sugarNeed=(feedCrop(c)?Math.max(goal-c.sugar,1):goal-c.sugar)-2*carriers.sugar
  if(!a.rival&&c.buildTo>c.rooms&&team.length>=2&&c.sugar>=5&&
    team.length+c.brood.length>=c.capacity-1&&a.role==='general'&&
    !team.some(b=>b.task==='dig'||(['home','tunnel'].includes(b.task)&&b.job==='dig'))){
    return nest(s,a,'dig')
  }
  const proteinNeed=6-c.protein-carriers.protein
  const paused=!a.rival&&s.crop&&cropPause(s,a)
  const priority=a.rival?undefined:habitatRule(s)?.foodPriority
  const signals=a.rival?rivalSense(s,a):recruitSense(s,a)
  let best,packing=false,score=-Infinity,pairBusy=false
  for(const f of s.foods){
    const clue=signals?.get(f.id),amount=clue?.amount??(a.rival?0:f.amount)
    if(!amount||(a.rival?!clue:!f.seen))continue
    const choice=priority?.(s,f,routes,carriers,clue,a)
    if(choice==='avoid')continue
    const focus=(!paused&&c.focus===f.id)||choice==='focus'||(!a.rival&&c.focus<0&&s.opening?.active&&s.opening.id===a.id&&s.opening.fruit===f.id)
    if(!a.rival&&f.alarm>s.time&&!focus)continue
    const crew=routes.get(f.id)||0
    const partner=f.heavy&&crew%2===1
    if(f.heavy&&!partner&&((available<2&&!strong(a))||crew>=amount)) continue
    // A player-directed hunt can send several pairs. A sister already on
    // the trail or carrying the first beetle cannot join a second pair.
    // The worker answering a waiting partner can still leave immediately.
    if(!a.rival&&s.focus===f.id&&f.heavy&&!partner&&!strong(a)&&
      !team.some(b=>b!==a&&freeForager(s,b)&&!b.load&&b.task==='idle')){
      pairBusy=true
      continue
    }
    if(f.heavy&&!partner&&c.sugar<=1&&!carriers.sugar) continue
    const p=c.pledge
    // Another worker on this route cannot pack a named sister's pledge.
    const exporting=p?.state==='packing'&&p.source===f.id&&c.sugar>=4&&
      (p.emigrant!=null?p.emigrant===a.id&&p.packed<p.needed:
      p.packed+(crew+team.filter(v=>v.load&&v.source===f.id).length)*(f.kind==='sugar'?sugarPerLoad:1)<p.needed)
    if(!focus){
      if(!a.rival&&!exporting&&s.hunt&&restPrey(s,f,crew,a,clue))continue
      if(!partner&&crew>=amount) continue
      if(!partner&&!exporting&&(f.kind==='sugar'?sugarNeed:proteinNeed)<=0) continue
    }
    const need=exporting?7:f.kind==='sugar'?sugarNeed+(c.sugar<3?8:0):proteinNeed*2
    const heatCost=exposed(f.x,f.y)?s.heat*6:0
    const value=-heatCost+(focus?200:0)+need-dist(f,base)/180+(clue?.score??(!a.rival&&f.taught?5:0))
      +(partner?22:0)-crew*2
    if(value>score){score=value;best=f;packing=exporting}
  }
  if(!packing&&trySweet(s,a,best))return
  if(speciesRule(s)?.waitForReturns?.(s,a,best,carriers.sugar+carriers.protein))return
  if(a.rival&&best){
    const helper=rivalPartner(s,a,best,signals.get(best.id))
    if(helper)harvest(s,helper,best,'Racing a lone forager in a pair')
  }
  if(best) return harvest(s,a,best,packing?'Packing exports from '+best.name:signals?.get(best.id)?.why)

  if(!a.rival&&sugarNeed<=0&&proteinNeed<=0&&s.rooms===0){
    const trial=spareTrip(s,a,team,routes,signals)
    if(trial==='scout')return scout(s,a)
    if(trial)return harvest(s,a,trial,'Testing a new sugar trail to '+trial.name)
  }
  // Use spare labor only after normal harvesting, brood care and Focus.
  // A scout takes one leg. A relief escort checks back in after 15s or
  // as soon as the load is safe. Neither changes the worker's role.
  if(!a.rival&&sugarNeed<=0&&team.length>=6&&s.focus<0&&a.role==='general'){
    const inField=team.filter(b=>b.task==='scout'||b.outbound?.job==='scout').length
    // Spare workers only know the same opportunities they could use
    // to start a trip. A distant harvest cannot send one scouting.
    const fruit=s.foods.reduce((n,f)=>n+(f.kind==='sugar'&&f.seen?
      (signals?signals.get(f.id)?.amount??0:f.amount):0),0)
    if(inField<Math.ceil(team.length*.35)&&fruit<=team.length*8)return scout(s,a)
    const exposed=team.find(b=>!b.inside&&b.load&&!team.some(c=>c.task==='escort'&&c.escortId===b.id))
    if(exposed&&s.rival.seen&&team.filter(b=>b.task==='escort'||b.outbound?.job==='escort').length<2){
      a.escortId=exposed.id
      escort(s,a)
      if(a.task==='escort')a.relieveAt=s.time+15
      else if(a.outbound?.job==='escort')a.outbound.relieveAt=s.time+15
      return
    }
  }
  if(sugarNeed<=0&&(proteinNeed<=0||!a.rival&&scouting(s,team))){
    if(!a.inside) return nest(s,a)
    if(pairBusy){
      a.reason='Waiting for a free beetle partner'
      a.wait=1
      return
    }
    a.reason=paused?'Full crops · met #'+a.tasted.peer+' at the pantry':s.hunt&&proteinNeed>0?'A scout is searching for prey':c.sugar>=goal&&c.protein>=6?'Reserves full · waiting for demand':'Supplies inbound · waiting for carriers'
    a.wait=2+(a.id%7)/3
    return
  }
  const probe=!a.rival&&(s.hunt&&sugarNeed<=0&&huntTarget(s,a)||searchTarget(s,a,sugarNeed>0?'sugar':'protein'))
  if(probe)return surface(s,a,probe.point,'scout',probe.why)
  const heading=(s.seed+137*a.id+67*Math.floor(s.time/10))*Math.PI/180
  const r=400+(s.tick+73*a.id)%1150
  surface(s,a,{x:base.x+Math.cos(heading)*r,y:base.y+Math.sin(heading)*r},'scout','Searching for fresh supplies')
}

function pick(s,a,f,partner){
  if(partner)a.pairedAt=s.tick
  else delete a.pairedAt
  const rule=habitatRule(s)
  rule?.beforePickup?.(s,a,f)
  a.load=f.kind
  a.source=f.id
  // Arm a single real return. N can still skip this particular stop.
  // On deposit, check the brood again after other nurses have acted.
  if(a.haul?.meals&&a.haul.source===f.id&&f.kind==='protein')a.haul.feedOnce=true
  f.amount--
  const label=rule?.pickup?.(s,a,f)
  if(!f.amount&&s.focus===f.id) s.focus=-1
  if(!a.rival){
    pickedFruit(s,a,f)
    if(s.searchPolicy==='adapt'||a.searchSample)observeHarvest(s,a,f)
    notify(s,'Collected '+(label??f.kind)+' · returning home','pickup')
    if(!a.markedTrip&&a.crumbs.length>1&&(!a.auto||!f.line)){
      const first=a.crumbs[0]
      const approach=dist(s.home,first)>20?route(s,s.home,first):[]
      const line=approach.concat(a.crumbs.map(point),route(s,a,f))
      // Worker 02 can leave before a second walk to the same patch pays.
      // Keep the last delivered line available to her through the tunnel.
      if(!a.auto&&a.number===1&&s.habitat==='home'&&s.issued===1&&
         f.taught&&!f.heavy&&!f.planned&&s.brood.some(b=>b.stage==='pupa'))
        a.revisit={source:f.id,fell:f.fell??0,line}
      else f.line=line
    }
  }
  if(s.satellite&&shuttlePickup(s,a,f,surface))return
  if(!a.rival&&f.planned&&f.planned.placed>=(f.fell||0)){
    const path=f.planned.path.slice().reverse()
    // A helper may have joined near the food rather than exactly on it.
    surface(s,a,s.home,'home','Carrying '+a.load+' along your route',route(s,a,f).concat(path.slice(1)))
    a.job='deposit'
    return
  }
  const learned=!a.rival&&a.auto&&f.taught&&gate(s,a)!==s.shaft&&returnCarrier(s,a,f)
  if(learned){
    surface(s,a,s.home,'home',learned.reason,learned.path)
    a.job='deposit'
    return
  }
  nest(s,a)
}

function arrive(s,a){
  // A nearby scent can be reached before the next perception tick.
  if(a.task==='move'&&a.scentId!=null&&dist(a,s.foods[a.scentId])<180)return
  // Backtrack is a surface walk. Reaching the entrance empty-handed
  // ends the failed search just as entering and leaving the nest would.
  // Turning away before she gets there still counts as a real detour.
  if(a.task==='move'&&!a.load&&!a.rival&&dist(a,s.home)<1)a.crumbs=[point(a)]
  if(a.task==='trace')return // Pick the next local scent at the perception step.
  if(a.task==='escort'){
    a.refresh=0
    return
  }
  if(a.task==='flee'){
    a.crumbs=[point(a)]
    reset(a,'idle','Back at the entrance · recovering')
    return
  }
  if(a.task==='home'&&s.satellite&&cacheDrop(s,a,reset))return
  if(a.task==='home'){
    if(!a.load&&a.afterDrop)a.afterDrop=null // Lost to high tide.
    return nest(s,a,a.job)
  }
  if(a.task==='assist'){
    reset(a,'guard','Standing by for help')
    a.wait=20
    return
  }
  if(a.task==='forage'||a.task==='waiting'){
    const f=s.foods[a.source]
    if(f?.amount){
      if(f.clutch&&spareBreeder(s,a,f)){
        nest(s,a)
        a.reason='Leaving the last '+f.name+' to breed'
        return
      }
      if(f.heavy&&(!strong(a)||s.ants.some(b=>b!==a&&b.rival===a.rival&&b.task==='waiting'&&b.source===f.id))){
        const b=s.ants.find(b=>b!==a&&b.rival===a.rival&&!b.inside&&!b.load&&dist(b,f)<75&&
          ((onFoodRoute(b)&&b.source===f.id)||b.task==='guard'||b.task==='assist'))
        if(!b){
          if(a.task!=='waiting'){
            const alone=!a.rival&&!s.ants.some(b=>b!==a&&!b.rival)
            const incoming=!a.rival&&inboundLift(s,a)
            const busy=!alone&&!incoming&&liftBlock(s,a)
            reset(a,'waiting',alone?'Too heavy alone · backtrack for another scent':
              incoming?'Waiting for Worker '+incoming.number:busy?'Heavy prey · needs a partner':'Heavy prey · call a second worker')
            a.wait=60
            if(!a.rival)notify(s,busy||a.reason)
          }
          // A missing partner may have been reassigned or ambushed.
          // Don't hold a solo carrier forever at an impossible pickup.
          if(s.liftCall?.caller===a.id&&pendingHelper(s,a))return
          if(a.auto&&a.wait<55&&!s.ants.some(v=>v!==a&&v.rival===a.rival&&onFoodRoute(v)&&v.source===f.id)){
            f[a.rival?'redAlarm':'alarm']=s.time+30
            if(!a.rival&&s.focus===f.id){
              s.focus=-1
              notify(s,'Partner lost · switching to available food')
            }
            reset(a)
            return
          }
          // Honor the same approaching worker shown by the pickup hint.
          // Leave promptly if she gets diverted after the normal timeout.
          if(a.wait>0||!a.rival&&inboundLift(s,a)) return
          reset(a)
          return
        }
        const lift=s.opening?.lift
        if(lift&&lift.source===f.id&&lift.picked==null&&s.time<=lift.until&&
          ((a.id===lift.partner&&b.id===s.opening.id)||(b.id===lift.partner&&a.id===s.opening.id)))
          lift.picked=s.tick
        if(f.amount>=2)pick(s,b,f,a)
        return pick(s,a,f,b)
      }
      return pick(s,a,f)
    }
    if(relayPicker(s,a))s.satellite.closing='The fruit ran out'
    if(!a.rival) notify(s,'This patch is empty')
    if(f&&!a.rival&&a.auto&&s.recruit&&s.recruit.mode!=='classic'&&
      s.pledge?.state==='packing'&&s.pledge.emigrant==null&&s.pledge.source===f.id){
      nest(s,a)
      a.reason='Returning with news · '+f.name+' is empty'
      return
    }
  }
  reset(a)
}

function travel(s,a,dt){
  // A sister can empty the patch or raise the alarm after departure.
  // Leave an inbound load alone and turn back only on the outward leg.
  if(a.haul&&a.task==='forage'){
    const stop=repeatBlock(s,a,s.foods[a.haul.source])
    if(stop){
      releaseRoute(s,a,stop)
      a.source=-1
      notify(s,'Worker '+a.number+' · '+stop+' · repeat ended')
      return surface(s,a,gate(s,a),'move','Repeat ended · '+stop)
    }
  }
  if(a.task==='escort'){
    if(!a.auto) return reset(a)
    if(a.relieveAt!=null&&(s.time>=a.relieveAt||!s.ants.some(b=>b.id===a.escortId&&!b.inside&&b.load))){
      delete a.relieveAt
      return reset(a)
    }
    if(s.time>=a.refresh) escort(s,a)
    if(a.task!=='escort'||!a.path.length||dist(a,a.target)<25) return
  }
  const driving=a.task==='drive'
  if(driving&&!a.drive) return reset(a)
  const x=a.x,y=a.y
  const p=driving?{x:x+a.drive.x*100,y:y+a.drive.y*100}:a.path[0]
  if(!p) return arrive(s,a)
  const speed=(s.ecology?.hauling&&s.ecology.pull===a.id&&a.task==='move'?18:driving?100*(a.load?carryPace(a):1):a.task==='flee'?145:a.task==='escort'?110:a.load?53*carryPace(a):a.auto?70:94)*(a.traffic?.pace??1)*(a.rival?rivalPace(s,a):1)
  const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)
  const surfaceSpeed=groundPace(s,a)??(exposed(x,y)?1-.65*s.heat:1)
  const t=d===0?1:Math.min(1,dt*speed*surfaceSpeed*meshPace(s,a)/d)
  a.angle=Math.atan2(dy,dx)
  a.moving=true
  if(driving)Object.assign(a,passable(s,{x:x+dx*t,y:y+dy*t}))
  else {a.x=x+dx*t; a.y=y+dy*t}
  if(!a.rival&&!a.load)recordFootstep(s,a,x,y,t===1)
  if(driving) a.drive=null
  else if(t===1){
    a.path.shift()
    if(!a.path.length) arrive(s,a)
  }
}

function grow(s,c,dt,workers,last,size=0){
  const rival=c!==s
  c.energy+=dt*(workers+frameLoad(size))
  const reserve=!rival&&upkeepRule(s)
  if(c.energy>=workerSeconds&&(c.sugar||reserve)){
    if(reserve)reserve.upkeep(s)
    else {
      c.sugar--
      if(!rival)spentSugar(s,'upkeep')
    }
    c.energy-=workerSeconds
  }
  c.energy=Math.min(workerSeconds,c.energy)
  c.hungry=reserve||c.sugar?0:c.hungry+dt
  if(c.hungry===dt&&!rival) notify(s,'Out of sugar · workers weaken after two minutes','alarm')
  if(c.hungry>=starvationTime&&workers){
    lose(s,last,c,'sugar exhausted')
    c.hungry=60
  }
  if(rival?c.exodus:s.searchNest?.step==='escort')return // The queen and any carried brood are between nests.
  c.lay+=dt
  if(c.lay>=100&&c.brood.length+workers+(c.incoming||0)+(c.outgoing||0)+(c.refuge?.places||0)+(c.welcome||c.harvestSeat?1:0)<c.capacity&&c.sugar){
    c.lay=0
    c.brood.push({stage:'egg',progress:0})
    if(c.founding)c.founding.eggs++
    if(c.firstClutch&&!c.firstClutch.batch){
      const free=c.capacity-c.brood.length-workers-(c.incoming||0)-(c.outgoing||0)-(c.refuge?.places||0)-(c.welcome||c.harvestSeat?1:0)
      const count=layClutch(c,free)
      notify(s,'Second batch · '+count+(count===1?' egg':' eggs'))
    }
  }
  for(const b of c.brood){
    if(b.stage==='larva') continue
    b.progress+=dt/(b.stage==='egg'?55:b.stage==='growing'?45:240)
    if(b.progress<.999999) continue
    if(b.stage==='growing'){
      b.stage='pupa'
      b.progress=0
    }else if(b.stage==='egg'){
      b.stage='larva'
      b.progress=0
    }else{
      b.stage='born'
      const born=worker(s,rival,b)
      if(c.founding){
        born.career.brood=b.atLanding?'founding':'local'
        if(b.atLanding)c.founding.emerged++
        else c.founding.local++
      }
      if(!rival){rememberMeal(born,b);recordCohort(s,b,born)}
      succeedWorker(s,born)
      if(!rival){
        firstDeparture(s,born,harvest,notify)
        notify(s,'Worker '+born.number+' emerges','birth')
        Object.assign(s.events.at(-1),{id:born.id,number:born.number})
      }
    }
  }
  c.larvae=c.pupae=0
  let born=false
  for(const b of c.brood){
    if(b.stage==='larva')c.larvae++
    else if(b.stage==='pupa')c.pupae++
    else if(b.stage==='born')born=true
  }
  if(born)c.brood=c.brood.filter(b=>b.stage!=='born')
}

function perceive(s){
  let anyRival=false
  for(const a of s.ants) if(a.rival) a.visible=false
  for(const a of s.ants){
    if(a.inside) continue
    if(!a.rival){
      s.surveyed??={}
      const cell=Math.floor(a.x/320)+Math.floor(a.y/315)*10
      s.surveyed[cell]=s.time
      if(s.searchPolicy==='adapt')(a.sweep??={})[cell]=s.time
      if(!s.rival.seen&&dist(a,s.rival)<210){
        s.rival.seen=true
        notify(s,s.rival.moved?'Red settled a new entrance by the fruit':'A rival nest under the slab','alarm')
      }
      for(const b of s.ants) if(b.rival&&!b.inside&&!b.visible&&
          Math.abs(a.x-b.x)<380&&Math.abs(a.y-b.y)<380&&dist(a,b)<380){
        anyRival=true
        b.visible=true
        if(!s.contact){
          s.contact=true
          s.sighting={worker:a.id,x:b.x,y:b.y,time:s.time}
          notify(s,'Rival scent · watch from a distance','alarm')
        }
      }
    }
    for(const f of s.foods){
      if(a.rival?f.known:f.seen)continue
      if(Math.abs(a.x-f.x)>=180||Math.abs(a.y-f.y)>=180||dist(a,f)>=180)continue
      if(a.rival) f.known=true
      else{
        if(a.task==='scout'&&a.auto) reset(a)
        // A vacant site is still a landmark. End this search leg as usual,
        // but don't award a food discovery or suggest a lift.
        f.seen=true
        if(!f.amount){
          notify(s,f.name+' site empty · no '+f.kind+' left')
          continue
        }
        credit(a,'finds')
        if(s.opening?.active)shareFind(s,a,f)
        notify(s,f.name+' found · '+f.kind+(f.heavy?strong(a)?' · Worker '+a.number+' can lift alone':s.ants.some(b=>!b.rival&&strong(b))?' · pair or one large sister':' for two':''))
      }
    }
    if(!a.rival&&a.moving&&a.load&&s.tick%12===0){
      s.trails.push({...point(a),strength:1})
    }
  }
  return anyRival
}


// Outnumbered workers break contact and drop their loads. A retreat can
// be canceled, but repeated exposure before resting can be fatal.
function lose(s,a,c,cause){
  if(a.haul)releaseRoute(s,a,'Worker lost · '+cause)
  if(!a.visiting)c.stats.lost++
  s.ants.splice(s.ants.indexOf(a),1)
  if(a.rival) return
  const survivor=s.ants.find(v=>!v.rival)
  if(!survivor){
    s.over=true
    return notify(s,'Colony lost · '+cause,'alarm')
  }
  if(a.id===s.player){
    // Move the camera only. The next carrier, defender or nurse keeps
    // working until the player deliberately takes over.
    s.player=survivor.id
    return notify(s,'Worker lost · '+cause+' · '+survivorStatus(survivor),'alarm')
  }
  notify(s,'Worker lost · '+cause,'alarm')
}

function repel(s,a,tie=false){
  if(a.cooldown>s.time) return
  a.cooldown=s.time+6
  releaseRoute(s,a,'Driven off the trail')
  credit(a,'escapes')
  a.health-=.35
  const f=s.foods[a.source]
  if(f) f[a.rival?'redAlarm':'alarm']=s.time+60
  if(a.health<=0) return lose(s,a,a.rival?s.rival:s,'overwhelmed by rivals')
  if(!a.rival){
    const shelter=s.incursion&&a.id===s.player&&a.health<=.35?' · H to shelter underground':''
    notify(s,(tie?'Tie · both sides scattered':'Outnumbered · retreating')+(a.load?' · '+a.load+' dropped':'')+shelter+(speciesRule(s)?.alert?.(s,a)??''),'alarm')
    if(a.id===s.player)s.events.at(-1).clash=true
  }
  if(a.rival)rivalRepelled(s,a)
  habitatRule(s)?.discard?.(s,a)
  if(a.searchSample)a.searchSample=null
  if(a.afterDrop)a.afterDrop=null
  a.load=null
  surface(s,a,a.rival?s.rival:s.home,'flee','Escaping rivals · rest near home to recover')
}

function encounters(s){
  const outside=s.ants.filter(a=>!a.inside&&(!a.rival||a.visible))
  for(const a of outside){
    if(a.rival||a.cooldown>s.time) continue
    const b=outside.find(v=>v.rival&&v.cooldown<=s.time&&Math.abs(a.x-v.x)<45&&Math.abs(a.y-v.y)<45&&dist(a,v)<45)
    if(!b) continue
    const group=outside.filter(v=>v.cooldown<=s.time&&dist(a,v)<110)
    const defenders=p=>dist(a,p)<180?2:0
    const ours=group.filter(v=>!v.rival).length+defenders(s.home)
    const theirs=group.filter(v=>v.rival).length+defenders(s.rival)
    if(theirs>=ours){
      recordClash(s,a,b,ours,theirs,defenders(s.home),defenders(s.rival))
      repel(s,a,theirs===ours)
    }
    if(ours>=theirs) repel(s,b)
  }
}

export function step(s,dt=1/30){
  if(s.over) return
  if(!s.rival.intel)initRival(s)
  // Search by scent until an ant actually sees the patch. Resolve before
  // this tick's motion, just as for a direct pickup on the next frame.
  for(const a of s.ants)if(a.scentId!=null){
    const f=s.foods[a.scentId],repeat=a.haul?.source===a.scentId
    if(!f||a.load||a.task!=='move'&&a.outbound?.job!=='move'){
      delete a.scentId
      if(repeat)releaseRoute(s,a,'Orders changed')
    }else if(f.seen){
      delete a.scentId
      if(repeat){
        if(!haulStep(s,a,harvest,notify,true)){
          a.outbound=null
          reset(a,'idle','Repeat ended · '+s.lastHaul.reason)
          a.wait=.5
        }
      }else if(f.amount)harvest(s,a,f)
      else notify(s,'No food available here')
    }
  }
  s.tick++
  s.time+=dt
  const temp=heat(s.time)
  if(s.heat<.4&&temp>=.4) notify(s,'Pavement heating up · the shaded crack stays cool')
  if(s.heat>=.4&&temp<.4) notify(s,'Pavement cooling · direct crossings are quick again')
  s.heat=temp
  if(s.fragment&&s.time>=s.fragment.until)delete s.fragment
  if(s.drag)dragStep(s,dt,nest,notify)
  if(s.scrap)scrapStep(s)
  if(s.searchNest)searchStep(s,surface,notify)
  if(s.satellite)advanceSatellite(s,nest,notify)
  prepareTraffic(s,dt)
  // Between traffic and growth no worker is born, lost or transferred.
  // Budget both nests in worker order, including the last starvation candidate.
  let ours=0,reds=0,size=0,last,lastRed
  for(let i=0;i<s.ants.length;i++){
    const a=s.ants[i]
    const c=a.rival?s.rival:s
    if(!a.visiting){
      if(a.rival){
        reds++
        lastRed=a
      }else{
        ours++
        last=a
        size+=a.career?.frame?.size||0
      }
    }
    if(a.health!==1&&(a.inside||dist(a,gate(s,a))<70)) a.health=Math.min(1,a.health+dt/25)
    a.moving=false
    a.wait-=dt
    const task=a.task
    if(task==='idle'){
      if(a.auto&&a.wait<=0) auto(s,a,c)
    }else if(task==='drag')a.moving=s.drag?.step==='pull'
    else if(task==='tunnel') travelTunnel(s,a,dt)
    else if(task==='shadow')trackShadow(s,a,dt)
    else if(task==='feed'||task==='dig'||task==='shaft'||task==='deposit') work(s,a,c,dt)
    else if(task==='guard'){
      if(a.wait<=0) reset(a)
    }else travel(s,a,dt)
    if(a.resumeWork)finishHandOff(a)
  }
  speciesRule(s)?.conserve?.(s,dt)
  grow(s,s,dt,ours,last,size)
  grow(s,s.rival,dt,reds,lastRed)
  if(s.tick%6===0){
    const anyRival=perceive(s)
    rivalObserve(s,surface,notify)
    migrationSense(s,surface,notify)
    const rule=habitatRule(s)
    rule?.beforeSample?.(s)
    sampleTrails(s,surface)
    rule?.afterSample?.(s,surface,notify)
    if(anyRival)encounters(s)
    advanceContact(s,command)
  }
  if(s.tick%30===0){
    ageWorkers(s,lose,notify)
    afterAging(s)
    for(const f of s.foods) if(f.fades<s.time){
      f.taught=false
      f.line=null
    }
    for(const p of s.trails) p.strength-=1/60
    s.trails=s.trails.filter(p=>p.strength>0)
  }
  stepMechanics(s,dt,notify,command)
  if(s.satellite?.guard!=null)checkCacheGuard(s)
  if(s.opening?.active)advanceOpening(s)
  if(s.liftCall)checkCall(s)
}
