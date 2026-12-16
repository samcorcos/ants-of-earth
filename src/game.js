import {spareGoal,shortenGoal,reviewFruit} from './next-fruit.js'
import {visibleExit} from './lookout.js'
import {flightClock} from './flight-window.js'
import {digTime,pantryPath} from './tunnels.js'
import {mountNarration} from './narration.js'
import {raiding,raidFor,gateStatus} from './raids.js'
import {sugarLabel,sugarHTML} from './sugar.js'
import {waitForHelp} from './staffing.js'
import {drawPiece,teamReady} from './drag.js'
import {study,studyHTML,studyControl} from './playtest.js'
import {leadFlight} from './campaign.js'
import {leaveJourney,clutchHint} from './founding.js'
import {journeyView} from './founder-view.js'
import {firstWorkerGoal,lockedHint,unlocks,initLessons,lessons,lessonFor,habitatGoal,goalText,atlasView} from './unlocks.js'
import {activeMarker,markerGoal,drawMarkers,markerOrder} from './markers.js'
import {choosePath} from './paths.js'
import {mealPortions,feedCrop} from './mechanics/index.js'
import {activeViews,mechanicScreen,mechanicKey,mechanicHint,terrainView,habitatView,atlasLink} from './mechanics/view.js'
import {clashHint,clashTitle} from './clash.js'
import {retrace,rememberBend,firstReturn,taughtReturn,forgetBend,drawComparison} from './old-trail.js'
import {turns,supported,turnsHTML,unpack,turningResult} from './turns.js'
import {harvestOrder} from './harvest.js'
import {departure} from './frontier-flight.js'
import {relayNotice} from './kin-relay.js'
import {releaseRisk} from './kin-journey.js'
import {careOnReturn} from './kin-trade.js'
import {flightTerms} from './kin-flight.js'
import {lastShiftGoal} from './last-shift.js'
import {releaseAdvice} from './caretaker.js'
import {veterans} from './founding-plan.js'
import {crossingHTML,introduction} from './estrangement.js'
import {searchOrder as resettleOrder,drawShelter,drawEscort} from './resettle.js'
import {satelliteOrder,drawSatellite,relayHint} from './satellite.js'
import {queenOrder} from './queens.js'
import {huntHTML,huntOrder} from './prey.js'
import {searchHTML,searchOrder} from './search.js'
import {addRelief} from './shortage.js'
import {drawPantry,pantryHTML,pantryOrder} from './pantry.js'
import {drawLocalWatch,sightingGoal} from './red-watch.js'
import {attachTouch} from './touch.js'
import {inboundSugar} from './cargo.js'
import {drawOpening,openingOrder,openingHTML,liftHint,scoutGoal} from './opening.js'
import {drawReclaim,reclaimHTML,blockade} from './recolonize.js'
import {drawRivals,rivalNote} from './rival.js'
import {redCache,cacheHint,drawCache} from './red-flight.js'
import {pledgeOrder} from './pledge.js'
import {seasonOrder} from './seasons-long.js'
import {birthPriority,quietFruit,coveredNotice,drawDistress,panelDistress,distressQueue,distressHTML,respond} from './distress.js'
import {welcomeHTML,inviteSisters,drawWelcome,invitationLesson} from './welcome.js'
import {lastLoadGoal} from './first-reserve.js'
import {scentOrder} from './scent-order.js'
import {foodInView,foodMenu} from './yard-food.js'
import {nurserySeek} from './nursery-seek.js'
import {mealScent} from './meal-scent.js'
import {observe as observeSweet,passGoal,passOrder,forgetSweet} from './moth-pass.js'
import {choice,drawFork,forkMenu} from './first-fork.js'
import {atFood,pickupGoal,clearWorkerLabel} from './approach.js'
import {fruitJob} from './fruit-job.js'
import {returningDig,chamberGoal,earlyMealGoal,nurseryReadout} from './early-nursery.js'
import {cohortHTML,cohortOrder} from './cohorts.js'
import {recruitHTML,recruitOrder,drawRecruit} from './recruit.js'
import {firstDigRun,queuedPatch,patchLabel,setMealStops} from './haul.js'
import {lessonGoal,lessonPanel,compareLesson,changeLesson} from './first-shortcut.js'
import {mealLesson,teachMeals} from './meal-lesson.js'
import {nurseryRuns,swapRuns} from './nursery-runs.js'
import {chooseTrip,canTeachTrip,handoffGoal,firstTripGoal,firstTripHTML} from './first-trip.js'
import {beginHandoff,drawHandoff} from './handoff.js'
import {drawTraffic,trafficHTML} from './traffic.js'
import {placeHTML,placeStart,placeName,placeDescription} from './place.js'
import {activeKey,dump,readActive,recoveryDialog,staleDialog} from './save.js'
import {archiveRun,archiveHTML,restoreRun,rememberShortage} from './archive.js'
import {roadReplays} from './road-memory.js'
import {traceHTML,mountTrace,replayList,reviewLoss,mealMemory,mealButton} from './tracememory.js'
import {roadHint} from './living-road.js'
import {endingOrder} from './endings.js'
import {drawIncursion} from './incursion.js'
import {drawContact} from './contact.js'
import {documentary,filmHover} from './documentary.js'
import {fieldHit} from './field3d.js'
import {moveHint,drawExodus} from './exodus.js'
import {groupHTML,groupOrder,drawGroup} from './groups.js'
import {gate,drawShaft} from './entrances.js'
import {drawBiome} from './biomes.js'
import {campaign,site,advance,visit,order,launch,blocked,adjacent,cost,releaseDestination} from './campaign.js'
import {expeditionHTML,bloodlineHTML,missionsHTML,restartHTML} from './expedition.js'
import {startMapHTML,bindLand} from './start-map.js'
import {drawEarth} from './earth.js'
import {ecologyOrder,ecologyView} from './ecology.js'
import {drawHabitat} from './habitat-view.js'
import {nurseryHTML,eggWindow,foundingGoal} from './brood.js'
import {chooseSire} from './mate-choice.js'
import {strong,frameLabel} from './descent.js'
import {lineageOrder} from './lineage.js'
import {openFrontier,disconnectFrontier} from './frontier.js'
import {mature} from './mature.js'
import {forecast,pantryTime} from './economy.js'
import {seasonsHTML} from './seasons.js'
import {trendsHTML} from './trends.js'
import {drawMacro} from './macro.js'
import {ordersHTML,bindAtlas,standingOrders} from './orders.js'
import {reservePause} from './reasons.js'
import {inspectorHTML,colonyHTML} from './roles.js'
import {planRoute,drawPlan} from './trail.js'
import {initHistory,recordHistory,journalHTML,lateObjective,returnSummary} from './history.js'
import {notesHTML,noteCount} from './fieldnotes.js'
import {drawTactics} from './tactical.js'
import { createGame, command, canBend, step, surface as walkSurface } from './sim.js'
import { drawYard } from './yard.js'
import { drawMap } from './map.js'
import { drawFood, drawAnt, sampleMotion, surfacePose } from './art.js'
import { drawAir, drawScents } from './atmosphere.js'
import {watchCards,covered,surveyLabel} from './clearance.js'
import { drawNest, nestClick } from './nest.js'
import {drawPantryCutaway} from './pantry-window.js'
import { sound,listen } from './sound.js'
import { icon } from './icons.js'
import { dist, exposed } from './terrain.js'

const $ = id => document.getElementById(id)
const canvas=$('game'), ctx=canvas.getContext('2d',{alpha:false})
const cream='#fff5dd', gold='#ffd581', coral='#ffa58d'
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
const clock=t=>{
  const seconds=Math.floor(t+1e-6)
  return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}
const cap=str=>str.charAt(0).toUpperCase()+str.slice(1)
let recovering=false
let realm,selected,meetingIndex,notice='',chosen='trail',atlasRead=0
let s, paused=false, speed=1, modal='', follow=true, survey=false, scents=true, muted=false
let w,h,dpr,zoom,cam,view,hover={x:-1,y:-1},toastEnd=0,lastEvent,inside,mark,labels=[]
const keys=new Set()
let lens=null, previousFocus=null,overview
// V fits the entire yard between the dock and header. Panning by itself
// (middle drag, minimap, trail planning) keeps the current magnification.
const fitYard=()=>Math.min((w-24)/3200,Math.max(h*.5,h-200)/2200)
const zoomFloor=()=>overview&&!editing?fitYard():Math.max(w/3200,h/2200)
function leaveOverview(){
  if(!overview)return
  wheel=null
  zoom=overview.saved
  overview=null
}
function toggleLens(){
  if(lens){
    zoom=lens.zoom; lens=null
    document.body.classList.remove('lens')
    htmlToastClear()
  }else{
    leaveOverview()
    lens={zoom,scents}
    follow=true;survey=false
    changeScene(followsNest())
    zoom=clamp(Math.min(w/320,h/190),2,5)
    document.body.classList.add('lens')
    toast(matchMedia('(pointer:coarse)').matches?'Macro view · Tap Back to return':'Macro view · M to return')
  }
  keys.clear()
}
function trapKeys(e){
  const stops=Array.from($('panel').querySelectorAll('button:not(:disabled),summary,select:not(:disabled),input:not(:disabled),[tabindex="0"]'))
  if($('shade').contains($('voiceChip')))stops.push($('voiceChip'))
  if(!stops.length)return
  // Buttons in a collapsed disclosure can retain layout boxes. Let
  // native focus tell us which controls can be reached in this state.
  const step=e.shiftKey?-1:1
  let i=stops.indexOf(document.activeElement)
  if(i<0&&e.shiftKey)i=0
  for(let n=0;n<stops.length;n++){
    i=(i+step+stops.length)%stops.length
    stops[i].focus()
    if(document.activeElement===stops[i])break
  }
  e.preventDefault()
}
const race=flightClock()
const dugForSisters=new WeakSet()
let tripUntil=0,birthUntil=0,reportKind,reportPriority=0
function report(headline,body,action,label,glyph='journal',duration=14000,priority=3){
  if(performance.now()<birthUntil&&priority<reportPriority)return
  reportPriority=priority
  reportKind=headline
  birthUntil=performance.now()+duration
  html('birth',icon(glyph)+'<span><small>'+headline+'</small>'+body+'</span>'+button(action,label,null,'primary'))
}
// The handoff, first contact and summer report already introduce their tools.
// Queue other lessons behind live incidents, never in front of them.
function teach(view){
  if(trial||s.over)return
  if(view.earned.rival)realm.lessons.rival=true
  if(view.earned.summer)realm.lessons.summer=true
  // A plum flight can open Atlas before the sixth worker emerges.
  if(realm.achieved.flight||realm.trips.some(t=>t.kind==='found'))realm.lessons.atlas=true
  if(modal||lens||editing||s.incursion||performance.now()<birthUntil)return
  for(const id of Object.keys(lessons)){
    if(!view.earned[id]||realm.lessons[id])continue
    if(id==='network'&&!view.atlas)continue
    if(id==='orders'&&(s.history.handoff&&!s.history.handoff.dismissed||!$('opening').hidden))continue
    realm.lessons[id]=true
    const invite=id==='network'&&dugForSisters.has(s)&&invitationLesson(realm)
    report(...(invite||lessonFor(realm,id)),15000,1)
    save()
    break
  }
}
function sighting(){
  const witness=s.ants.find(b=>b.id===s.sighting.worker)
  report('FIRST CONTACT',witness?statusName(witness)+' spotted a rival':'Rival scent nearby','locate','Look here','eye',20000)
}
function cycle(){
  const t=s.time%960, hot=s.heat>=.4
  const left=(hot?657.13:t<303?302.87:1262.87)-t
  return (hot?'Slab cools in ':'Heat arrives in ')+clock(Math.max(0,left))
}
function notifyBirth(e){
  if(beginHandoff(s,e))return true
  const priority=birthPriority(s,e)
  if(!priority)return false
  const career=s.ants.find(a=>a.id===e.id)?.career
  const raised=career?.nurses?.some(n=>n.trip)?' · From your nursery stop':career?.nurses?.some(n=>n.hand)?' · You fed her':''
  report(career?.frame?.raised?'LARGE WORKER':'NEW WORKER','Worker '+String(e.number).padStart(2,'0')+' emerged'+raised,'watch:'+e.id,'Follow her','ant',16000,priority)
  return true
}
const player=()=>s.ants.find(a=>a.id===s.player)
const sisters=()=>s.ants.filter(a=>!a.rival)
const longScent=(s,f,a)=>habitatView(s)?.longScent?.(s,f,a)
function visible(f){
  if(f.seen)return true
  const a=player()
  // An unloading worker keeps her surface position at the gate. Retain
  // the same local scent labels while a repeat keeps the yard on screen.
  return a&&(!a.inside||!inside&&a.haul?.loads>0)&&(dist(f,a)<530||longScent(s,f,a))
}
function size(){
  nextBackdropPaint=0
  w=innerWidth; h=innerHeight; dpr=Math.min(devicePixelRatio,2)
  canvas.width=w*dpr;canvas.height=h*dpr
}
function snapshot(){
  return {s,muted,scents,realm:{...realm,nodes:realm.nodes.map(n=>n.sim===s?{...n,sim:undefined}:n)}}
}
let trial,homeGame,loading=false
async function tryTurn(id){
  if(loading)return
  const turn=turns.find(t=>t.id===id)
  if(!turn)return
  const from=modal,origin=realm
  loading=true
  let data
  try{data=await unpack(turn)}catch{toast('This browser cannot open the campaign.');return}
  finally{loading=false}
  if(modal!==from||origin!==realm)return
  if(!trial){
    save()
    homeGame={data:snapshot(),speed,acc,inside,zoom,cam,follow,survey,overview}
  }
  trial={...turn,start:data.realm.time,loads:data.s.stats.delivered,meals:data.s.stats.fed,
    seed:data.s.seed,localStart:data.s.time}
  data.muted=muted
  start(42,true,'oak',false,data)
  acc=0
  htmlToastClear()
  openPanel(turn.panel)
}
function returnHome(){
  if(!homeGame)return
  const old=homeGame
  trial=homeGame=null
  start(42,true,'oak',false,old.data)
  ;({speed,acc,inside,zoom,cam,follow,survey,overview}=old)
  toast('Your colony · paused')
}
let storageUnreadable=false,saveFailed=false
let lastSave=null,normalized,stale=false,notified=false
// Read before writing, including pagehide. A storage event alone can arrive
// after a pending autosave. Once superseded this tab stays read-only.
function canWrite(){
  if(storageUnreadable||recovering||trial)return false
  if(!stale){
    try{
      const current=localStorage.getItem(activeKey)
      // Either tab may have upgraded the same legacy save without playing.
      stale=current!==lastSave&&current!==normalized
    }catch{return false}
  }
  if(stale&&!notified&&!document.hidden){
    notified=true
    paused=true
    keys.clear()
    staleDialog()
  }
  return !stale
}
function backgroundSave(){save(true)}
function save(background=false){
  if(trial)return false
  if(!s||recovering)return false
  // A failed read is different from an empty slot. Don't let a transient
  // failure turn the new yard's first autosave into an overwrite.
  if(storageUnreadable)return false
  try{
    const next=dump(snapshot())
    // Opening another tab must not take over the slot just by loading it.
    if(background&&next===normalized)return true
    if(!canWrite()){
      if(stale)return false
      throw Error('Cannot read save')
    }
    localStorage.setItem(activeKey,next)
    lastSave=next
    normalized=undefined
    if(saveFailed)toast('Saving resumed · Colony saved')
    saveFailed=false
    return true
  }catch{
    if(!saveFailed)toast('Could not save · Keep this tab open')
    saveFailed=true
    return false
  }
}
function start(seed=42,restore=false,mode='oak',established=false,incoming){
  mealScent.clear()
  forgetSweet()
  if(lens)toggleLens()
  if(s&&!restore&&!s.over&&canWrite())archiveRun(snapshot())
  let loaded=incoming
  if(restore&&!incoming){
    const {data,raw,problem,unreadable}=readActive()
    lastSave=raw??problem?.raw??null
    storageUnreadable=!!unreadable
    loaded=data
    if(problem){
      recovering=true
      recoveryDialog(problem,()=>{
        recovering=false
        paused=false
        sound('resume')
        if(!save())toast('Storage unavailable · Continue without saving')
      })
    }
  }
  s=loaded?.s||(established?mature().s:createGame(seed,mode))
  const preference=realm?.showEverything
  realm=loaded?.realm||campaign(s,chosen)
  if(!restore&&!established&&preference!=null)realm.showEverything=preference
  if(trial)realm.showEverything=true
  site(realm).sim=s
  selected=realm.active;notice='';chosen=realm.species;atlasRead=realm.log.at(-1)
  $('brand').querySelector('small').textContent=site(realm).name.toUpperCase()+' · CA'
  study?.run(s,restore?'restore':'restart')
  initHistory(s);initLessons(s,realm);tripUntil=birthUntil=0
  if(trial||!unlocks(s,realm).frontier)disconnectFrontier()
  muted=loaded?.muted??muted; scents=loaded?.scents??scents
  if(muted)sound('mute')
  lastEvent=s.events.at(-1)
  inside=followsNest(); sound(inside?'nest':'surface')
  speed=1;paused=false;follow=true;survey=false;modal='';mark=null
  $('shade').hidden=true;keys.clear()
  overview=null
  zoom=clamp(Math.min(w/940,h/570),.65,2)
  cam={x:player()?.x??s.home.x,y:player()?.y??s.home.y}
  if(!incoming)normalized=loaded?dump(snapshot()):undefined
  if(s.over){openPanel('end');return}
  if(recovering){paused=true;return}
  if(storageUnreadable){toast('Cannot read saved colony · Saving disabled until reload');return}
  if(loaded) {paused=true;sound('pause');toast('Colony restored · Space to continue')}
  else {sound('resume');toast('');save()}
  if(!loaded)terrainView(s)?.arrive?.(s,screen,()=>zoom)
}
function inhabit(){
  mealScent.clear()
  forgetSweet()
  s=site(realm).sim
  study?.run(s,'visit')
  if(editing){editing=null;$('routeTitle').hidden=$('routeTools').hidden=true}
  if(lens)toggleLens()
  mark=null;keys.clear()
  inside=followsNest();survey=false;follow=true
  cam={x:player()?.x??s.home.x,y:player()?.y??s.home.y}
  overview=null
  zoom=clamp(Math.min(w/940,h/570),.65,2)
  selected=realm.active;birthUntil=tripUntil=0;lastEvent=s.events.at(-1)
  $('brand').querySelector('small').textContent=site(realm).name.toUpperCase()+' · CA'
  sound(inside?'nest':'surface')
  toast(site(realm).name+' · '+(player()?.auto?'Auto · T to take control':'In control'))
  save()
}
function toast(t){
  $('toast').textContent=t
  // A slow first draw of an unlocked view can use up the entire timeout.
  // Give the notice a paint before starting its reading time.
  if(toastEnd!==Infinity)requestAnimationFrame(()=>{
    if(toastEnd===Infinity)toastEnd=performance.now()+3400
  })
  toastEnd=Infinity
}
function send(type,opts={}){
  nurserySeek.cancel()
  if(type!=='drive')sound('order')
  study?.command(s,type,opts)
  const before=s.events.at(-1)
  const result=command(s,{type,...opts})
  const event=s.events.at(-1)
  // A refused order has already happened, even with the clock stopped.
  // Leave every earlier or simultaneous event for the normal tick reader.
  if(paused&&event!==before&&event?.kind==='info'){
    toast(event.text)
    if(before===lastEvent&&s.events.at(-2)===before)lastEvent=event
  }
  return result
}
function act(type,opts={}){
  if(lens?.marker&&!['help','assign'].includes(type)){lens.marker=null;lens.still=null}
  // A deliberate pickup or move takes priority over still-held direction
  // keys. A fresh WASD press always restores direct control.
  if(type!=='drive'&&type!=='help'&&type!=='assign')keys.clear()
  if(type==='cancel')toast('Order canceled')
  if(type==='move'||type==='drive')htmlToastClear()
  if(type==='switch'||type==='follow'){mark=null;birthUntil=0}
  if(type==='feed'||type==='dig'&&!opts.now)opts={...opts,queue:true}
  if(type==='feed'&&player()?.haul&&(player().load==='protein'||player().task==='feed'||player().task==='tunnel'&&player().job==='feed'))
    opts.resume=true
  send(type,opts)
  if(!['help','assign'].includes(type)){
    leaveOverview()
    follow=true;survey=false
    changeScene(followsNest())
  }
}
// A field click orders as many trips as one worker can safely complete.
// Explicit pickups (E, Once, Shift-click) still order a single trip.
function selectFood(id,repeat=false){
  const f=s.foods.find(f=>f.id===id),a=player()
  if(!f||!a)return
  if(repeat&&a.haul?.source===id)return action('releaseHaul:'+a.id)
  if(repeat&&f.seen&&f.heavy&&!strong(a))repeat=false
  if(a.load){
    if(repeat&&a.source===id&&f.seen)return act('repeat',{id})
    if(a.source!==id)return act('move',{x:f.x,y:f.y,scentId:id,repeat,queue:true})
    return toast('Already carrying food · return to the nest')
  }
  if(f.seen&&f.amount&&!f.taught&&!f.planned&&!lens&&terrainView(s)?.route?.(s,f)){
    openRoute(id,[],true,undefined,repeat)
    return
  }
  if(f.seen)return act(repeat?'repeat':'food',{id})
  const cue={x:f.x,y:f.y,scentId:id}
  if(repeat)cue.repeat=true
  act('move',cue)
  if(!repeat)toast('Following the '+(f.kind==='sugar'?'sweet':'savory')+' scent…')
}
// Once a repeat has stored a load the player has seen the delivery. Keep
// the yard in view instead of cutting underground each trip, so clicks
// land where aimed.
function followsNest(){
  const p=player()
  if(!p?.inside)return false
  if(!p.haul?.loads)return true
  // An explicit nursery stop is work the player chose. Keep that
  // visit in view through the meal and optional chamber, and watch
  // her leave the work site. Plain deposits still stay in the yard.
  const task=p.task==='tunnel'?p.job:p.task
  return !!(p.haul.feedOnce||p.haul.digOnce||task==='feed'||task==='dig'||
    (task==='exit'||task==='idle')&&p.walked?.length>pantryPath.length)
}
function changeScene(nest,emerging=false){
  if(inside===nest)return
  inside=nest
  sound(nest?'nest':'surface')
  mark=null
  // A direction held while walking up the exit should take effect outside.
  if(!emerging)keys.clear()
}
function tick(){
  const a=player()
  if(!a||s.over)return
  if(!trial)rememberShortage(s,snapshot)
  const axis=(x,y)=>Number(keys.has(x))-Number(keys.has(y))
  const dx=axis('d','a'),dy=axis('s','w')
  // The yard can stay in view while a repeating worker is underground.
  // Steering her there would only cancel the repeat.
  if(!inside&&!a.inside&&!survey&&(dx||dy))act('drive',{dx,dy})
  const first=s.firstClutch&&!s.firstClutch.batch&&!a.auto&&!s.incursion
  const delivered=first&&s.stats.delivered,meals=first&&s.stats.fed
  const student=s.issued===2&&s.history?.handoff&&!s.history.handoff.dismissed&&s.ants.find(b=>b.id===s.history.handoff.id)
  const delivering=student&&!student.career?.delivered&&student.task==='deposit'&&s.player!==student.id
  const exiting=a.inside&&a.job==='exit'
  step(s,1/30)
  study?.watch(s)
  sampleMotion(s)
  const won=recordHistory(s)
  const incursion=realm.nodes.find(n=>n.sim?.incursion)
  const last=realm.log.at(-1),victory=realm.won,qualified=realm.qualified
  const learned=realm.path?.completed,grown=realm.achieved.opening
  const voyage=realm.journey
  advance(realm,1/30)
  if(voyage&&site(realm).sim?.firstClutch&&realm.active===voyage.to){
    inhabit();speed=1
    const f=s.foods[s.firstClutch.scout]
    report('FIRST WORKER · IN CONTROL','You flew over '+f.name+'. Carry sugar home or find protein first.','go:'+f.id,'Collect '+f.name,'sugar',22000,9)
    return
  }
  if(site(realm).sim!==s){
    const lastNest=realm.nodes.find(n=>n.sim===s)
    inhabit()
    report('THE LINEAGE SURVIVES',(lastNest?.name||'Your nest')+' fell. Continue from '+site(realm).name+'.','campaign','Review','map',30000)
    return
  }
  if(realm.log.at(-1)!==last&&!(!realm.lessons.atlas&&realm.unlocked&&/^(Six workers|A queen can fly)/.test(realm.log.at(-1).text))&&!coveredNotice(realm.log.at(-1),realm)){
    const e=realm.log.at(-1)
    report(matchMedia('(pointer:coarse)').matches?'ATLAS':'ATLAS · B',e.text,'site:'+e.id,'View','map',16000,/ received (six sugar|three protein)$/.test(e.text)?1:3)
  }
  const guided=taughtReturn(site(realm),true)
  if(guided&&unlocks(s,realm).orders)
    report('DETOUR DELIVERED',guided.title,'detour','Teach this detour','order',15000,1)
  const entry=returnSummary(s)
  if(entry&&sisters().length>=2){
    tripUntil=performance.now()+3500
    $('trip').textContent='While away · '+entry.slice(5)
  }
  // A single tick can contain several deliveries, a birth and an encounter.
  if(s.events.at(-1)!==lastEvent){
    const events=s.events.slice(s.events.lastIndexOf(lastEvent)+1)
    lastEvent=events.at(-1)
    let urgent=false
    for(const event of events){
      if(quietFruit(s,event)||event.kind==='birth'&&!notifyBirth(event))continue
      if(event.kind==='delivery')tripUntil=0
      sound(event.kind)
      // Keep the delivery sound. A live inset already has her source,
      // the amount and what she does next. Preserve simultaneous receipts.
      if(delivering&&event.kind==='delivery'&&student.career?.delivered===1&&
        events.filter(e=>e.kind==='delivery').length===1&&student.career.firstTrip&&
        !student.career.firstTrip.packed&&$('handoff')?.isConnected)continue
      if(event.kind==='alarm')urgent=true
      if(event.clash&&!s.incursion)continue
      if(s.sighting?.time===s.time&&event.text.startsWith('Rival scent'))continue // First contact has its own action.
      if(event.kind==='alarm'||(!urgent&&event.kind!=='birth'&&(sisters().length<=2||!['delivery','pickup'].includes(event.kind))))toast(event.text)
    }
  }
  if(first){
    const c=s.firstClutch
    if(a.load&&['FIRST WORKER · IN CONTROL','SUGAR STORED'].includes(reportKind))birthUntil=0
    if(s.stats.delivered>delivered){
      if(c.protein&&!s.stats.fed&&s.protein&&a.task==='idle')
        report('PROTEIN STORED','Feed the larva before the next batch.','feed','Feed larva','feed',20000,5)
      else if(c.sugar&&!c.protein&&delivered===0&&s.foods[1].amount)
        report('SUGAR STORED','A savory scent leads to protein for the larva.','go:1','Follow scent','feed',20000,5)
    }
    if(s.stats.fed>meals&&!s.rooms&&!s.buildTo&&a.task==='idle')
      report('LARVA FED','Dig room for extra eggs · 1 sugar and '+digTime(s)+' seconds.','dig','Dig chamber','dig',20000,5)
  }
  if(s.sighting?.time===s.time)sighting()
  // A held direction cannot silently cancel a retreat or drive the next worker.
  if(!survey&&(a.id!==s.player||s.clash?.time===s.time))keys.clear()
  if(s.clash?.time===s.time&&!s.incursion)
    report('FIELD PARTY',clashTitle(s.clash),'groupPanel','Review','workers',16000,2)
  if(won)s.heatCelebration=true
  if(s.heatCelebration&&!s.over&&!s.incursion&&!realm.trips.some(t=>t.kind==='theft'&&t.to===realm.active)){
    delete s.heatCelebration
    sound('birth')
    report('SUMMER SURVIVORS','Your colony held through the heat','journal','See your story','journal',30000)
  }
  const attack=realm.nodes.find(n=>n.owner==='us'&&n.sim.incursion)
  if(s.incursion&&reportKind==='SUMMER SURVIVORS'&&birthUntil){
    birthUntil=0
  }
  if(attack&&attack!==incursion){
    sound('alarm')
  }
  if(!victory&&realm.won)report('LINEAGE VICTORY',realm.finale.title,'missions','Your ending','journal',60000)
  else if(!qualified&&realm.qualified)report('FINAL CHAPTER','Choose a challenge for your lineage','missions','Choose','journal',60000)
  else if(learned==null&&realm.path?.completed!=null)report('PRACTICE LEARNED',realm.path.story||'Your nests share a new skill','missions','Review','journal',24000)
  else if(!grown&&realm.achieved.opening&&!realm.path&&!trial&&unlocks(s,realm).summer)report('MISSIONS','Choose a practice to teach your growing colony','missions','Compare','journal',25000,1)
  if(trial&&!trial.result){
    trial.result=turningResult(trial,realm)
    if(trial.result)report(trial.title,trial.result,'menu','Replay or return','journal',30000)
  }
  if(s.over){if(canWrite())archiveRun(snapshot());openPanel('end');save();return}
  const p=player()
  if(follow)changeScene(followsNest(),exiting&&a.id===s.player&&!a.inside)
  const idle=!!p&&!p.auto&&!p.haul&&p.task==='idle'
  // A new game, colony or worker starts fresh: no prompt until she idles.
  if(idleSim!==s||idleWorker!==p?.id){idleSim=s;idleWorker=p?.id;wasIdle=null;idleSince=null}
  // Wait two seconds and let the current message expire, so the result of
  // her last job or an alarm stays readable.
  if(!idle)idleSince=null
  else if(wasIdle===false)idleSince=s.time
  wasIdle=idle
  if(idleSince!=null&&s.time-idleSince>=2&&performance.now()>toastEnd){
    toast(statusName(p)+' is idle · choose her next job');idleSince=null
  }
}
let wasIdle=null,idleSince=null,idleSim=null,idleWorker=null
let wheel,grab
const atFrame=a=>surfacePose(s,a,acc*30)
function camera(dt){
  const p=player()?atFrame(player()):s.home
  if(overview?.fit&&!editing)zoom=fitYard()
  if(wheel){
    // The point beneath the pointer stays put as the scale changes. In
    // Follow, zoom around center so a moving worker never slips off screen.
    if(wheel.cam!==cam||modal||lens||inside&&!editing)wheel=null
    else{
      const before=zoom, ratio=wheel.target/zoom
      zoom=Math.abs(1-ratio)<.001?wheel.target:zoom*ratio**(1-Math.exp(-dt*24))
      if(survey){
        cam.x+=(wheel.x-w/2)*(1/before-1/zoom)
        cam.y+=(wheel.y-h/2)*(1/before-1/zoom)
      }
      if(zoom===wheel.target)wheel=null
    }
  }
  if(survey){
    cam.x+=(Number(keys.has('d'))-Number(keys.has('a')))*dt*500/zoom
    cam.y+=(Number(keys.has('s'))-Number(keys.has('w')))*dt*500/zoom
  }
  if(follow){
    const k=1-Math.exp(-dt*8)
    cam.x+=(p.x-cam.x)*k
    cam.y+=(p.y-cam.y)*k
  }
  zoom=Math.max(zoom,zoomFloor())
  const vw=w/zoom,vh=h/zoom
  cam.x=vw>=3200?1600:clamp(cam.x,vw/2,3200-vw/2)
  cam.y=vh>=2200?1100:clamp(cam.y,vh/2,2200-vh/2)
  view={x:cam.x-vw/2,y:cam.y-vh/2,w:vw,h:vh}
}
const screen=p=>({x:(p.x-view.x)*zoom,y:(p.y-view.y)*zoom})
const world=p=>({x:view.x+p.x/zoom,y:view.y+p.y/zoom})
function circle(p,r,color,width=1,fill=false){
  ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2)
  if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
}
function badge(p,offset,text,color,cmd,pull=0){
  let {x,y}=screen(p), Y=y+offset
  ctx.font='bold 13px Arial'
  const width=ctx.measureText(text).width+26
  // Pull a scented clue along its bearing if a panel covers the source.
  const farther=cmd.type==='food'&&longScent(s,p,player())
  if(follow&&(cmd.type==='food'&&(farther||dist(p,player())<550)||pull)){
    const origin=screen(player())
    const off=(x,y)=>x<width/2+6||x>w-width/2-6||y<100||y>h-(h<=520?92:120)||
      (x<(w<=900?235:304)+width/2&&y<255)||(x>w-265&&y>h-203)||covered(x,y,width/2+4,18)
    let k=1
    while(off(x,Y)&&k>(pull||.22)){
      k-=.04
      const q=screen(p)
      x=origin.x+(q.x-origin.x)*k
      Y=origin.y+(q.y+offset-origin.y)*k
    }
  }
  if(cmd.action==='pass'){
    if(x<0||x>w)return
    x=clamp(x,width/2+6,w-width/2-6)
  }
  if(x<-width||x>w+width||Y<0||Y>h)return
  for(const l of labels)if(Math.abs(l.x-x)<(width+l.width)*.5&&Math.abs(l.y-Y)<(farther?46:32))Y=l.y+(farther?46:-33)
  if(cmd.type==='food'&&!player().inside)
    Y=clearWorkerLabel(screen(player()),x,Y,width,zoom,h)
  if(!follow&&cmd.type==='food'&&p.seen&&Y===y+offset){
    const other=surveyLabel(x,y,offset,width,w,h,labels)
    if(player().inside||clearWorkerLabel(screen(player()),x,other,width,zoom,h)===other)Y=other
  }
  const isOver=Math.abs(hover.x-x)<width/2&&Math.abs(hover.y-Y)<16
  ctx.fillStyle=isOver?'#253525':'#141d17eb';ctx.strokeStyle=color+(isOver?'ff':'85')
  ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x-width/2,Y-14,width,28,14);ctx.fill();ctx.stroke()
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color
  ctx.fillText(text,x,Y+1)
  labels.push({x,y:Y,width,cmd,text})
  if(cmd.type==='food'&&!p.seen&&scents&&!modal&&!editing&&x>0&&x<w&&Y>74&&Y<h-72&&
     s.issued===1&&(p.kind==='protein'||p.id===0)&&document.elementFromPoint(x,Y)===canvas){
    if(p.kind==='protein'&&mealScent.observe(s,player(),p))nurserySeek.observe(s,player(),p)
    if(p.kind==='sugar')observeSweet(s,player(),p)
  }
}
function surface(){
  const a=player(), time=s.time
  labels=[]
  if(overview){ctx.fillStyle='#11180f';ctx.fillRect(0,0,w,h)}
  ctx.save()
  ctx.scale(zoom,zoom);ctx.translate(-view.x,-view.y)
  drawYard(ctx,s)
  drawBiome(ctx,s)
  drawShaft(ctx,s,zoom)
  if(scents&&!lens&&!editing){
    for(const t of s.trails){
      ctx.globalAlpha=clamp(t.strength,0,1)*.75
      circle(t,3,'#afffce',1,true)
    }
    ctx.globalAlpha=1
    drawScents(ctx,s,time)
    drawRecruit(ctx,s,zoom)
  }
  const views=activeViews(s),hideFood=habitatView(s)?.hideFood
  for(const f of s.foods)if(f.seen&&!hideFood?.(f)){
    let draw
    for(const v of views)if((draw=v.food?.(f)))break
    ;(draw||drawFood)(ctx,f,time)
  }
  if(!lens&&!editing)habitatView(s)?.underlay?.(ctx,s,zoom)
  if(s.ecology)drawHabitat(ctx,s,p=>p,1)
  for(const v of views)v.draw?.(ctx,s,zoom,!!lens)
  if(a?.target && !a.auto&&!lens&&!editing){
    ctx.beginPath();ctx.moveTo(a.x,a.y)
    for(const p of a.path||[])ctx.lineTo(p.x,p.y)
    ctx.lineTo(a.target.x,a.target.y)
    ctx.setLineDash([4,7]);ctx.lineDashOffset=-time*16
    ctx.strokeStyle='#fff1b2cd';ctx.lineWidth=2/zoom;ctx.stroke();ctx.setLineDash([])
    circle(a.target,9,gold,2/zoom)
  }
  if(!lens&&mark&&time-mark.t<1)circle(mark,10+(time-mark.t)*22,gold,1.5/zoom)
  if(s.drag||s.fragment||s.scrap)drawPiece(ctx,s,zoom)
  for(const ant of s.ants){
    if(ant.inside||(ant.rival&&!ant.visible))continue
    const spot=ant.inspecting?drawEscort(ctx,s,ant,drawAnt,atFrame(ant)):atFrame(ant)
    if(!lens&&ant===a){
      if(ant.health<1){
        ctx.beginPath();ctx.arc(spot.x,spot.y,32,-Math.PI/2,(ant.health*2-.5)*Math.PI)
        ctx.strokeStyle='#ff8264';ctx.lineWidth=3/zoom;ctx.stroke()
      }
      circle(spot,28,'#29190dab',3/zoom)
      circle(spot,28,gold,1.6/zoom)
    }else if(!lens)circle(spot,24,ant.rival?'#ff7254':'#e5f5c2ad',1.5/zoom)
    if(ant.emigrating)drawExodus(ctx,s,ant,drawAnt)
    drawAnt(ctx,ant,time,spot,s.lineage?.species)
  }
  if(!lens&&!editing){drawReclaim(ctx,s,zoom);drawRivals(ctx,s,zoom);drawCache(ctx,s,zoom);drawLocalWatch(ctx,s,zoom);drawTraffic(ctx,s,zoom);drawSatellite(ctx,s,zoom);if(s.searchNest)drawShelter(ctx,s,zoom);drawGroup(ctx,s,zoom);drawIncursion(ctx,s,zoom)}
  if(!lens&&!editing)drawMarkers(ctx,realm,s,zoom)
  if(scents&&!lens&&!editing)drawContact(ctx,s,zoom)
  drawAir(ctx,s,time)
  if(editing){drawLocalWatch(ctx,s,zoom);drawComparison(ctx,editing.draft,zoom);drawPlan(ctx,s,editing.plan,zoom)}
  else if(survey)drawTactics(ctx,s,time,world(hover),zoom)
  ctx.restore()
  const grad=ctx.createRadialGradient(w*.5,h*.5,Math.min(w,h)*.26,w*.5,h*.5,Math.hypot(w,h)*.55)
  grad.addColorStop(0,'#13150c00');grad.addColorStop(1,'#12190ed0')
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
  if(lens){
    drawMacro(ctx,s,w,h,screen(a))
    return
  }
  if(editing){
    badge(s.home,40,'Nest',cream,{})
    badge(editing.food,-46,editing.food.name,gold,{})
    return
  }
  badge(s.home,Math.max(44,54*zoom),'Nest',cream,{type:'home',east:false})
  if(s.shaft)badge(s.shaft,48,'East entrance',cream,{type:'home',east:true})
  for(const v of views){
    const clue=v.prompt?.(s,a)
    if(clue)badge(clue.p,v.offset,clue.text,gold,{type:v.action},v.pull??.22)
  }
  const shadowable=s.ants.filter(b=>b.rival&&b.visible&&!b.inside&&dist(a,b)<380)
  if(shadowable.length&&!a.load&&!a.inside){
    const target=shadowable.find(b=>a.shadowId===b.id)||visibleExit(s,a)||shadowable.find(b=>b.emigrating)||shadowable.find(b=>b.load)||shadowable[0]
    badge(target,-Math.max(33,36*zoom),target.id===a.shadowId?'Following rival':target.emigrating?'Shadow escort':'Shadow rival',coral,{type:'shadow',id:target.id})
  }
  const cache=redCache(s)
  if(cache)badge(cache.point,35,cache.text,coral,{type:'move',raid:true,...cache.point})
  if(s.rival.seen)badge(s.rival,-54*zoom,'Rival nest',coral,{type:'move',...s.rival})
  for(const f of s.foods){
    if(!visible(f)||!f.amount)continue
    const sweet=f.kind==='sugar'
    if(!f.seen&&!scents)continue

    const waiting=a.task==='waiting'&&a.source===f.id
    const scent=habitatView(s)?.scent?.(s,f,a)||(sweet?'Sweet scent':'Savory scent')
    const text=f.seen?f.name+' · '+f.amount+(f.heavy?strong(a)?' · Solo':' · Pair':'')+(!a.load&&!waiting&&dist(f,a)<80?' · E':''):scent
    const below=views.some(v=>v.below?.(s,f))
    badge(f,f.seen?(below?1:-1)*Math.max(42,60*zoom):0,text,sweet?gold:coral,{type:'food',id:f.id})
  }
  habitatView(s)?.label?.(s,badge,zoom)
  drawMap($('map'),s,view)
}
function hit(p,repeat=false){
  if(inside)return nestClick(s,p.x,p.y,w,h)
  const label=labels.find(l=>Math.abs(p.x-l.x)<l.width/2&&Math.abs(p.y-l.y)<(l.height?l.height/2:16))
  if(label)return label.cmd
  const q=world(p)
  const a=player()
  const rival=s.ants.find(b=>b.rival&&b.visible&&!b.inside&&dist(q,b)<22)
  if(rival)return {type:'shadow',id:rival.id}
  const food=s.foods.find(f=>f.seen&&f.amount&&dist(f,q)<50)
  if(food&&(!a.load||repeat)){
    // A direct click on a worker shouldn't redirect her load. Keep the
    // center of the fruit, its label and Shift-click available for food.
    if(repeat){
      let worker,nearest=Math.min(12,dist(q,food))
      for(const b of s.ants)if(!b.rival&&!b.inside){
        const d=dist(q,b)
        if(d<nearest){worker=b;nearest=d}
      }
      if(worker)return {type:'inspect',id:worker.id}
    }
    return {type:'food',id:food.id}
  }
  const ant=s.ants.find(a=>!a.inside&&!a.rival&&dist(q,a)<Math.max(20,14/zoom))
  if(ant)return {type:'inspect',id:ant.id}
  if(s.shaft&&dist(q,s.shaft)<40)return {type:'home',east:true}
  if(dist(q,s.home)<40)return {type:'home',east:false}
  const siteAction=habitatView(s)?.hit?.(s,q)
  if(siteAction)return siteAction
  if(scents&&!a.load&&dist(a,q)>65){
    for(const f of s.foods){
      const d=dist(a,f)
      if(!f.amount||d>(longScent(s,f,a)?1100:550)||d<74)continue
      const ux=(a.x-f.x)/d,uy=(a.y-f.y)/d
      const dx=q.x-f.x,dy=q.y-f.y
      const along=dx*ux+dy*uy-32
      const u=clamp(along/(d-62),0,1),phase=f.id*1.627-s.time*.86
      const wave=Math.sin(u*Math.PI)*(26*Math.sin(phase+6*u)+9*Math.cos(phase*1.3+10*u))
      if(along>-60&&along<d-35&&Math.abs(dy*ux-dx*uy-wave)<20/zoom)return {type:'food',id:f.id}
    }
  }
  return null
}
function bendHome(p){
  act('bend',p)
  rememberBend(s,player())
  mark={...p,t:s.time}
}
function fieldOrder(e){
  const a=player(),q=fieldHit($('field3d'),s,hover)
  if(!q)return toast('Choose ground closer to your worker')
  if(a.grip)return toast('Shared load · take over to let go')
  if(a.inspecting)return toast('Inspecting a shelter · Take over to end the search')
  if(e.button===2){
    if(!canBend(s,a))return toast('Right-click with a load to guide the return')
    bendHome({x:q.x,y:q.y})
  }else if(q.food){
    selectFood(q.food.id,!e.shiftKey)
    return
  }else if(q.gate)return act('home',{east:q.gate==='shaft'})
  else if(a.load)return toast('Right-click to bend the return · H for home')
  else act('move',{x:q.x,y:q.y})
  lens.marker={x:q.x,y:q.y,until:s.time+1.15}
  lens.still=null
}
canvas.onpointermove=e=>{
  hover={x:e.clientX,y:e.clientY}
  if(grab?.id!==e.pointerId||grab.cam!==cam||modal||lens||!survey)return
  cam.x-=(hover.x-grab.x)/zoom
  cam.y-=(hover.y-grab.y)/zoom
  grab.x=hover.x;grab.y=hover.y
}
canvas.onpointerleave=()=>{if(lens)hover={x:-1,y:-1}}
canvas.onlostpointercapture=e=>{if(grab?.id===e.pointerId)grab=null}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
  if(realm.journey)return
  if(modal)return
  study?.field(s,e)
  hover={x:e.clientX,y:e.clientY}
  if(e.button===1){
    e.preventDefault()
    if(lens||inside&&!editing)return
    canvas.setPointerCapture(e.pointerId)
    grab={...hover,id:e.pointerId,cam}
    wheel=null;survey=true;follow=false
    return
  }
  if(lens&&e.pointerType==='mouse'&&!inside&&!$('field3d').hidden)return fieldOrder(e)
  if(lens){toggleLens();return}
  if(editing){
    if(e.button===2)editing.points.pop()
    else if(editing.points.length<8)editing.points.push(world(hover))
    updateRoute()
    return
  }
  if(e.button===2&&!inside&&canBend(s,player()))return bendHome(world(hover))
  if(overview&&!inside&&!hit(hover)){
    const p=world(hover)
    if(p.x<0||p.x>3200||p.y<0||p.y>2200)return
  }
  const c=hit(hover,e.button===0&&!e.shiftKey)
  if(c?.raid&&player().load)return toast('Choose an empty worker to raid the stores')
  if(c?.type==='move'&&player().load){
    const reminder=habitatView(s)?.loadedMove?.(s,c)
    if(reminder){toast(reminder);act('home');return}
  }
  if(!e.button&&['orders','stores'].includes(c?.type))return openPanel(c.type)
  if(c?.type==='seekMeal')return nurserySeek.begin(s,player(),scents,follow,act,toast)
  if(c?.action)return action(c.action)
  if(c?.type==='lineages'&&!e.button){openPanel('lineages');return}
  if(c?.type==='inspect'&&!e.button)return shortcut('inspect',c)
  if(c?.type==='food')selectFood(c.id,e.button===0&&!e.shiftKey)
  else if(c&&c.type!=='inspect')act(c.type,c)
  else if(!inside){
    const q=world(hover)
    act('move',q);mark={...q,t:s.time}
  }
}
function magnify(factor){
  wheel=null
  zoom=clamp(zoom*factor,zoomFloor(),lens?6:3.5)
  if(overview&&!editing)overview.fit=zoom===fitYard()
}
canvas.onwheel=e=>{
  if(realm.journey)return
  if(modal||inside&&!editing||grab||e.ctrlKey)return
  e.preventDefault()
  const factor=Math.exp(-e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?h:1)*.0012)
  if(lens&&!$('field3d').hidden){
    lens.reach=clamp((lens.reach??1)/factor,.81,1.65)
    return
  }
  if(lens)return magnify(factor)
  const base=wheel?.cam===cam?wheel.target:zoom
  wheel={cam,target:clamp(base*factor,zoomFloor(),3.5),x:e.clientX,y:e.clientY}
  if(overview&&!editing)overview.fit=false
}
attachTouch(canvas,(dx,dy,factor)=>{
  if(modal||lens||inside&&!editing)return
  if(dx||dy){
    follow=false;survey=true
    cam.x-=dx/zoom;cam.y-=dy/zoom
  }
  magnify(factor)
})
$('map').onpointerdown=e=>{
  const box=$('map').getBoundingClientRect()
  cam.x=(e.clientX-box.left)/box.width*3200;cam.y=(e.clientY-box.top)/box.height*2200
  follow=false;survey=true
}

const html=(id,val)=>{
  if($(id)._html===val)return
  $(id)._html=val;$(id).innerHTML=val
}
const button=(action,label,glyph,cls='',key='')=>`<button class="${cls}" data-act="${action}">${glyph?icon(glyph):''}${label}${key?'<kbd>'+key+'</kbd>':''}</button>`
const statusName=a=>'Worker '+String(a.number??a.id+1).padStart(2,'0')
const soloLift=a=>a?.task==='waiting'&&sisters().length===1
function objective(a){
  if(s.incursion){
    const raid=realm.trips.find(t=>t.kind==='theft'&&t.to===realm.active)
    const left=raid?(1-raid.progress)*raid.duration:s.incursion.ends-s.time
    if(s.group?.mode==='gate')return ['Raid · '+gateStatus(s),'Follow their blue rings. P releases the party or repeats this defense next time.']
    if(raid&&!raiding(realm,raid))return ['Red still here · '+clock(Math.max(0,Math.ceil(left-1e-6))),
      'They can’t steal now. Press P to protect workers or H to shelter underground.']
    return ['Raid · '+clock(Math.max(0,Math.ceil(left-1e-6))),'Press P to hold the glowing entrance, or post guards from the Atlas.']
  }
  const clutch=clutchHint(s,a)
  if(clutch)return clutch
  const clash=clashHint(s,a,realm)
  if(clash)return clash
  if(s.hungry>0)return ['The workers are hungry',(inboundSugar(s)||'Find fruit now. ')+'Workers will start dying in '+clock(120-s.hungry)+'.']
  if(a.errand==='marker'){
    const progress=markerGoal(realm,a)
    if(progress)return progress
  }
  if(s.searchNest){
    const h=s.searchNest
    if(h.step==='escort')return ['Moving to '+h.goal.name,'Queen outside · taking over an escort ends the move. Redraw trails once settled.']
    if(h.step==='return')return ['Three scouts agreed','They’re coming back for queen and brood. Recall in Orders before they spend 8 sugar.']
    return [h.goal.name+' · '+h.atSite+'/3 inspectors',h.atSite===3?'Four seconds together triggers the move.':'Three sisters must meet at the shelter. Press O to recall them.']
  }
  if(s.drag&&a.grip)return ['Beetle #'+(s.drag.source+1)+' · team of two',
    s.drag.step==='meet'?'Meeting at opposite grips. Let go recalls both sisters.':
    s.drag.step==='pull'?'Carrying three portions to the main gate. Both grips must hold.':'Cutting the piece at the gate. Leave one sister on Auto for the last portion.']
  if(s.fragment)return ['Grip lost · '+Math.ceil(s.fragment.until-s.time)+'s','Open Orders and send two sisters to recover the piece before it spoils.']
  if(s.scrap)return ['Third portion at the entrance','Keep a carrier on Auto to collect it within '+Math.ceil(s.scrap.until-s.time)+' seconds. The team is already bringing protein inside.']
  if(s.lastDrag&&s.time-s.lastDrag.at<60&&a.load==='protein'&&a.source===s.lastDrag.source)
    return ['Protein on the way','Let your worker finish unloading. Check Brood to see which larva needs a meal.']
  const hazard=mechanicHint(s,a,'hazard')
  if(hazard)return hazard
  const f=realm.finale
  if(f?.status==='running')return [f.title+' · '+clock(f.duration-f.elapsed),roadHint(s,a)||'Menu → Missions for the next challenge and your progress.']
  if(realm.qualified&&!realm.won)return ['Your final chapter','Menu → Missions to choose a challenge for your lineage.']
  if(a.task==='waiting'){
    const hint=liftHint(s,a)
    const waiting=waitForHelp(s,a)
    if(waiting?.[2]==='help')return waiting
    if(teamReady(s,a)&&unlocks(s,realm).orders)return hint?
      ['A sister is coming',hint+' O to pull three portions instead.','orders']:
      ['A heavy find','C calls a sister for two quick portions. Open Orders (O) to pull three together.','orders']
    if(hint)return a.auto?['A sister is coming',hint]:
      ['A sister is coming',hint+' T keeps you working after delivery.','auto']
    if(waiting)return waiting
  }
  if(!a.auto&&a.pairedAt!=null&&a.load==='protein'&&s.foods[a.source]?.heavy&&
    !a.afterDrop&&!a.nextJob&&!a.grip&&!a.haul){
    const feed=s.larvae&&mealPortions(s)?'N to feed a larva after delivery, or ':''
    return ['Beetle on the way',feed+'T to let the colony choose your next job.','auto']
  }
  if(soloLift(a))return ['It takes two','Backtrack (C) to the entrance for another scent. Come back with a sister.']
  if(a.task==='waiting')return ['A heavy find','Call a free sister to help lift the beetle, or leave it for later.']
  if(a.task==='trace')return ['On Red’s trail','Following a carrier’s scent back to the food. Press R to retreat or Z to stop.']
  if(a.task==='shadow')return ['On her heels','Watch where she goes. Your worker keeps her distance. Press R to retreat or Z to stop.']
  if(a.task==='flee')return ['Retreating','A nearby ally can tip the odds. Rest at the nest to recover.']
  const hint=mechanicHint(s,a)
  if(hint)return hint
  if(s.ecology && !s.ecology.success){
    const view=ecologyView(s)
    if(view)return [view.title.split(' · ')[0]+' · '+s.ecology.phase,habitatGoal(s)]
  }
  const routeHint=mechanicHint(s,a,'route',realm)
  if(routeHint)return routeHint
  const movement=moveHint(s)
  if(movement)return movement
  const stock=cacheHint(s)
  if(stock)return stock
  const sighting=sightingGoal(s)
  if(sighting)return sighting
  // A retreat report can wait if the pantry will run out soon.
  if((s.history.won||s.history.holding)&&pantryTime(s,sisters().length)<90)return lateObjective(s)
  const interrupted=relayHint(s)
  if(interrupted)return interrupted
  if(rivalNote(s))return ['Rival tactics',rivalNote(s)]
  if(s.history.won&&realm.nodes.every(n=>n.id==='home'||n.owner!=='us')){
    const flight=realm.trips.find(t=>t.kind==='found')
    if(flight)return ['Queen in flight','Keep food coming while she travels to '+site(realm,flight.to).name+'.']
    const target=realm.nodes.find(n=>n.owner==='wild'&&adjacent(realm.active,n.id))
    if(!target)return ['Red holds the approaches','Open Atlas to compare neighboring defenses and choose a site to contest.']
    const reason=blocked(realm,target)
    if(reason)return ['Prepare a queen',reason+'. Choose a neighboring site in the Atlas.']
    return ['A queen is ready','Open Atlas to send a queen to '+target.name+' or contest Red territory.']
  }
  const full=foundingGoal(s)
  if(full)return full
  if(s.ecology && !s.rooms && s.sugar>0)return ['Make room for settlers','Dig a chamber. A neighboring nest can then send workers through the Atlas.']
  if(s.ecology?.success){
    const relief=lastShiftGoal(realm,site(realm))
    if(relief)return relief
    return ['Habitat secured','Open Atlas to check supplies, guide selection or plan the next flight.']
  }
  if(s.history.holding||(!s.history.won&&sisters().length>=8&&s.sugar>1))return lateObjective(s)
  const next=queuedPatch(a)
  if(next)return ['Next · '+patchLabel(s,next),'Finish delivering '+a.load+', then '+(next.repeat?'repeat this trail if safe.':'make one trip.')+' Click another patch to change it.']
  const digReturn=returningDig(s,a)
  if(digReturn)return digReturn
  const scent=scentOrder(s,a,scents,inside)
  // A known repeat is already on the worker card. After a handoff,
  // keep her earned shortcut and nursery lesson within reach on reload.
  const teachingRun=s.firstTrip?.repeat&&s.rooms&&a.haul&&s.foods[a.haul.source]?.seen
  if(scent&&!teachingRun)return scent
  if(a.haul?.feedOnce&&!a.load&&(a.task==='dig'||a.task==='tunnel'&&a.job==='dig'))
    return ['Meal after digging','Finish the chamber, feed a larva from stores, then repeat. N skips the meal.','feed']
  if(a.haul?.feedOnce&&a.load==='sugar'&&!a.haul.digOnce)
    return ['Nursery stop queued','Unload the sugar, feed from the pantry, then repeat. N skips the meal.','feed']
  const firstJob=firstWorkerGoal(s,a,scents,a.scentId)
  if(firstJob)return firstJob
  const pickup=!inside&&pickupGoal(s,a)
  if(pickup)return pickup
  const spend=fruitJob(s,a,inside)
  if(spend)return spend
  // The first plum can teach a shortcut. A chamber the player has
  // already ordered takes priority over that optional suggestion.
  if(a.haul?.digOnce&&a.load){
    const stop=chamberGoal(s,a)
    if(stop)return stop
  }
  const carried=habitatView(s)?.carried?.(s,a)
  if(carried)return carried
  const jobs=nurseryRuns(s,a)
  if(jobs)return jobs
  const chamber=chamberGoal(s,a)
  if(chamber)return chamber
  if(a.haul&&(a.task==='feed'||['home','tunnel'].includes(a.task)&&a.job==='feed'))
    return ['Feeding one larva','She’ll go back to the trail if food remains and the way is safe.']
  if(a.haul&&a.load==='protein'&&s.larvae&&mealPortions(s))
    return a.haul.feedOnce?['Nursery stop queued',!s.rooms&&s.habitat==='home'&&s.sugar>1&&!s.searchNest?
      'Unload and feed, then repeat. Press N to skip feeding. K adds a dig for one sugar.':
      'Unload, feed one larva, then return to the trail. Press N again to skip feeding.','feed']:
      ['A meal for the larva','Press N to feed once after unloading, then resume Repeat. Skip the stop to reach the next load sooner.','feed']
  const pass=passGoal(s,site(realm),a,scents)
  if(pass)return pass
  const scout=scoutGoal(s,a,()=>scents&&!inside&&!modal&&!lens&&!editing&&labels.some(l=>
    l.cmd.type==='food'&&l.cmd.id!==a.source&&l.text==='Sweet scent'&&
    l.x>=l.width/2&&l.x<=w-l.width/2&&l.y>=90&&l.y<=h-16&&
    document.elementFromPoint(l.x,l.y)===canvas&&hit(l)===l.cmd))
  if(scout)return scout
  const comparison=lessonGoal(s,a)
  if(comparison)return comparison
  const teaching=mealLesson(s,site(realm),a)
  if(teaching)return teaching
  if(scent)return scent
  const meal=earlyMealGoal(s,a)
  if(meal)return meal
  if(s.habitat==='home'&&a.load==='protein'&&s.issued===1&&s.larvae&&!s.stats.fed)
    return ['A meal for the larva','Press N to feed the larva after delivery. The older pupa needs no food.','feed']
  if(a.haul&&a.load==='sugar'&&!a.haul.loads&&!s.stats.delivered&&s.issued===1&&s.mode==='oak'&&!a.inside&&canBend(s,a))
    return ['Choose your route','Right-click a bend to guide this load. Finish the trip to teach a trail to your sister.']
  if(!a.auto&&canBend(s,a))return ['Carry it home','Right-click a detour or press Shift + WASD to skirt Red. H goes straight home.']
  if(a.task==='forage'&&(!a.auto||!s.stats.delivered))return ['On the trail',a.reason+
    (s.foods[a.source]?.taught?'. Your sisters already know this trail.':'. Bring a load home to teach your sisters the outward path.')]
  if(!s.stats.delivered&&a.load&&(a.task==='deposit'||a.job==='deposit')){
    const job=a.task==='deposit'?'Unloading ':'Bringing home '
    const next=a.afterDrop?.type==='dig'?'She’ll dig after this delivery.':
      a.haul?'She’ll repeat the trip if food remains.':'Press E to surface after delivery.'
    return [job+a.load,'She stores the load in the pantry. '+next]
  }
  if(!s.stats.delivered&&s.mode==='lean')return ['A lean summer','There’s a little sugar out west. Where will the next load come from?']
  if(!s.stats.delivered&&s.mode==='crossing')return ['At the crossing','Follow the sweet scent. Another colony is foraging near the slab.']
  if(scents&&!s.stats.delivered&&a.task==='idle'&&dist(a,s.home)<50&&s.foods[a.source]?.heavy)return ['Back at the entrance','Choose another savory scent for protein or a gold one for sugar.']
  const scentHint=scents&&habitatView(s)?.scentHint?.(s,a)
  if(scentHint)return scentHint
  if(!s.stats.delivered)return ['Find the first meal',matchMedia('(pointer:coarse)').matches?'Tap a gold scent to collect sugar. Drag to survey, pinch to zoom.':'Click gold for sugar or coral for protein. Walk with WASD and press E near food to bring back one load.']
  if(s.larvae&&!mealPortions(s))return ['Grow the next meal',feedCrop(s)?'Collect fruit to bring leaves for the fungus.':'Assign a Nurse in Workers, or leave a General on Auto. Open Lineage to see the garden.']
  if(s.history.won&&s.sugar>1)return ['Beyond the oak','Use Atlas to visit a daughter nest, send settlers or guard the gates. Menu → Missions tracks your campaign.']
  if(s.history.firsts.sister&&s.time-s.history.firsts.sister.time<30&&sisters().length===2&&s.habitat==='home'&&s.sugar>1)
    return ['Two workers',a.auto?'Both workers can forage on Auto. Press T to take over and explore.':
      'Your sister works on her own. Press T for Auto or scout for another food source.']
  if(s.contact&&!a.inside&&!s.rival.seen&&s.time-s.history.firsts.neighbor?.time<60)return ['Where do they live?','Shadow a rival east or pull back. A lone carrier is vulnerable.']
  if(s.mode==='lean'&&s.foods[0].amount===0&&!s.foods.some(f=>f.seen&&f.kind==='sugar'&&f.amount))return ['The peach is gone','Look south under the oak or east by the slab. Your colony needs more fruit.']
  if(s.sugar<=1)return ['Running on empty','Follow a sweet scent. Workers need sugar to stay alive.']
  const reserve=lastLoadGoal(s,a,inside,scents)
  if(reserve)return reserve
  const lesson=handoffGoal(s,a,inside)
  if(lesson&&s.firstTrip?.repeat)return mealScent.goal(s,a,scents)??lesson
  if(lesson?.[2]?.startsWith('teachFirst:')&&firstReturn(site(realm),Number(lesson[2].split(':')[1])))
    return ['Which path should she learn?','Open Brood to teach your outward path or use your return bend both ways.','stores']
  if(a.haul&&lesson?.[2]?.startsWith('teachFirst:'))return mealScent.goal(s,a,scents,true)??lesson
  if(lesson)return lesson
  if(!s.stats.fed&&s.lineage?.species==='fungus'&&s.larvae&&(s.protein||s.brood.some(b=>b.extra))){
    return ['Tend the brood',s.brood.some(b=>b.extra)?
      'Feed twice for a large sister. Open Brood to stop after one meal.':
      'One fungal serving and one protein feed a larva. Open Brood to raise a large sister.']
  }
  if(!s.stats.fed&&s.protein)return ['Tend the brood','Feed a larva in the nursery. The older pupa needs time alone.']
  if(!s.stats.fed&&s.mode==='oak'&&realm.active==='home'&&s.foods[1]?.amount&&s.foods[1].name==='Moth'){
    if(inside&&a.task==='idle')return ['A different appetite',
      (a.inside?'Press E to surface. ':'Press Tab to see the yard. ')+(scents?'Follow the savory scent northwest of home to feed a larva.':'Press Q for scents and find protein northwest of home.')]
    const tip=a.auto&&a.task==='forage'&&s.foods[a.source]?.kind==='sugar'
      ?'Auto is gathering sugar. Steer northwest of the nest to find protein one worker can carry.'
      :'Follow the savory scent northwest of the nest. One worker can carry that meal to the brood.'
    return ['A different appetite',tip]
  }
  if(!s.stats.fed)return ['A different appetite','Follow a savory scent for protein to feed the brood.']
  if(!s.rooms&&s.issued>=2){
    const trail=spareGoal(s,a)
    if(trail&&!eggWindow(s).working)return trail
  }
  if(s.rooms===1){
    const offer=shortenGoal(s,a)
    if(offer)return offer
  }
  const goal=lateObjective(s)
  if(goal)return goal
  if(s.rooms<4){const room=eggWindow(s);if(room.full)return [room.working?'Making room':'Make room',room.tip]}
  if(s.stats.fed&&canTeachTrip(s))
    return firstTripGoal(s,a,inside)
  if(sisters().length<2)return ['The first sister',s.rooms?'You made room for brood. Scout for a second fruit trail while the first pupa develops.':'A pupa is developing. Scout new food or start digging while you wait.']
  if(!s.contact)return ['Beyond the stones','Your sisters can keep a trail working. Explore the eastern slab or call help at a beetle.']
  if(s.rooms<4)return ['A foothold','Expand the nursery and defend access to food. Try a different trail if a rival interferes.']
  return ['Under the oak','Can this colony feed itself? Give your workers autonomy and watch the trails change.']
}
function hud(){
  const a=player()
  if(!a)return
  const view=unlocks(s,realm)
  // The deadline follows game time. Keep the focused button in place as
  // seconds change, and never cover a higher-priority alert or stop play.
  const opportunity=race.update(realm,view,speed,!modal&&!lens&&!editing&&!trial&&!s.over&&
    !s.incursion&&(reportPriority<5||performance.now()>=birthUntil),paused)
  if(opportunity){
    const link='site:'+opportunity.id
    if(reportKind!=='QUEEN RACE'||$('birth').querySelector('button')?.dataset.act!==link)
      report('QUEEN RACE',opportunity.body,link,'Atlas · B','map',2000,4)
    const span=$('birth').querySelector('span')
    if(span.firstChild.textContent!==opportunity.title)span.firstChild.textContent=opportunity.title
    if(span.lastChild.data!==opportunity.body)span.lastChild.data=opportunity.body
    birthUntil=performance.now()+2000
  }else if(reportKind==='QUEEN RACE')birthUntil=0
  teach(view)
  $('territory').hidden=!view.atlas
  $('mapTools').children[1].hidden=!view.workers&&follow
  const status=$('status')
  status.setAttribute('role',view.workers?'button':'status')
  status.tabIndex=view.workers?0:-1
  if(view.workers)status.dataset.act='inspect'
  else status.removeAttribute('data-act')
  drawPantry(realm,modal)
  html('territory',icon('map')+'Atlas')
  $('territory').classList.toggle('alert',realm.log.at(-1)!==atlasRead)
  html('time',clock(s.time))
  html('pause',icon(paused?'play':'pause'))
  const pauseLabel=paused?'Resume (Space)':'Pause (Space)'
  if($('pause').title!==pauseLabel)$('pause').title=pauseLabel
  html('speed',race.pace(speed)+'×')
  $('routeTitle').hidden=$('routeTools').hidden=!editing
  $('pauseLabel').hidden=!paused||!!modal||!!editing
  for(const id of ['dock','status'])$(id).hidden=!!editing
  if(editing){
    for(const id of ['goal','radar','trip','birth'])$(id).hidden=true
    return
  }
  $('radar').hidden=inside
  $('goal').hidden=false
  $('goal').classList.toggle('underground',inside)
  const link=atlasLink(s,a,inside)
  const habitat=!!(s.ecology&&!s.ecology.success&&view.atlas)
  $('goal').dataset.act=link?link.action:s.searchNest?'orders':habitat?'campaign':'journal'
  html('scene',icon(inside?'map':'eye')+'<span>'+(inside?'View yard':'View nest')+'</span>')
  const pause=reservePause(s,a)
  $('status').title=(pause?.why||a.reason)+(view.workers?' · Click to inspect':'')
  $('mapTools').children[1].classList.toggle('active',follow)
  // A changing balance must not steal keyboard focus or swallow a click
  // between pointerdown and pointerup. Keep each pantry button in place.
  const stores=$('stores')
  const balances=[
    ['sugar',s.sugar,gold],['protein',s.protein,coral],['brood',s.brood.length,cream],['workers',sisters().length,'#b8df99']
  ]
  if(!stores.childElementCount)stores.innerHTML=balances.map(([name,,color])=>
    button('stores',`<span style="color:${color}">${icon(name)}</span><span></span>`)).join('')
  balances.forEach(([name,n],i)=>{
    const item=stores.children[i],act=name==='workers'&&view.workers?'workers':'stores'
    if(item.dataset.act!==act)item.dataset.act=act
    const text=`${n}<small>${name==='sugar'?sugarLabel(s):name.toUpperCase()}</small>`
    if(item._html!==text)item.lastElementChild.innerHTML=item._html=text
  })
  const liveHandoff=!!$('handoff')?.isConnected
  $('trip').hidden=!inside||w<=900||performance.now()>tripUntil||liveHandoff&&!s.stats.lost
  if(s.firstClutch&&['FIRST WORKER · IN CONTROL','SUGAR STORED'].includes(reportKind)&&
    (a.task==='forage'||a.task==='waiting'||a.scentId!=null))birthUntil=0
  $('birth').hidden=performance.now()>birthUntil
  let [title,hint,goalAction]=objective(a)
  if(inside&&title==='Find the first meal'&&a.task==='idle'&&!a.load)
    hint=a.inside?(s.sugar>1&&s.larvae&&!s.protein?'Press E to surface. A savory scent leads to protein for the larva.':'Press E to surface and search for sugar.'):'Press Tab to see the yard again. '+(scents?'Click a gold scent for sugar.':'Press Q to show food scents.')
  const terrain=inside?null:terrainView(s)
  const local=terrain?.goal?.(s,a)
  if(local)[title,hint,goalAction]=local
  const pupa=s.brood.find(b=>b.stage==='pupa')
  const eta=pupa&&sisters().length===1?'<div class="eta">First sister in '+clock((1-pupa.progress)*240)+'<progress value="'+pupa.progress.toFixed(2)+'" max="1"></progress></div>':''
  const warning=terrain?.warning?.(s,a,view.orders)
  const danger=warning?'<div class="eta">'+warning+'</div>':exposed(a.x,a.y)&&s.heat>.4?'<div class="eta">Hot pavement. Seek the crack.</div>':''
  hint=goalText(hint)
  // The nursery already labels this pupa's countdown. Leave space for Visit queen.
  const nursery=nurseryReadout(s,clock,inside)
  const readout=(nursery??(inside?'':eta))+danger+
    (view.workers&&(!nursery||s.heat>.4)?'<div class="eta">'+cycle()+'</div>':'')
  if(link){
    html('goal',link.card(icon))
  }else if(liveHandoff&&title==='Two workers'){
    $('goal').dataset.act='stores'
    const control=a.auto?'T to take over '+statusName(a)+'.':'T for Auto, or lead '+statusName(a)+' yourself.'
    html('goal','<small>BROOD '+icon('brood')+'</small><span>'+control+'</span>'+readout)
  }else{
    if(goalAction)$('goal').dataset.act=goalAction
    const label=goalAction==='feed'?(a.haul?.feedOnce?'SKIP MEAL':'FEED · N')+icon('feed'):
      goalAction==='help'?(soloLift(a)?'BACKTRACK · C ':s.liftCall?.caller===a.id?'CANCEL CALL · C ':'CALL · C ')+icon('help'):
      goalAction==='auto'?'AUTO · T '+icon('auto'):
      goalAction==='dig'?(a.haul?.digOnce?'SKIP DIG · K':'DIG · K')+icon('dig'):
      goalAction?.startsWith('splitFruit:')?'TEACH &amp; DIG '+icon('dig'):
      goalAction?.startsWith('cutFruit:')?'COMPARE TRAILS '+icon('map'):
      goalAction?.startsWith('trialFruit:')?'REPEAT · '+statusName(a).toUpperCase()+' '+icon('order'):
      goalAction?.startsWith('teachMeals:')?'TEACH STOP '+icon('feed'):
      goalAction?.startsWith('compareLesson:')?'COMPARE TRAILS '+icon('map'):
      goalAction?.startsWith('swapRuns:')?(goalAction.endsWith(':undo')?'UNDO SWAP ':'SWAP RUNS ')+icon('order'):
      goalAction?.startsWith('opening:bring-')?'REPEAT HERE '+icon('order'):
      goalAction?.startsWith('opening:early-')?'SCOUT · 2 MIN '+icon('map'):
      goalAction==='opening:end'?'END SHIFT '+icon('close'):
      goalAction?.startsWith('returnDig:')?'RETURN EMPTY '+icon('dig'):
      goalAction?.startsWith('passMoth:')?'01 SEEKS SUGAR '+icon('scent'):
      goalAction?.startsWith('teachTurn:')?'TEACH &amp; TURN NW '+icon('scent'):
      goalAction?.startsWith('mealScent:')?'FOLLOW NORTHWEST '+icon('scent'):
      goalAction?.startsWith('take:')?'TAKE OVER · T '+icon('ant'):
      goalAction?.startsWith('pickupOnce:')?'TAKE ONE · E '+icon('ant'):
      goalAction?.startsWith('teachFirst:')?'TEACH ROUTE '+icon('order'):
      goalAction==='distress'?'OPEN ALERTS '+icon('journal'):
      goalAction==='groupPanel'?'FIELD PARTY · P '+icon('workers'):
      goalAction==='reviewRelay'?'RELAY · ORDERS '+icon('order'):
      goalAction==='orders'?'FORAGING ORDERS '+icon('order'):goalAction==='stores'?'BROOD '+icon('brood'):s.searchNest?'NEST SEARCH · ORDERS '+icon('order'):habitat?'HABITAT ORDERS '+icon('map'):'FIELD JOURNAL '+icon('journal')
    html('goal','<small>'+label+'</small><b>'+title+'</b><span>'+hint+'</span>'+readout)
  }
  const task=a.task==='deposit'?'Unloading':pause?pause.label:a.errand==='marker'&&a.auto&&a.task==='idle'?'Renewing trail':a.task==='tunnel'?({feed:'To nursery',dig:'To dig site',deposit:'To pantry',exit:'To exit',visit:'To queen'}[a.job]||'Tunnel'):cap(a.task)
  const patch=a.haul&&s.foods[a.haul.source]
  html('status',icon('ant')+'<div><small>'+(!follow?'OBSERVING':a.grip?'PAIRED HAUL':a.inspecting?'NEST SEARCH':a.haul?'REPEAT · '+a.haul.loads+' STORED':a.auto?'AUTO · '+cap(a.role||'general').toUpperCase():'IN CONTROL')+'</small><b>'+statusName(a)+frameLabel(a)+'</b><span class="detail">'+(patch?.seen?patch.name+' · ':'')+task+(a.nextJob?' → '+a.nextJob:'')+(a.load?' · '+a.load:'')+(a.progress>0?' · '+Math.round(a.progress*100)+'%':'')+'</span></div>')
  const pick=inside?['exit','Surface','exit','E']:['home','Nest','home','H']
  const mealLabel=a.haul?.feedOnce?(s.larvae?'Skip feed':'Skip check'):a.haul&&a.load==='protein'&&s.larvae&&mealPortions(s)?'Feed once':'Feed'
  const actions=[pick,...(inside?[['feed',mealLabel,'feed','N'],['dig',a.haul?.digOnce?'Skip dig':'Dig','dig','K']]:[['survey',survey?'Drive':'Survey','map','V'],['scents','Scents','scent','Q']]),['orders','Orders','order','O'],['auto',a.grip?'Let go':a.inspecting?'Recall':a.haul?'End repeat':a.auto?'Take over':'Auto','auto','A'],inside?['visit','Queen','eye','G']:soloLift(a)?['help','Backtrack','retreat','C']:['help',s.liftCall?.caller===a.id?'Cancel call':'Call','help','C'],['cancel','Stop','cancel','Z']]
  if(!inside&&(goalAction==='feed'||a.haul?.digOnce&&a.load==='protein')&&s.issued<=2)actions.splice(1,0,['feed',mealLabel,'feed','N'])
  if(!inside&&(firstDigRun(s,a)||a.haul?.digOnce)&&s.sugar>0)
    actions.splice(3,0,['dig',a.haul.digOnce?'Skip dig':'Dig after trip','dig','K'])
  const visibleActions=actions.filter(([action])=>{
    if(action==='orders')return view.orders
    if(action==='auto')return a.grip||view.workers||a.auto||a.inspecting
    if(action==='help')return soloLift(a)||view.workers&&sisters().length>1
    return true
  })
  html('dock',visibleActions.map(([action,title,glyph,key],i)=>button(action,title,glyph,i===0?'primary':((action==='scents'&&scents)||(action==='auto'&&a.auto)||(action==='survey'&&survey))?'active':'',action==='auto'?'T':key)).join(''))
  if(performance.now()>toastEnd||follow&&$('toast').textContent.startsWith('Observing · '))htmlToastClear()
}
function htmlToastClear(){toastEnd=0;if($('toast').textContent)$('toast').textContent=''}
let inspectId, editing
function openRoute(id,points,gather=false,draft,repeat=false){
  const food=s.foods.find(f=>f.id===id)
  if(!food?.seen||!food.amount)return
  editing={food,gather,draft,repeat,alternative:draft?null:terrainView(s)?.route?.(s,food),points:points?.slice()??food.planned?.points.slice()??[],previous:{zoom,cam,follow,survey}}
  cam={x:(s.home.x+food.x)/2,y:(s.home.y+food.y)/2}
  const planner=activeViews(s).find(v=>v.plan?.(s,food))
  if(planner){
    editing.planner=planner
    cam=planner.center?.(s,food,editing.points)??cam
  }
  zoom=editing.alternative?.fit(w,h)??Math.min(1.4,(w-200)/(Math.abs(s.home.x-food.x)+310),(h-200)/(Math.abs(s.home.y-food.y)+310))
  follow=false;survey=true;keys.clear();htmlToastClear()
  if(draft?.scoutPath){
    const points=draft.current.path.concat(s.home,food)
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y)
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys)
    zoom=Math.min(zoom,(w-140)/(r-l+40),Math.max(140,h-355)/(b-t+40))
    cam={x:(l+r)/2,y:(t+b)/2-45/zoom}
  }
  updateRoute()
}
function updateRoute(){
  const {food,points}=editing
  const plan=editing.plan=planRoute(s,food,points)
  const details=plan.path.length?'~'+Math.ceil(plan.seconds)+'s round trip'+(plan.hot?' · Hot surface':'')+(plan.mud?' · Slow mud':'')+(plan.risk?' · Rival nearby':'')+(habitatView(s)?.routeWarning?.(s,plan.path)||''):'Unreachable waypoint'
  const alt=editing.alternative
  const title=alt?.title??'TRAIL PLANNING'
  const tip=alt?.tip??'Click up to eight bends from nest to food. WASD pans. Workers take this path on future trips.'
  html('routeTitle','<small>'+title+' · PAUSED</small><b>'+food.name+' · '+details+'</b><span>'+tip+'</span>')
  const preview=editing.planner?.forecast?.(s,food,plan,editing.gather,editing.repeat)
  if(preview)html('routeTitle','<small>'+editing.planner.name+' · PAUSED</small><b>'+preview.detail+'</b><span>'+preview.tip+'</span>')
  const duration=path=>{
    const p=planRoute(s,food,path)
    return ' · '+(preview?.duration?.(p)??p.seconds)+'s'
  }
  if(editing.draft){
    const d=editing.draft
    if(d.scoutPath)html('routeTitle','<small>COMPARE TRAILS · PAUSED</small><b>'+food.name+' · '+details+
      '</b><span>Violet dots show her current trip, about '+d.current.seconds+'s. Set trail changes future trips for everyone. Cancel keeps her walk.</span>')
    else html('routeTitle','<small>TEACH A DETOUR · PAUSED</small><b>'+food.name+' · '+details+
      '</b><span>Purple · '+(d.marked?'marked trail':'direct')+' ~'+d.current.seconds+'s. Set trail sends future carriers both ways. Red can move.</span>')
  }
  html('routeTools',button('undo','Undo')+button('resetpath','Direct'+(alt?duration([]):''))+
    (alt?button(alt.action,alt.label+duration(alt.points)):'')+
    (editing.gather?'':button('release','Let ants choose'))+button('discard','Cancel')+
    button('apply',editing.gather?(editing.repeat?'Repeat':'Gather'):'Set trail',null,'primary'))
}
function finishRoute(type){
  if(!editing)return
  if(type==='apply'&&!editing.plan.path.length)return
  if(type!=='discard'){
    forgetBend(s,editing.food)
    send('trail',{id:editing.food.id,points:type==='release'?null:editing.points})
  }
  ;({zoom,cam,follow,survey}=editing.previous)
  const gather=editing.gather&&type==='apply',id=editing.food.id,repeat=editing.repeat
  editing=null;keys.clear()
  if(gather)act(repeat?'repeat':'food',{id})
}

const row=(text,action)=>'<div class="list"><span>'+text+'</span>'+action+'</div>'
function openPanel(name,interruption=false){
  if(s.over&&!(name==='memory'&&interruption?.road)&&!['end','archive','place','chooseLand','turns'].includes(name))return
  if(lens)toggleLens()
  if(name==='end')sound('pause')
  if(!modal)previousFocus=document.activeElement
  keys.clear()
  const keepStanding=modal==='orders'&&$('standing')?.open
  modal=name
  nextBackdropPaint=0
  const a=s.ants.find(a=>a.id===inspectId)||player()
  let title,body
  const view=unlocks(s,realm)
  study?.panel(s,name,a)
  const btn=button
  switch(name){
    case 'scentList':
      title='Food in view'
      body=foodMenu(interruption,player())+forkMenu(choice(s,player(),scents,$('goal').dataset.act),button)
      break
    case 'turns':
      title='Turning points'
      body=turnsHTML()
      break
    case 'campaign':
      title='Colony atlas'
      if(!atlasView(realm,view).nodes.some(n=>n.id===selected))selected=realm.active
      body=expeditionHTML(realm,selected,notice,terrainView(s)?.goal?.(s,player())??objective(player()),!!departure(realm),{...view,compare:interruption?.compare})
      notice='';atlasRead=realm.log.at(-1)
      break
    case 'chooseLand':
      title='A yard in Fair Oaks'
      body=startMapHTML()
      break
    case 'place':
      title='Lower American River'
      body=placeHTML(chosen)
      break
    case 'archive':
      title='Lineage archives'
      body=archiveHTML()
      break
    case 'memory':
      title='Trail memories'
      body=traceHTML(realm,selected,interruption?.inspected)
      break
    case 'missions':
      title='The campaign'
      body=missionsHTML(realm)
      break
    case 'lineages':
      title='Your lineage'
      body=bloodlineHTML(realm)
      break
    case 'encounter':
      title='A change of scent'
      body=(notice?'<p class="notice">'+notice+'</p>':'')+crossingHTML(realm,realm.encounters?.[meetingIndex])+btn('lineages','Family tree')
      break
    case 'steward':{
      const from=site(realm),to=site(realm,selected)
      title='Back '+to.name+'?'
      body='<p>Take charge of '+to.name+' and let '+from.name+' govern itself. Its workers continue foraging and choosing local successors. Its relief orders and supply lines close, including active routes through it. Other managed nests stay yours.</p>'+relayNotice(realm,from,true)+
        '<p>No sugar changes hands.'+flightTerms(realm,to)+flightTerms(realm,from)+' You can later return by exchanging stewardship again or send a reunion party for 12 sugar along an open supply route.'+careOnReturn(from)+'</p>'+
        releaseAdvice(realm,from)+btn('steward:'+selected,'Leave '+from.name+' to its workers','workers','primary')+btn('site:'+selected,'Keep control')
      break
    }
    case 'branch':{
      const nest=site(realm,selected),here=nest===site(realm),route=releaseDestination(realm,nest)
      title='Release '+nest.name+'?'
      if(here&&(!route||route.blocked)){
        body='<p>'+(route?.blocked||'No managed home to return to')+'</p>'+btn('campaign','Keep control')
        break
      }
      const destination=here?'You return to '+route.home.name+'.':
        'You stay at '+site(realm).name+'.'+(selected==='home'?' This releases your original nest.':'')
      body='<p><strong>'+destination+'</strong> '+nest.name+' will govern itself and can found independent nests nearby.'+flightTerms(realm,nest)+' Pledges and relief orders end. Convoys can lose their route. Flight settings stay in place.</p>'+
        '<p>You can switch which branch you lead for free. To lead both again, send 12 sugar along an open supply route.'+careOnReturn(nest)+' You can also trade for protein or invite a son at succession if their flights overlap. If all your colonies fall, surviving kin will take you in.</p>'+
        releaseRisk(realm,nest)+relayNotice(realm,nest,true)+releaseAdvice(realm,nest)+
        btn(here?'releaseHere:'+selected:'split:'+selected,'Grant independence to '+nest.name)+btn('campaign','Keep control')
      break
    }
    case 'notes':
      title='Field notes'
      body=notesHTML(s,realm)
      break
    case 'journal':
      title='Field journal'
      body=btn('notes','Field notes · '+noteCount(s)+'/6'+(realm.observations?' · '+Object.keys(realm.observations).length+' regional':''),'guide')+'<p>'+objective(player()).join('. ')+'</p><strong>'+cycle()+'</strong>'+trendsHTML(s)+journalHTML(s)+'<h2>Along the trail</h2>'+s.events.slice(-12).reverse().map(e=>row(e.text,clock(e.time))).join('')
      break
    case 'groupPanel':
      title='Field party'
      body=reclaimHTML(realm,site(realm))+groupHTML(s,raidFor(realm))
      break
    case 'orders':{
      title='Foraging orders'
      const forecastText=sisters().length>=8&&!s.history.won?' · '+forecast(s,sisters().length):''
      const policies=openingHTML(s)+searchHTML(s)+(view.workers||s.recruit?recruitHTML(s):'')+huntHTML(s)
      const standing=standingOrders(s,btn,policies,keepStanding||trial?.id==='move'||!!s.searchNest)
      const d=taughtReturn(site(realm))
      body=(d?row(d.title,btn('detour','Teach this detour','order')):'')+ordersHTML(s,btn,view,realm)+
        '<div class="orderReport"><strong>'+cycle()+'</strong>'+forecastText+
        (view.rival||s.group||s.gateWatch||raidFor(realm)?btn('groupPanel','Field party · P','workers'):'')+'</div>'+
        (habitatView(s)?.orders?.(s)||'')+trafficHTML(s)+standing
      break
    }
    case 'compareLesson':
      title='Which way for Worker 02?'
      body=lessonPanel(s)
      break
    case 'stores':
      title='Inside the nest'
      body=row('Sugar · worker energy and excavation',s.sugar)+row('Protein · larval food',s.protein)+row('Loads in transit',sisters().filter(a=>a.load).length)+row('Workers and brood',sisters().length+s.brood.length+' / '+s.capacity)+
        sugarHTML(s)+firstTripHTML(s,site(realm))+nurseryHTML(s,row)+btn('home','Return to nest','home')
      break
    case 'distress':
      title='Colony alerts'
      body=interruption?.pantries?pantryHTML(realm,notice,interruption.target)+
        (distressQueue(realm,true).length?distressHTML(realm,'',true):''):distressHTML(realm,notice,!!trial)
      notice=''
      break
    case 'welcome':
      title='Invite sisters'
      body=welcomeHTML(realm,notice)
      notice=''
      break
    case 'workers':
      title='The colony'
      body=(realm.unlocked?btn('welcome','Invite sisters'):'')+cohortHTML(s)+colonyHTML(s,button,row)
      break
    case 'inspect':
      title=statusName(a)
      body=inspectorHTML(s,a,button,row,mealButton(realm,a))+cohortHTML(s,a)
      break
    case 'end':case 'restart':
      title=name==='end'?'The last worker':'Begin again?'
      body=(view.summer?btn('archive','Lineage archives')+btn('place','Fair Oaks & Lake Natoma','map')+seasonsHTML(s,btn)+restartHTML(chosen):
        '<p>Starting over replaces this autosave.</p>'+btn('retry','Same yard','auto','primary')+btn('showAll','Show everything'))+(name==='end'?trendsHTML(s)+journalHTML(s):'')
      if(name==='end'){
        const replays=roadReplays(realm)
        if(replays)body='<section class="ending"><h2>The living road</h2>'+replays+'</section>'+body
      }
      break
    default:
      title='Ants of Earth'
      body='<p>'+(placeName(realm.seed)||'Fair Oaks, California')+' · '+placeDescription(s.mode)+'</p><div class="row">'+btn('close','Resume','play','primary')+
        (view.atlas?btn('campaign','Atlas · B','map'):'')+
        (view.summer?btn('missions','Missions')+btn('lineages','Lineage')+btn('archive','Lineage archives'):'')+
        (view.frontier?btn('frontier','Shared frontier'):'')+btn('journal','Journal','journal')+
        (view.workers?btn('notes','Field notes','guide')+btn('lens','Macro view · M','eye'):'')+btn('sound',muted?'Enable audio':'Mute','sound')+'</div>'+
        '<footer>'+btn('showAll',view.all?'Show earned tools only':'Show everything')+(stale?btn('reload','Reload saved colony'):btn('save','Save here'))+btn('restart','Restart…')+'</footer><p class="detail">'+(stale?'Another tab changed this save. Saving here is disabled.':'Auto-saves locally when browser storage is available.')+' Seed '+s.seed+'</p>'+
        studyHTML(btn)+
        '<details><summary>Controls and field guide</summary><p>Shortcuts unlock with their tools. Show everything enables them immediately.</p><h2>Walk the trail</h2><p>Click to move. On touchscreens drag to survey, pinch to zoom and tap Follow to return. Click a scent or food source to repeat safe solo trips until it runs out. Click it again to finish this trip, or press T to take control. Shift-click for one trip. Hold WASD to steer. While carrying food, right-click a waypoint or press Shift + a WASD direction to detour and continue home. H cancels the detour. Bring a detour home to compare it in Orders and teach it both ways. Drag with the middle mouse button to survey. V fits the whole yard. Zoom with the wheel and pan with WASD. Press V or F to restore your zoom and follow again. Click a worker to inspect her. Press E near a food source to collect. Survey reveals routes, threats and heat. Tab swaps views without moving a worker.</p>'+
        '<p>Gold scents lead to sugar. Coral scents lead to protein. A beetle takes two workers or one large sister. Call a free sister when you reach it. Click a red-ringed rival to shadow her. Get too close and the smaller group retreats. Ties scatter both sides.</p>'+
        '<h2>At the nest</h2><p>Loads go into storage automatically. Click a chamber to visit, feed or dig. Press K in the yard or nest to dig. A carrier unloads first. Watch the nursery for new workers. In Orders, choose Repeat or Once under Send me. Use Finish trip to end a repeat after the current load. Send colony focuses free carriers there until you restore balance. The map icon edits a trail. In Brood you can give your first sister a single trip or a route you’ve already repeated. She’ll choose her own work if you leave it open.</p>'+
        '<p><strong>Y</strong> list food in view · <strong>Space</strong> pause · <strong>X</strong> speed · <strong>F</strong> follow · <strong>V</strong> survey · <strong>H</strong> nest · <strong>E</strong> exit · <strong>R</strong> retreat · <strong>Esc</strong> menu</p></details>'
  }
  if(trial){
    const bar='<div class="turnbar">'+btn('tryTurn:'+trial.id,'Rewind')+btn('turns','Other stories')+btn('returnHome','Return to my colony',null,'primary')+'</div>'
    if(['menu','end','restart'].includes(name)){
      title=trial.title
      body='<p>'+trial.story+'</p><p>'+(trial.result||'Try your plan, then press Play. Your own colony is safe. This story does not save.')+'</p>'+bar+(s.over?'':btn('close','Back to the field'))
    }else if(name===trial.panel&&!notice&&!trial.result)body='<small>TURNING POINT · '+trial.title+'</small><p>'+trial.story+' Time is paused. Press Play after choosing.</p>'+body
    else if(name==='turns')body=bar+body
  }else if(name==='menu'&&view.summer&&supported())body=btn('turns','Turning points · try a decision','journal')+body
  $('panel').classList.toggle('campaign',name==='campaign')
  $('panel').classList.toggle('wide',name==='orders'||name==='chooseLand')
  if(!s.over&&name!=='distress')body=panelDistress(realm)+body
  drawDistress(realm,name,!!(editing||s.over))
  const stamp=name==='memory'?site(realm,selected).name.toUpperCase()+' · RECORDED JOURNEYS':['campaign','missions','lineages','distress','encounter','branch','steward'].includes(name)
    ?'CAMPAIGN TIME · '+(realm.time>=3600?Math.floor(realm.time/3600)+'h '+clock(realm.time%3600):clock(realm.time))
    :site(realm).name.toUpperCase()+' · NEST AGE '+clock(s.time)
  $('panel').innerHTML=(name==='end'||name==='menu'&&!view.all?'':btn('close','','close','close'))+'<small>'+stamp+'</small><h1 id="panel-title">'+title+'</h1>'+body
  $('panel').querySelector('button.close')?.setAttribute('aria-label','Close')
  if(name==='end')$('panel').insertAdjacentHTML('beforeend',studyHTML(btn))
  if(trial)$('panel').querySelectorAll('[data-act="frontier"],[data-act="sharedFlight"],[data-act="archive"]').forEach(el=>el.remove())
  $('shade').hidden=false;$('panel').scrollTop=0
  if(name==='memory')mountTrace($('panel'),realm,selected,interruption)
  if(name==='orders')bindAtlas(s)
  if(name==='chooseLand')bindLand((seed,mode)=>start(seed,false,mode))
  if(name==='campaign'&&$('earth'))drawEarth($('earth'),atlasView(realm,view),selected,id=>action('site:'+id),followAt,id=>action('pacific:'+id),(id,journey)=>{selected=id;openPanel('memory',{journey})})
  $('panel').querySelector('button')?.focus({preventScroll:true})
}
function closePanel(){
  if(s.over)return openPanel('end')
  if(modal){
    modal='';$('shade').hidden=true
    previousFocus?.focus({preventScroll:true})
  }
}
function followAt(place,id,draft){
  if(!visit(realm,place))return
  closePanel()
  inhabit()
  if(draft?.crossing){
    const a=s.ants.find(a=>a.id===id&&!a.rival)
    if(!a||a.load)return toast('Choose a worker with free jaws')
    act('follow',{id})
    if(draft.points){
      act('trail',{id:draft.id,points:draft.points})
      act('food',{id:draft.id})
    }else act('move',draft.point)
    cam={x:a.x,y:a.y}
    save()
    return
  }
  if(draft?.scout){
    const scout=s.ants.find(a=>!a.rival&&a.id===id)
    if(!scout||scout.load||scout.inside)return toast('Choose a free surface worker')
    act('follow',{id})
    act('move',draft.scout)
    save()
    return
  }
  if(draft){openRoute(draft.id,draft.points,!!draft.repeat,undefined,!!draft.repeat);return}
  if(id!=null&&s.ants.some(a=>!a.rival&&a.id===id)){
    act('follow',{id})
    cam={x:player().x,y:player().y}
    toast('Following Worker '+player().number+' · T for control')
    save()
  }
}
function shortcut(key,args){
  const a=player()
  if(!a)return
  const hint=lockedHint(s,realm,key,a,{returning:!follow||survey,backtrack:soloLift(a)})
  if(hint)return toast(hint)
  if(key==='inspect'&&args)return action('inspect:'+args.id)
  action(key)
}
function action(key){
  if(key==='campaign'&&!modal&&race.destination)key='site:'+race.destination
  if(key.startsWith('study:')){
    studyControl(key.split(':')[1],s)
    return openPanel(s.over?'end':'menu')
  }
  if(key==='showAll'){
    realm.showEverything=!unlocks(s,realm).all
    save()
    return openPanel(modal)
  }
  if(!$('birth').hidden&&$('birth').querySelector('button')?.dataset.act===key)birthUntil=0
  const link=s&&atlasLink(s,player(),inside)
  if(link&&key===link.action){
    selected=realm.active
    openPanel('campaign')
    return link.enter($('earth'),player())
  }
  if(key==='returnHome')return returnHome()
  if(key==='turns'&&supported())return openPanel('turns')
  if(key.startsWith('tryTurn:'))return tryTurn(key.split(':')[1])
  if(trial&&['restore','restart','retry','archive','save','frontier','sharedFlight','season','settleHere','established','place','chooseLand'].includes(key.split(':')[0]))return openPanel('menu')
  if(s.over&&!['roadReplay','place','chooseLand','settleHere','archive','restore','close','retry','established','species','season'].includes(key.split(':')[0]))return
  const [type,arg]=key.split(':'),id=Number(arg)
  if(type==='yardFood'){
    if(modal!=='scentList'||!$('panel').querySelector('[data-act="'+key+'"]'))return
    const f=s.foods[id]
    closePanel()
    if(!f||!visible(f)||!f.seen&&!scents)return toast('Look for a fresh scent.')
    return selectFood(id,key.endsWith(':repeat'))
  }
  if(realm.journey){
    if(type==='flyToggle')paused=!paused
    if(type==='flySpeed')speed=speed===1?2:speed===2?4:1
    if(type==='flyOver'&&[0,3].includes(id)&&!site(realm,realm.journey.to).sim?.incubation)realm.journey.scout=id
    if(type==='flySkip'){leaveJourney(realm);keys.clear();save()}
    return
  }
  if(type==='guideFound'){
    notice=leadFlight(realm,selected,id)
    if(!realm.journey)return openPanel('campaign')
    closePanel();keys.clear();survey=false;follow=true
    speed=1
    if(!trial)paused=false
    save()
    return
  }
  const screen=mechanicScreen(type)
  if(screen){closePanel();keys.clear();return screen(realm,{save,paused:()=>paused,speed:()=>speed,action,interrupted:()=>!!modal||!!s.over},arg)}
  if(editing){
    if(type===editing.alternative?.action)editing.points=editing.alternative.points.slice()
    if(type==='undo')editing.points.pop()
    if(type==='resetpath')editing.points=[]
    if(['apply','release','discard'].includes(type))finishRoute(type)
    if(editing)updateRoute()
    return
  }
  const field=habitatView(s)?.fieldOrder?.(s,type)
  if(field){
    if(field.action)return action(field.action)
    if(field.run){
      const message=field.run(realm,s,arg,selectFood,act,order)
      if(message)toast(message)
    }else if(field.look){
      changeScene(false);follow=false;survey=true
      cam={...field.look};zoom=1
    }else if(field.focus!=null)act('assign',{id:field.focus})
    save()
    return
  }
  if(type==='flyPass'&&modal==='campaign'&&selected==='house'){
    notice=launch(realm,selected,2,true)
    save()
    openPanel('campaign')
    return
  }
  if(type==='joinScout'){
    if(modal)closePanel()
    act(type,{id,partner:Number(key.split(':')[2])})
    save()
    return
  }
  if(type==='opening'){
    const result=openingOrder(s,arg,command)
    if(arg.startsWith('track-self-')&&s.track?.mission?.direct||
       arg.startsWith('track-watch-')&&s.track?.lookout?.exits||
       arg.startsWith('track-tail-')&&player()?.task==='shadow'){
      keys.clear()
      leaveOverview();follow=true;survey=false
      changeScene(false)
    }
    save()
    if(modal)closePanel()
    if(result)toast(result)
    return
  }
  if(type==='blockade'){
    if(!site(realm,arg)?.sim?.reclaim||!visit(realm,arg))return toast('The crossing is over')
    closePanel()
    if(site(realm).sim!==s)inhabit()
    toast(blockade(s))
    if(s.reclaim.pending||s.group?.blockade){
      changeScene(false)
      survey=true;follow=false;zoom=Math.min(zoom,1)
      cam={...s.reclaim.crossing}
    }
    save()
    return
  }
  if(type==='lastShift'){
    const [,,from,worker]=key.split(':')
    notice=order(realm,type,arg,{from,id:Number(worker)})
    save();openPanel('distress');return
  }
  if(type==='digRoom'&&visit(realm,arg)){
    closePanel()
    if(site(realm).sim!==s)inhabit()
    act('dig')
    speed=1
    save()
    return
  }
  if(type==='backNursery'){
    notice=order(realm,type,arg,key.split(':')[2])
    save()
    openPanel(modal==='campaign'?'campaign':'distress')
    return
  }
  if(type==='feedBrood'||type==='sweepBrood'){
    notice=order(realm,type,arg,key.split(':')[2])
    save();openPanel('distress');return
  }
  if(type==='relief'){
    notice=addRelief(realm,...key.split(':').slice(1))
    save();openPanel('distress')
    return
  }
  if(type==='pantries'){
    notice=arg?pantryOrder(realm,key):''
    if(arg)save()
    openPanel('distress',{pantries:true,target:key.split(':')[2]})
    return
  }
  if(type==='distress'){notice='';openPanel('distress');return}
  if(type==='inspectSite'){selected=arg;notice='';openPanel('campaign',{compare:true});return}
  if(type==='post'||type==='dam'||type==='shelter'){
    const result=respond(realm,type,arg)
    save()
    if(modal){notice=result;openPanel('distress')}
    else toast(result)
    return
  }
  if(type==='settleHere'){
    const p=placeStart(arg)
    if(p)return start(p.seed,false,p.mode)
    return
  }
  if(type==='restore'){
    if(canWrite()&&restoreRun(arg,snapshot()))start(42,true)
    else toast('Could not restore · current colony unchanged')
    return
  }
  if(type==='sharedFlight'||type==='frontier'){if(!unlocks(s,realm).frontier)return;keys.clear();openFrontier(undefined,veterans(realm),departure(realm));return}
  if(type==='established'){start(42,false,'oak',true);openPanel('campaign');return}
  if(type==='species'){
    chosen=arg
    const scroll=$('panel').scrollTop
    openPanel(s.over?'end':'restart');$('panel').scrollTop=scroll;return
  }
  if(type==='group'){
    const result=groupOrder(s,arg,raidFor(realm))
    if(reportKind==='FIELD PARTY')birthUntil=0
    save()
    if(arg.startsWith('size-')||arg.startsWith('watch-'))openPanel('groupPanel')
    else closePanel()
    toast(result)
    return
  }
  if(type==='path'){toast(choosePath(realm,arg));save();openPanel('missions');return}
  if(type==='ending'){const top=arg.startsWith('cut-')?$('panel').scrollTop:0;toast(endingOrder(realm,arg));save();openPanel('missions');$('panel').scrollTop=top;return}
  if(type==='harvest'){
    notice=harvestOrder(realm,arg)
    save()
    openPanel('welcome')
    return
  }
  if(type==='invite'){
    notice=inviteSisters(realm,Number(arg),key.split(':')[2])
    save()
    openPanel('welcome')
    return
  }
  if(type==='succession'){
    toast(cohortOrder(s,arg))
    save()
    openPanel('workers')
    return
  }
  if(type==='queen'){
    const top=$('panel').scrollTop
    toast(queenOrder(realm,arg))
    save();openPanel('lineages');$('panel').scrollTop=top
    return
  }
  if(type==='drag'){
    const old=s.drag
    const started=send('drag',{key:arg})
    if(started){
      closePanel()
      if(!old&&s.drag)act('follow',{id:s.drag.ids[0]})
    }else openPanel('orders')
    save()
    return
  }
  if(type==='resettle'){
    const top=$('panel').scrollTop,old=s.searchNest
    const message=resettleOrder(s,arg,walkSurface)
    if(!old&&s.searchNest){
      closePanel()
      act('follow',{id:s.searchNest.ids[0]})
    }else{
      openPanel('orders')
      $('panel').scrollTop=top
    }
    save()
    toast(message)
    return
  }
  if(type==='reviewRelay'){
    openPanel('orders')
    if($('relayReport')){
      $('standing').open=true
      $('relayReport').scrollIntoView({block:'center'})
    }
    return
  }
  if(type==='satellite'){
    const top=$('panel').scrollTop
    toast(satelliteOrder(s,arg))
    save();openPanel('orders');$('panel').scrollTop=top
    return
  }
  if(type==='hunt'){
    const top=$('panel').scrollTop
    toast(huntOrder(s,arg))
    save();openPanel('orders');$('panel').scrollTop=top
    return
  }
  if(type==='search'){
    const top=$('panel').scrollTop
    toast(searchOrder(s,arg))
    save();openPanel('orders');$('panel').scrollTop=top
    return
  }
  if(type==='recruit'){
    const top=$('panel').scrollTop
    toast(recruitOrder(s,arg))
    save()
    openPanel('orders')
    $('panel').scrollTop=top
    return
  }
  if(type==='mealMemory'&&modal==='inspect'){
    const link=mealMemory(realm,s.ants.find(a=>!a.rival&&a.id===id))
    if(!link)return toast('This return is no longer in the field record')
    selected=link.site
    openPanel('memory',{journey:link.journey,inspected:id})
    return
  }
  if(type==='recallFall'){
    const n=site(realm,arg),seed=Number(key.split(':')[2])
    const trip=n?.memories?.findLast(t=>t.seed===seed&&t.path.length)
    if(!trip)return toast('The trail is no longer in the field record')
    const journey=replayList(n).findIndex(t=>t.seed===seed&&t.end===trip.end&&t.worker===trip.worker)
    if(journey<0)return
    selected=arg
    openPanel('memory',{journey})
    return
  }
  if(type==='oldTrail'&&modal==='memory'){
    const n=site(realm,selected)
    const r=replayList(n)[id],draft=retrace(n,r)??reviewLoss(n,r)
    const gather=key.endsWith(':gather')&&n.id===realm.active&&!!draft?.water?.worker
    if(!draft?.points||!visit(realm,n.id))return
    closePanel()
    if(s!==n.sim)inhabit()
    openRoute(draft.id,draft.points,gather)
    return
  }
  if(type==='roadReplay'&&['missions','end'].includes(modal)){
    const n=site(realm,arg),role=key.split(':')[2]
    if(!n||!realm.finale?.roadBook)return
    const journey=replayList(n).findIndex(r=>r.roadReturn?.run===realm.finale.road&&r.roadReturn.role===role)
    if(journey<0)return toast('The trail is no longer in the field record')
    selected=n.id
    openPanel('memory',{journey,road:true})
    $('panel').querySelector('.trace-book select')?.focus()
    return
  }
  if(type==='replayBreak'){selected=arg;openPanel('memory',true);return}
  if(type==='watchMarker'){
    const worker=Number(key.split(':')[2])
    if(activeMarker(realm,site(realm,arg),worker))followAt(arg,worker)
    return
  }
  if(type==='markerSettings'&&modal==='campaign'){
    const row=$('flood-'+arg)
    row?.scrollIntoView({block:'center'})
    $('panel').querySelector('[data-act="markers:'+arg+':0"]')?.focus({preventScroll:true})
    return
  }
  if(type==='packer'||type==='watchScout'){followAt(arg,Number(key.split(':')[2]));return}
  if(type==='markers'){notice=markerOrder(realm,arg,Number(key.split(':')[2]));save();openPanel('campaign');return}
  if(type==='pledge'){notice=pledgeOrder(realm,arg,Number(key.split(':')[2]));save();openPanel('campaign');return}
  if(type==='climate'){notice=seasonOrder(realm,arg,key.split(':')[2]);save();openPanel('campaign');return}
  if(type==='nutrition'){send('nutrition',{plan:arg});save();openPanel('stores');return}
  if(type==='lineage'){const top=$('panel').scrollTop;toast(lineageOrder(s,arg));save();openPanel('lineages');$('panel').scrollTop=top;return}
  if(type==='intercept'){
    birthUntil=0
    if(!(site(realm,arg)?.sim?.incursion||raidFor(realm,arg))||!visit(realm,arg))return toast('The raid is over')
    if(s!==site(realm).sim)inhabit()
    speed=1
    openPanel('groupPanel')
    return
  }
  if(type==='familyVisit'&&arg){
    if(realm.active!==arg){
      if(!visit(realm,arg))return
      inhabit()
    }
    openPanel('lineages')
    const era=$('panel').querySelector('[data-act="lineage:era"]:enabled')
    era?.scrollIntoView({block:'center'})
    return
  }
  if(type==='prepareRoom'||type==='prepareFlight'){
    const target=selected
    if(site(realm,arg)?.owner!=='us'||site(realm,target)?.owner!=='wild')return
    if(type==='prepareRoom'){
      notice=order({...realm,active:arg},'plan',arg)
      save()
    }else if(visit(realm,arg)){
      inhabit()
      selected=target
    }
    openPanel('campaign')
    return
  }
  if(type==='visit'&&arg){if(visit(realm,arg)){closePanel();inhabit()}return}
  if(type==='encounter'||type==='welcomeWorker'){
    const meeting=realm.encounters?.[id]
    if(!meeting)return
    meetingIndex=id
    notice=type==='welcomeWorker'?introduction(realm,meeting):''
    if(notice.startsWith('One place held'))notice=''
    save();openPanel('encounter');return
  }
  if(type==='backBranch'){selected=arg;openPanel('steward');return}
  if(type==='steward'){
    const message=order(realm,type,arg)
    if(realm.active!==arg){notice=message;openPanel('campaign');return}
    closePanel();inhabit();toast(message);return
  }
  if(type==='branch'){selected=arg;openPanel('branch');return}
  if(type==='releaseHere'){
    if(modal!=='branch'||selected!==arg||realm.active!==arg)return
    notice=order(realm,type,arg)
    if(realm.active!==arg){
      // Switch the foreground sim before saving. Keep the released nest
      // selected so backing it or paying for reunion is immediately visible.
      inhabit()
      selected=arg
    }
    openPanel('campaign')
    return
  }
  if(type==='splitFruit')return act(type,{key})
  if(type==='cutFruit'){
    const draft=reviewFruit(s,player(),key)
    if(!draft)return toast('The trip changed. Check Orders.')
    return openRoute(id,[],false,draft)
  }
  if(type==='trialFruit'){
    if(spareGoal(s,player())?.[2]!==key||eggWindow(s).working)
      return toast('That trail or worker has changed. Check the yard.')
    return selectFood(id,true)
  }
  if(type==='passMoth'){
    toast(passOrder(s,site(realm),player(),scents,key,act))
    return save()
  }
  if(type==='returnDig'){
    if(returningDig(s,player())?.[2]!==key)return toast('The trip changed. Check the chamber order.')
    return act('dig',{now:true})
  }
  if(modal==='scentList'&&['teachStay','teachTurn','mealScent'].includes(type))closePanel()
  if(type==='teachStay'){
    const turn=key.replace('teachStay:','teachTurn:')
    if(choice(s,player(),scents,turn)?.stay!==key)return toast('Check the current fruit run and scent first.')
    if(firstReturn(site(realm),id))return openPanel('stores')
    return action('teachFirst:'+id)
  }
  if(type==='teachTurn'){
    if(firstReturn(site(realm),id))return openPanel('stores')
    mealScent.teachTurn(s,player(),scents,key,act,toast)
    return save()
  }
  if(type==='mealScent')return mealScent.take(s,player(),scents,id,act,toast)
  if(type==='pickupOnce'){
    if(!inside&&pickupGoal(s,player())?.[2]===key)return selectFood(id)
    return toast('Walk closer to the food')
  }
  if(type==='teachBend'||type==='forgetBend'){
    const f=s.foods[id]
    if(!f||s.issued!==1||s.rooms||!f.seen||!f.taught||s.habitat!=='home')return
    if(type==='forgetBend'){
      if(!f.planned)return
      send('trail',{id,points:null,resumeWalk:true})
    }else{
      const d=firstReturn(site(realm),id)
      if(!d)return toast('That return is no longer available')
      send('trail',{id,points:d.points})
      if(!f.planned)return
      forgetBend(s,f)
    }
    save()
    openPanel('stores')
    return
  }
  if(type==='compareLesson'){
    if(compareLesson(s)?.f.id!==id)return toast('Her trail changed. Check Brood.')
    return openPanel('compareLesson')
  }
  if(type==='changeLesson'&&modal==='compareLesson'){
    const result=changeLesson(s,key,send)
    if(!result)return openPanel('stores')
    closePanel()
    save()
    toast(result)
    return
  }
  if(type==='mealStops'){
    const result=setMealStops(s,id,key.endsWith(':on'))
    save()
    closePanel()
    toast(result)
    return
  }
  if(type==='teachMeals'){
    const result=teachMeals(s,site(realm),key)
    save()
    closePanel()
    toast(result)
    return
  }
  if(type==='swapRuns'){
    const result=swapRuns(s,player(),key)
    save()
    toast(result)
    return
  }
  if(type==='errand'||type==='teachFirst'){
    const result=chooseTrip(s,id,type==='teachFirst'||key.split(':')[2]==='repeat')
    save()
    closePanel()
    toast(result)
    return
  }
  if(type==='mates'){
    const n=site(realm,selected)
    if(!n||blocked(realm,n))return
    notice=chooseSire(s,arg,cost(n).protein)
    save()
    openPanel('campaign',{compare:!!$('panel').querySelector('.comparing')})
    return
  }
  if(['reserve','reserve12','autoReserve'].includes(type)){
    notice=order(realm,type,arg)
    save()
    openPanel('campaign')
    // Keep Resume Auto and the next choice visible in the early Atlas.
    $('panel').querySelector('[data-act^="reserve:"]')?.closest('details')?.setAttribute('open','')
    return
  }
  if(['site','found','habitat','delegate','manualRoom','planwork','refuge','freeRefuge','respond','move1','move3','chooseMigrant','raid','supply','aid','defend','split','exchange','reunite'].includes(type)){
    if(type==='site')selected=arg
    else if(type==='found')notice=launch(realm,selected,id)
    else if(type==='habitat')notice=ecologyOrder(s,arg)?'Orders updated':'Order unavailable'
    else if(type==='raid')notice=order(realm,type,arg,key.split(':')[2])
    else notice=order(realm,type==='planwork'?'plan':type,arg,type==='chooseMigrant'?Number(key.split(':')[2]):undefined)
    save()
    openPanel('campaign')
    if(type==='site'&&selected!==realm.active&&site(realm,selected)?.owner==='us'&&matchMedia('(max-width:820px)').matches){
      $('panel').querySelector('.dispatch')?.scrollIntoView({block:'start'})
    }
    return
  }
  if(type==='campaign'&& !['lineages','missions','branch'].includes(modal))selected=realm.active
  if(type==='inspect')inspectId=arg==null?s.player:id
  if(['welcome','place','chooseLand','memory','archive','groupPanel','campaign','missions','lineages','notes','inspect','journal','orders','workers','stores','menu','restart'].includes(type)){openPanel(type);return}
  // Preserve the intent behind Dig here when the first supply lesson
  // briefly replaces the invitation at the bottom of the screen.
  if(type==='dig'&&modal==='welcome')dugForSisters.add(s)
  if(type==='sound'){muted=!muted;sound(muted?'mute':'unmute');openPanel('menu');return}
  closePanel()
  switch(type){
    case 'lens':return toggleLens()
    case 'close':return
    case 'retry':chosen=realm.species;return start(realm.seed,false,site(realm,'home').sim.mode)
    case 'season':return start(Math.floor(Math.random()*100000),false,arg)
    case 'reload':if(stale)location.reload();return
    case 'save':toast(save()?'Saved on this device':stale?'Save changed · Reload this tab':'Browser storage unavailable · keep this tab open');return
    case 'plus':return magnify(1.25)
    case 'minus':return magnify(.8)
    case 'help':
      if(!soloLift(player()))return act('help')
      scents=true
      act('move',{x:s.home.x,y:s.home.y})
      return toast('Back to the entrance · look for another savory scent')
    case 'scents':
      scents=!scents
      if(lens)lens.scents=scents
      if(!scents){mealScent.clear();forgetSweet()}
      return
    case 'scene':
      leaveOverview()
      changeScene(!inside)
      follow=false;survey=!inside
      toast(matchMedia('(pointer:coarse)').matches?'Observing · Tap Follow to return':'Observing · F to follow your worker')
      return
    case 'survey':
      if(!survey){
        changeScene(false)
        wheel=null
        overview={saved:zoom,fit:true}
        survey=true;follow=false
        return
      }
      // A second V returns to the worker just like F.
    case 'follow':
      leaveOverview()
      follow=true;survey=false;changeScene(followsNest())
      return
    case 'pause':paused=!paused;sound(paused?'pause':'resume');keys.clear();return
    case 'speed':if(race.resume())return;speed=speed===1?2:speed===2?4:speed===4&&realm.unlocked?8:1;return
    case 'detour':{
      const draft=taughtReturn(site(realm))
      if(reportKind==='DETOUR DELIVERED')birthUntil=0
      if(!draft)return toast('Return trail no longer available')
      if(lens)toggleLens()
      return openRoute(draft.id,draft.points,false,draft)
    }
    case 'plan':return openRoute(id)
    case 'repeat':{
      const helper=key.split(':')[2]
      if(helper!=null)return send(type,{id,helper:Number(helper)})
      return act(type,{id})
    }
    case 'releaseHaul':{
      const carrier=s.ants.find(a=>a.id===id)
      if(carrier?.haul){
        send(type,{id})
        toast(statusName(carrier)+' · Repeat off · Resumes duties after this trip')
      }
      return
    }
    case 'inspectFruit':return act('checkPrey',{key})
    case 'checkPrey':return act(type,{key})
    case 'go':return selectFood(id)
    case 'balance':return act('assign',{id:-1})
    case 'focus':return act('assign',{id})
    case 'locate':
      birthUntil=0;changeScene(false)
      follow=false;survey=true
      cam={x:s.sighting.x,y:s.sighting.y}
      zoom=Math.min(zoom,1.25)
      return
    case 'watch':birthUntil=0;return act('follow',{id})
    case 'role':return send('role',{id,role:key.split(':')[2]})
    case 'take':return act('switch',{id})
    case 'auto':return player()?.grip?act('drag',{key:'cancel'}):player()?.auto?act('switch',{id:s.player}):act('auto')
    case 'exit':
      if(!player()?.inside){action('follow');return}
      return act(type)
    default:return act(type)
  }
}
window.addEventListener('pointerdown',()=>sound('unlock'),{capture:true,once:true})
// A meal may become available while the pointer is down on the journal.
// Never apply the replacement action, especially a second meal or a skip.
let pressingGoal
function goalControl(){
  const goal=$('goal')
  return [goal.dataset.act,goal.querySelector('small')?.textContent,s.player].join('|')
}
document.addEventListener('pointerdown',e=>{
  pressingGoal=e.target.closest('#goal')?goalControl():null
},true)
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(b?.id==='goal'&&e.detail&&(!pressingGoal||pressingGoal!==goalControl()))return
  // A second click on a new card must not donate another job, turn
  // her away from fruit or undo the swap she just made.
  if(b?.id==='goal'&&e.detail>1&&/^(swapRuns|teachTurn|mealScent|passMoth|returnDig):/.test(b.dataset.act))return
  if(b){
    if(!$('frontier'))study?.click(s,b.dataset.act)
    action(b.dataset.act)
  }
  else if(e.target===$('shade'))closePanel()
})
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
  const k=e.key.toLowerCase()
  if(study&&!$('frontier')&&!e.target.isContentEditable&&!e.target.closest?.('input,textarea,select')&&
      (!modal||k==='escape'||k==='b'&&modal==='campaign'))study.key(s,k)
  sound('unlock')
  if(realm.journey){
    if(k==='tab'||k==='enter')return
    e.preventDefault()
    const order={' ':'flyToggle',x:'flySpeed',escape:'flySkip',arrowleft:'flyOver:0',arrowright:'flyOver:3'}[k]
    if(order)action(order)
    return
  }
  if(editing){
    if(k==='escape')finishRoute('discard')
    else if(k==='enter')finishRoute('apply')
    else if(k==='backspace')action('undo')
    else keys.add(k)
    return
  }
  if(lens&&k==='l')return
  if(lens&&(k==='escape'||k==='m')){toggleLens();return}
  if(modal&&k==='tab'){trapKeys(e);return}
  if(k==='escape'){modal?closePanel():openPanel('menu');return}
  if(k==='b'&&modal==='campaign'){closePanel();return}
  if(modal)return
  if(k==='y'&&s&&!lens&&!s.over){
    if(inside)return toast('Press Tab to see the yard, then Y for food.')
    // Q and Y can arrive between the same two paints. Read the
    // newly painted badges instead of the previous scent setting.
    foodRequest=s
    return
  }
  const link=!lens&&s&&atlasLink(s,player(),inside)
  if(link&&k===link.key)return action(link.action)
  if(k==='b')return shortcut('campaign')
  if(k===' '||k==='tab')e.preventDefault()
  if(k==='tab'){if(lens)toggleLens();action('scene');return}
  if(lens&&!(k==='q'&&!$('field3d').hidden)&&!['w','a','s','d','x',' ','z','t','e','h','r','c','shift'].includes(k))toggleLens()
  if(e.shiftKey&&!inside&&!survey&&!lens&&['w','a','s','d'].includes(k)&&canBend(s,player())){
    const a=player()
    return bendHome({x:a.x+(k==='d'?280:k==='a'?-280:0),y:a.y+(k==='s'?280:k==='w'?-280:0)})
  }
  const a=player()
  if(a?.inside&&a.job==='exit'&&a.task==='tunnel'&&['k','n','g','e','h'].includes(k))return
  // A fresh direction while leaving the tunnel still wins at the gate.
  if(['w','a','s','d'].includes(k))nurserySeek.cancel()
  if(overview?.fit&&['w','a','s','d'].includes(k)){
    overview.fit=false
    wheel={cam,target:Math.max(zoom*2,w/3200,h/2200),x:w/2,y:h/2}
  }
  keys.add(k)
  if(k==='e'&&!inside){
    const f=atFood(s,player())
    if(f&&!player().load)selectFood(f.id)
    else if(dist(player(),gate(s,player()))<75)act('enter')
    else toast('Get closer to food or the nest')
    return
  }
  if(k==='l'&&!$('opening').hidden){
    const lift=$('opening').querySelector('[data-act^="joinScout:"]')
    if(lift)return action(lift.dataset.act)
  }
  const mechanic=mechanicKey(s,player(),k)
  if(mechanic)return act(mechanic)
  const key={p:'groupPanel',m:'lens',' ':'pause',x:'speed',t:'auto',h:'home',q:'scents',o:'orders',e:'exit',n:'feed',g:'visit',c:'help',r:'retreat',v:'survey',f:'follow',z:'cancel',j:'journal',i:'inspect','+':'plus','-':'minus'}[k]
  if(key)shortcut(key)
  if(k==='k'&&!lens)action('dig')
})
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>keys.clear())
window.addEventListener('resize',size)
window.addEventListener('pagehide',()=>{study?.save(s);backgroundSave()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){study?.save(s);backgroundSave();paused=true;sound('pause');keys.clear()}})
let prev,acc=0,autosave=0,nextBackdropPaint=0,foodRequest
const feedback=mountNarration(()=>keys.clear())
function frame(now){
  try{drawFrame(now)}
  finally{feedback.frame(now)}
}
function drawFrame(now){
  mealScent.check(s,player(),scents)
  // A paused choice remains clickable. Otherwise the ground underneath
  // could receive a late click and interrupt the worker's existing plan.
  if(paused&&birthUntil>prev)birthUntil+=now-prev
  const dt=Math.min(.2,(now-(prev??now))/1000);prev=now
  if(feedback.panel.open){requestAnimationFrame(frame);return}
  listen(s,lens?player():cam,lens?.heading||0,!modal&&!paused&&!editing&&!s.over&&!inside&&!$('frontier')&&!$('pacific'))
  study?.frame(s,modal||paused||editing||s.over||$('frontier'))
  if($('frontier')){requestAnimationFrame(frame);return}
  if(!modal&&!paused&&!editing){
    acc+=dt*race.pace(speed)
    while(acc>=1/30&&!s.over){tick();acc-=1/30}
  }
  if(now-autosave>10000){
    // Save the whole economy at one tick. A stale remote nest could duplicate
    // a shipment. Explicit saves and pagehide still write synchronously.
    autosave=now
    if(window.requestIdleCallback)window.requestIdleCallback(backgroundSave,{timeout:1500})
    else backgroundSave()
  }
  if($('pacific')){requestAnimationFrame(frame);return}
  if(realm.journey)ctx.setTransform(dpr,0,0,dpr,0,0)
  if(journeyView(ctx,w,h,realm,paused,speed)){requestAnimationFrame(frame);return}
  const hideInset=!!(modal||editing||lens||s.over||performance.now()<birthUntil)
  drawDistress(realm,modal,!!(editing||s.over))
  drawHandoff(s,hideInset)
  drawOpening(s,realm,!!(modal||editing||lens||s.over||hideInset&&!(s.track?.offer||s.track?.mission||s.track?.report)))
  drawWelcome(realm,hideInset||!$('opening').hidden&&habitatView(s)?.reserveOpening)
  watchCards()
  camera(dt)
  // Only the paused backdrop behind a dialog can wait. Foreground panels
  // animate independently. Closing a panel restores painting this frame.
  if(modal&&now<nextBackdropPaint){requestAnimationFrame(frame);return}
  nextBackdropPaint=modal?now+250:0
  ctx.setTransform(dpr,0,0,dpr,0,0)
  const macro=$('field3d')
  if(s.over){macro.hidden=true;requestAnimationFrame(frame);return}
  macro.hidden=!lens||inside||!!editing
  if(lens)macro.hidden=!documentary(macro,s,dt,keys,lens,paused,action)
  if(inside&&!editing)drawNest(ctx,s,w,h,s.time,hover,!!lens,lockedHint(s,realm,'inspect',player()))
  else if(macro.hidden)surface()
  nurserySeek.finish(s,player(),scents,follow&&!lens&&!editing&&!survey,selectFood,toast)
  hud()
  // The first offer can change on the very tick of a receipt. Use this
  // frame's objective so the buttons accept exactly what the card shows.
  if(!inside&&!lens&&!editing&&follow&&!survey&&!modal){
    const a=player()
    if(scents&&s.issued===1){
      const fork=choice(s,a,scents,$('goal').dataset.act)
      drawFork(ctx,fork,s.home,a,labels,hover,screen,zoom,w,h)
    }
    drawPantryCutaway(ctx,s,a,labels,screen,w,h,zoom)
  }
  canvas.style.cursor=grab?'grabbing':lens?filmHover(macro,s,hover):!editing&&hit(hover)?'pointer':'crosshair'
  if(foodRequest){
    const current=foodRequest===s
    foodRequest=null
    if(current&&!modal&&!inside&&!lens&&!editing&&!s.over){
      const items=foodInView(labels,screen(player()),l=>document.elementFromPoint(l.x,l.y)===canvas&&hit(l)===l.cmd)
      openPanel('scentList',items)
      const first=$('panel').querySelector('[data-act^="yardFood:"]')
      if(first)first.focus()
    }
  }
  requestAnimationFrame(frame)
}
size()
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
start(42,true)
window.debugWorld=()=>realm
window.debugGame=()=>s
window.worldToScreen=screen
requestAnimationFrame(frame)
