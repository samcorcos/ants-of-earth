import {raidDuration,raidFieldTime} from './raids.js'
import {timeLeft,launchWindow} from './trip-time.js'
import {baseSim,redCache} from './red-flight.js'
// An occupied foreign site runs the same Red workers and food patches as
// a contested yard. Keep the old n.stores number for Atlas and trip saves.
import {createGame,step} from './sim.js'
import {dist,passable,route,point} from './terrain.js'
import {seasonForecast} from './seasons-long.js'

export function settleRed(w,n){
  const seed=(Math.imul(w.seed+1,733)+w.tick+79*n.index)>>>0
  n.groundSeed??=n.sim?.groundSeed??n.sim?.seed??(Math.imul(w.seed+1,733)+79*n.index)>>>0
  const s=createGame(seed,'oak',n.groundSeed)
  // Disable the absent player's nursery. No dummy colony can hatch, starve
  // into a game-over, teach trails or lobby for the same food.
  s.ants=s.ants.filter(a=>a.rival)
  Object.assign(s,{player:-1,brood:[],larvae:0,pupae:0,sugar:0,capacity:0,habitat:n.id})
  n.stores??=0
  s.rival.sugar=n.stores
  delete n.redVisits
  n.redNest=s
  return s
}

function weather(w,n,s){
  const f=seasonForecast(w,n)
  if(!f.level||f.phase==='calm'){
    delete s.climate
    return
  }
  const closed=f.level===2&&!f.peakIn&&f.peakLeft>0
  s.climate={closed}
  s.rival.energy+=s.ants.length*.09*f.level
  const cap=closed?0:f.level===2&&f.peakIn?3:14
  for(const fruit of s.foods)if(fruit.kind==='sugar')fruit.amount=Math.min(cap,fruit.amount)
}

export function redRegionStep(w,n,dt,log){
  if(n.owner!=='red')return
  const s=n.redNest??settleRed(w,n),r=s.rival
  // A flight or a returning raiding party may have changed the Atlas store.
  r.sugar=n.stores
  if(w.tick%30===0)weather(w,n,s)
  step(s,dt)
  if(!s.ants.length&&!r.outgoing&&!r.brood.some(b=>b.stage==='pupa')){
    contestRed(n,true)
    n.owner='wild'
    n.stores=n.defense=0
    log(w,'Red lost the last worker at '+n.name+' · open to queens',n.id)
    return
  }
  // Enough surplus can restore one defense per minute. A rushed counter
  // attack buys time for another party, even if the first party is repelled.
  if(s.tick%1800===0&&s.ants.length>=3&&r.sugar>=10&&n.defense<5&&!(s.quiet>s.time)){
    r.sugar-=3
    n.defense++
  }
  n.stores=r.sugar
}

const healthy=a=>a.auto&&!a.load&&a.health>=.8&&a.task==='idle'
export function raidReady(n){
  const s=n.redNest
  return !!s&&n.owner==='red'&&s.ants.length>=4&&n.stores>=6&&!s.rival.outgoing&&
    !(s.quiet>s.time)&&s.ants.filter(healthy).length>=3
}

// A queen that found the entrance already occupied reports only to her
// own nest. A richer source can provision one faster trip before the cue
// fades. Leave at least two sugar behind for the resident workers.
function preparing(n){
  const s=baseSim(n)
  return s?.rival.raceUntil>s?.time
}
export function lostFlight(n,t){
  const s=baseSim(n)
  if(!s||s.over||s.seed!==t.originSeed||(n.owner==='red')!==t.outpost)return ''
  s.rival.raceUntil=s.time+360
  return ' · Red at '+n.name+' can spend two extra sugar to match your next flight. Launch early.'
}

export function redRaceNote(w,n,seconds){
  const flight=w.trips.find(t=>t.kind==='red'&&t.to===n.id)
  if(flight){
    const margin=launchWindow(flight,seconds)
    const ours=w.trips.find(t=>t.kind==='found'&&t.to===n.id)
    const eta=(flight.fast?'Red lost a race and spent two extra sugar to fly faster. ':'')+
      'Red lands in '+timeLeft(flight)+'s. '
    if(ours)return eta+'Your queen lands in '+timeLeft(ours)+'s.'
    return eta+(!margin?
        'Your fastest queen would be too late. Keep her supplies for another site.':
        'Launch in under '+margin+'s to arrive first. Losing costs the full investment.')
  }
  // Only the cache visible in the yard tells us a destination and
  // countdown. Red's actual plum report and route choice remain private.
  const yard=w.nodes.find(a=>a.id==='home'&&a.owner==='us')?.sim
  if(n.id==='house'&&yard?.border&&redCache(yard)&&yard.rival.flight.to===n.id){
    const earliest=Math.max(0,yard.rival.flight.due-yard.time)+26
    const warning='If Red takes the plum shortcut, they could land in '+Math.ceil(earliest-1e-6)+'s. '
    const ours=w.trips.find(t=>t.kind==='found'&&t.to===n.id)
    if(ours)return warning+'Your queen lands in '+timeLeft(ours)+'s.'
    if(earliest+1e-6<seconds)return warning+'A regular flight risks all its supplies. Use the shortcut if open or try another site.'
    return warning+'A regular flight now has time. The first to launch wins a tie.'
  }
  return ''
}

// Only this nest knows which of its own parties came back. A missing
// party tells Red nothing about the location or number of defenders.
const memory=560
const bearings=['SE','NW','NE','SW']
export function raidPlan(n,to,time){
  const last=n.redVisits?.[to]
  if(!last?.side||time-last.at>=memory)return {side:'SE'}
  const i=bearings.indexOf(last.side)
  if(i<0)return {side:'SE'}
  return last.missing?{side:bearings[(i+1)%4],flank:true}:{side:last.side}
}

export function redDeparture(n,to,time){
  if(!raidReady(n))return null
  const s=n.redNest,team=s.ants.filter(healthy).slice(0,3)
  s.ants=s.ants.filter(a=>!team.includes(a))
  s.rival.outgoing=team.length
  n.stores-=4
  s.rival.sugar=n.stores
  return {redTeam:team,redSeed:s.seed,...raidPlan(n,to,time)}
}

// Neighboring territories are public. Pantry stocks and garrisons are not.
// A missing party is evidence of danger, without revealing how it failed.
export function redVictim(source,candidates,time){
  const known=source.redVisits
  let best,score=-Infinity
  for(const node of candidates){
    const visit=known?.[node.id]
    const value=visit?visit.payoff*Math.max(0,1-(time-visit.at)/memory):0
    if(value>score){best=node;score=value}
  }
  return best
}

export function redReturn(n,t,outcome,amount=0){
  const s=t.local?n.sim:n.redNest
  const active=t.local?n.sim?.seed===t.sourceSeed:s&&t.redTeam&&s.seed===t.redSeed&&n.owner==='red'
  if(active&&outcome!=='cancel'){
    n.redVisits??={}
    const visit={at:t.start+t.duration,payoff:outcome==='loot'?amount-4:-4}
    if(!t.local&&t.redTeam){
      visit.side=t.side||'SE'
      visit.missing=outcome==='scattered'
    }
    n.redVisits[t.to]=visit
  }
  if(!active||!t.redTeam)return ''
  const team=t.redTeam
  delete t.redTeam
  const loss=outcome==='scattered'?team.length:outcome==='guarded'?1:0
  s.rival.stats.lost+=loss
  s.rival.outgoing=0
  for(const a of team.slice(loss)){
    // Retain learned routes and personal work history. A remote engagement
    // teaches no food locations on this map and brings no free supplies.
    Object.assign(a,{inside:false,x:s.rival.x,y:s.rival.y,path:[],walked:[],crumbs:[],
      target:null,task:'idle',reason:'Back from the raid',wait:0,source:-1,raidMate:null})
    s.ants.push(a)
  }
  if(!t.local)s.rival.sugar=n.stores
  return loss?' · Red lost '+loss+(loss===1?' worker':' workers')+' at '+n.name:''
}

export function contestRed(n,won,power){
  if(won){
    delete n.redVisits
    delete n.redNest
    return
  }
  if(!n.redNest||!power)return
  n.stores=Math.max(0,n.stores-2)
  n.redNest.rival.sugar=n.stores
  n.redNest.quiet=n.redNest.time+120
}

export function redRegionHTML(n){
  const s=n.redNest
  if(!s)return ''
  const r=s.rival
  const wary=Object.values(n.redVisits||{}).some(v=>v.missing)
  const status=r.outgoing?'Three workers away. Intercept them at your entrance.':
    s.quiet>s.time?'Flights, raids and repairs halted for '+Math.ceil(s.quiet-s.time)+'s.':
    raidReady(n)?'Enough workers and sugar to raid.':
    'Red needs four workers here, three free, and six sugar to raid.'
  return '<p>'+s.ants.length+' Red '+(s.ants.length===1?'worker':'workers')+' here · '+
    r.stats.delivered+' loads delivered · '+r.stats.lost+' workers lost.<br>'+
    (r.flight?'Stockpiling for a queen to '+r.flight.name+'. Raid here to disrupt preparations.':status)+(preparing(n)?' Red lost a race. With fourteen sugar and two protein they can match your flight. Contest this nest to prevent a fast launch for two minutes.':'')+
    (wary?' After losing a whole party, Red can change approach. Watch Alerts for the direction.':'')+
    ' Even if Red holds, they spend up to two sugar and pause raids and repairs for two minutes.</p>'
}

// A passing worker recognizes traffic only on a stretch of ground she
// actually crossed. The trip token prevents counting the same sister three
// times when several scouts pass her. It does not affect the score.
const range=185,retention=90,lead=25
const close=(a,b)=>dist(a,b)<range
const recent=(s,report)=>s.time-report.at<retention
const residents=s=>s.ants.filter(a=>a.rival&&!a.visiting)
const atGate=(s,a)=>a.inside||dist(a,s.rival)<80

function observeTrail(s,scout,carrier){
  const key=carrier.id+'-'+(carrier.career?.delivered||0)
  if(scout.observed?.some(o=>o.key===key))return
  const signal={key,at:s.time,...point(carrier)}
  scout.observed??=[]
  scout.observed.push(signal)
  if(scout.observed.length>8)scout.observed.shift()
  // Players see their own exposed carrier, never a hidden scout's memory.
  // A third sighting can overlap the second after the first ring fades.
  // Match the visible encounters only, never the rival's delivered reports.
  const watch=s.redWatch
  const marks=(s.redSightings??(watch?[watch]:[])).filter(o=>recent(s,o))
  if(marks.some(o=>o.key===key))return
  const repeat=marks.some(o=>close(o,signal))
  s.redSightings=[...marks,signal].slice(-12)
  if(!repeat&&watch?.repeat&&recent(s,watch))return
  const source=s.foods[carrier.source]
  s.redWatch={...signal,number:carrier.number,repeat}
  if(source?.seen&&close(source,scout))s.redWatch.patch=source.name+' #'+(source.id+1)
  return !watch||!recent(s,watch)||watch.repeat!==repeat
}

function scoutTraffic(s,team){
  const board=s.rival.intel
  if(!board)return
  board.crossings=(board.crossings||[]).filter(o=>recent(s,o))
  let seen=false
  for(const scout of team){
    if(scout.observed)scout.observed=scout.observed.filter(o=>recent(s,o))
    if(scout.visible&&!scout.inside&&scout.task!=='flee'){
      for(const a of s.ants){
        if(a.rival||a.inside||a.load!=='sugar'||dist(a,s.home)<145||!close(scout,a))continue
        if(observeTrail(s,scout,a))seen=true
      }
    }
    if(!atGate(s,scout)||!scout.observed)continue
    for(const signal of scout.observed){
      if(board.crossings.some(o=>o.key===signal.key))continue
      board.crossings.push(signal)
      if(board.crossings.length>12)board.crossings.shift()
    }
  }
  return seen
}

function raidRoute(s){
  const alerts=s.rival.intel?.crossings||[]
  return alerts.find(o=>s.time-o.at>=lead&&alerts.some(b=>o.key!==b.key&&close(o,b)))
}

export function localRaidNote(s,record=false){
  const mark=s.redWatch
  if(!mark||!recent(s,mark))return ''
  const origin='Red saw Worker '+mark.number+' on a fruit run. '
  if(mark.repeat)return 'Two fruit runs exposed. Post a guard in Atlas or rally at the entrance (P).'
  if(mark.patch){
    // Atlas and notifications retain the original text. Only the live
    // objective can show a countdown to the visible ring's expiry.
    const clock=record?'Sightings last '+retention+'s.':
      'Sighting fades in '+Math.ceil(retention-(s.time-mark.at))+'s.'
    return 'Red spotted Worker '+mark.number+' at '+mark.patch+
      '. Focus another source (O) for free haulers. '+clock
  }
  return origin+'Detour around the red ring. A second load could draw a raid.'
}

export function localRaidStep(w,send,log){
  // A contested export line can drain the donor below the reserve needed
  // for its next shipment. No rival reads another nest's stock or orders.
  const sites=w.nodes.filter(n=>n.owner==='us'&&n.sim&&!n.sim.over)
  if(sites.length<4||w.nodes.some(n=>n.owner==='red')||w.nextLocal>w.time+retention)return
  for(const n of sites){
    const s=n.sim,team=residents(s),r=s.rival
    if(team.length<4||r.outgoing)continue
    if(scoutTraffic(s,team))log(w,n.name+' · '+localRaidNote(s,true),n.id)
    if(w.nextLocal>w.time||r.sugar<8||w.trips.some(t=>t.kind==='theft'))continue
    const signal=raidRoute(s)
    if(!signal)continue
    const party=team.filter(a=>healthy(a)&&a.health===1&&atGate(s,a)).slice(0,3)
    if(party.length<3)continue
    r.sugar-=4
    r.outgoing=party.length
    s.ants=s.ants.filter(a=>!party.includes(a))
    r.intel.crossings=[]
    delete s.redWatch
    delete s.redSightings
    w.nextLocal=w.time+185
    send(w,n,n,'theft',raidDuration,{field:true,local:true,sourceSeed:s.seed,destSeed:s.seed,
      redTeam:party,approach:point(signal)})
    log(w,'Red raiding '+n.name+' in '+(raidDuration-raidFieldTime)+'s · Red workers '+party.map(a=>a.number).join(', ')+' followed a fruit line',n.id)
    return
  }
}

// On a local raid the original workers reappear on the observed approach.
// The same IDs survive saving in transit and fighting in the field.
export function arriveLocal(s,t){
  if(!t.local||!t.redTeam||!t.approach)return false
  const entry=s.shaft||s.home
  const heading=Math.atan2(t.approach.y-entry.y,t.approach.x-entry.x)
  t.raiders=[]
  t.door=point(entry)
  t.redTeam.forEach((member,i)=>{
    const angle=heading+(i-1)*.09
    const start=passable(s,{x:entry.x+520*Math.cos(angle),y:entry.y+520*Math.sin(angle)})
    const a={...member,...start,auto:false,inside:false,task:'move',visiting:true,
      target:point(entry),path:route(s,start,entry),visible:false,reason:'Following exposed fruit carriers'}
    // Do not alias mutable field state to the off-site roster across saves.
    a.career={...member.career}
    a.crumbs=[]
    s.ants.push(a)
    t.raiders.push(a.id)
  })
  s.incursion={entry:point(entry),ends:s.time+raidFieldTime}
  return true
}

export function drawLocalWatch(ctx,s,zoom){
  const mark=s.redWatch
  if(!mark||!recent(s,mark))return
  ctx.save()
  ctx.strokeStyle='#ff8964'
  ctx.lineWidth=2/zoom
  ctx.setLineDash([6/zoom,7/zoom])
  ctx.beginPath()
  ctx.arc(mark.x,mark.y,range,0,2*Math.PI)
  ctx.stroke()
  ctx.restore()
}
