import {sightingOrders,spottedFruit} from './red-watch.js'
import {hatchOrders} from './prey.js'
import {workTime} from './tunnels.js'
import {mealPortions} from './mechanics/index.js'
import {terrainView,habitatView} from './mechanics/view.js'
import {pullHTML} from './drag.js'
import {icon} from './icons.js'
import {hidingJam} from './kitchen.js'
import {strong} from './descent.js'
import {routeReport,soloCarrier,startBlock,queueBlock,queuedPatch} from './haul.js'
import {plumReport} from './border.js'
import {harvestLink} from './harvest.js'
import {fansOut,sweepingGeneral} from './search.js'
import {pantryTime,reserveTarget} from './economy.js'
import {reserveLabel} from './reasons.js'
import {raidFor,raidClock,raiding} from './raids.js'
import {drawAtlas,atlasHit} from './atlas.js'
import {learnedCircuit,planRoute} from './trail.js'
import {searchHTML as relocateHTML} from './resettle.js'
import {satelliteHTML} from './satellite.js'
import {inboundLift} from './lift-call.js'
import {freeForager,roseCost} from './staffing.js'

function searchHint(s,hands){
  const sweeps=hands.filter(sweepingGeneral)
  if(sweeps.length<2)return ''
  if(s.recruit?.mode==='gate'&&sweeps.every(a=>fansOut(s,a)))
    return 'No fruit listed. '+sweeps.length+' searching for scents. News spreads at either entrance. Scattered workers can leave carriers alone.'
  return 'No fruit listed. Try Standing orders → Search → Fan out with Recruitment → Scout reports. Searchers check sweet scents but may leave carriers alone.'
}

// A General waiting in the nest could serve the next meal. Compare the
// Brood countdown with one feeding shift and count only actual outward trips.
function hatchRisk(s,hands,sites){
  if(s.sugar<3||s.larvae||!s.protein||!mealPortions(s)||
    !hands.some(a=>a.inside&&!a.load&&a.task==='idle'&&a.role==='general')||
    s.ants.some(a=>!a.rival&&a.auto&&!a.visiting&&!a.haul&&a.role==='nurse'))return
  const hatch=Math.min(...s.brood.filter(b=>b.stage==='egg').map(b=>Math.ceil((1-b.progress)*55)))
  if(hatch<=0||hatch>workTime(s,'feed'))return
  for(const f of sites){
    if(f.kind!=='sugar'||f.id===s.focus)continue
    const out=s.ants.filter(a=>!a.rival&&!a.visiting&&!a.load&&a.source===f.id&&
      (a.task==='forage'||a.task==='tunnel'&&a.outbound?.job==='forage')).length
    if(out>=f.amount)return out+' heading to #'+(f.id+1)+', '+f.amount+' load'+(f.amount===1?'':'s')+
      ' left. Egg hatches in '+hatch+'s. A rush can delay feeding.'
  }
}

function rushCost(s,hands,realm,sites,current,hint){
  // Only these jobs are redirected by Assign. Loaded workers finish their
  // trip first. A task such as nursing can still take priority on Auto.
  const ready=hands.filter(a=>!a.load&&['idle','scout','forage','waiting'].includes(a.task)).length
  const crew=ready?(ready===1?'One worker':'Up to '+ready+' workers')+' can switch now.':'Workers finish their current jobs first.'
  const raid=realm&&s.group?.mode!=='gate'&&raidFor(realm)
  if(raid){
    if(!raiding(realm,raid))
      return '<b class="alarm">Red still here · '+raidClock(s,raid)+'.</b> No theft possible. A Field party (P) can shield workers at the entrance.'
    const defense=realm.nodes.find(n=>n.id===realm.active)?.defense||0
    if(defense<(s.shaft?2:1))
      return '<b class="alarm">Raid · '+raidClock(s,raid)+'.</b> '+crew+' A rush can leave the gate open. Send a Field party (P) or pay 4 sugar per post.'
  }
  // An outbound hunter can be called off by Focus. A sister already
  // carrying a meal will finish the trip, even after a change of orders.
  if(s.larvae&&!s.protein&&s.sugar>=3&&sites.some(f=>f.kind==='sugar')&&
     !s.ants.some(a=>!a.rival&&!a.visiting&&a.load==='protein')){
    const prey=!current.load&&!current.haul&&sites.find(f=>f.kind==='protein'&&!f.heavy&&!(f.alarm>s.time))
    const action=prey?'Use Send me at '+prey.name+' #'+(prey.id+1)+'.':'Leave someone to find prey.'
    return crew+' '+(s.larvae===1?'A larva needs':s.larvae+' larvae need')+' protein. A fruit rush can delay growth. '+action
  }
  if(hint)return hint
  const risk=hatchRisk(s,hands,sites)
  if(risk)return crew+' '+risk
  return crew+' Spare workers stop scouting and escorting. Specialists keep their roles.'
}

export function ordersHTML(s,button,view={workers:true,rival:true},realm){
  const sites=s.foods.filter(f=>f.seen&&f.amount)
  // Keep the selected route and the last known sugar source within reach.
  // Preserve the numbering on the map and the saved patch list.
  const fruit=sites.filter(f=>f.kind==='sugar')
  const last=fruit.length===1?fruit[0]:null
  const plum=plumReport(s)
  // The observed patch and alternatives should be visible together.
  // Keep the current focus first so Release stays in reach.
  const spotted=spottedFruit(s)
  const priority=f=>f.id===s.focus?0:spotted?(f===spotted?1:f.kind==='sugar'?2:3):
    f===last||f.id===plum?.food?1:2
  sites.sort((a,b)=>priority(a)-priority(b))
  const workers=s.ants.filter(a=>!a.rival)
  const fuel=pantryTime(s,workers.length)
  const current=workers.find(a=>a.id===s.player)
  const hands=workers.filter(a=>freeForager(s,a))
  // Assign can interrupt either half of an approaching lift. If only
  // one can be recalled she may choose the same partner on her next step.
  const lifts=[]
  for(const a of workers){
    if(a.task!=='waiting'||a.load||a.visiting)continue
    const f=s.foods[a.source],b=inboundLift(s,a)
    if(!f?.seen||!f.heavy||!f.amount||!b||b.visiting)continue
    const waiter=hands.includes(a),helper=b.task==='forage'&&hands.includes(b)
    if(waiter||helper)lifts.push({source:a.source,verb:waiter&&helper?'Breaks':'Risks'})
  }
  // Digging can unlock Orders before the first sister and the Auto control.
  // A lone survivor later in the game can still use Auto immediately.
  const queue=!view.workers&&!hands.length&&s.issued===1&&s.brood.some(b=>b.stage==='pupa')
  const focusCost=hands.length?'Ignores alarms':queue?'After emergence':'Needs Auto'
  const focused=s.focus>=0
  const pantry=reserveLabel(s)
  const hint=!fruit.length&&!focused&&view.workers&&workers.length>=4&&s.sugar<reserveTarget(s,workers.length)?
    searchHint(s,hands):''
  const blocked=queue&&current.load&&queueBlock(s,current)
  const effect=queue?
    (!current.load?'Use Send me for a trip now. ':blocked?blocked+'. ':
      !sites.some(f=>f.id!==current.source)?'Find another patch to change trips. ':
      queuedPatch(current)?'Use Send me to replace the next trip. ':'Use Send me for one trip after unloading. ')+
    'After emergence, Auto workers rush the queued patch even through alarms.'+
    (s.firstTrip?' The first trip set in Brood takes priority if safe.':''):
    !hands.length?roseCost(s)||'Assign a generalist or carrier to Auto before sending the colony.':
    rushCost(s,hands,realm,sites,current,hint)
  function site(f){
    const repeating=current.haul?.source===f.id
    const partner=f.heavy&&!strong(current)
    const helper=partner&&soloCarrier(s,f)
    const standard=planRoute(s,f,f.planned?.points)
    const learned=learnedCircuit(s,f)
    const plan=terrainView(s)?.orderTrip?.(s,current,f,standard)??learned??standard
    const warning=habitatView(s)?.routeWarning?.(s,plan.path)||''
    const detour=plan===learned&&plan.seconds-standard.seconds>=Math.max(8,standard.seconds/4)
    const time=plan.via?'~'+plan.seconds+'s via '+plan.via:detour?
      'Auto ~'+plan.seconds+'s · Direct ~'+standard.seconds+'s':plan.seconds+'s'
    const title=detour?' title="Auto takes the learned path out and chooses a route home. Use Plan trail → Direct → Set trail to mark both legs."':''
    const paused=f.id===0&&hidingJam(s)
    const alert=paused?' · '+(s.focus===0?'Focus':'Auto')+' paused until 115s':f.alarm>s.time?' · Alarm':plan.risk?' · Rival':plan.hot?' · Hot':''
    const number='<b class="'+f.kind+'">'+(f.id+1)+'</b>'
    // A safe solo run is the first choice. One trip and lending a
    // stronger sister are distinct orders, including for keyboard users.
    const blocked=startBlock(s,current,f)
    const once=button('go:'+f.id,'Once',null,'dispatchOnce')
    const self=repeating?button('releaseHaul:'+current.id,'Finish trip<span>Then Auto</span>',null,'dispatchSelf'):
      helper?'<div class="dispatchPair">'+
        button('repeat:'+f.id+':'+helper.id,'Repeat<span>Worker '+String(helper.number).padStart(2,'0')+'</span>',null,'dispatchAgain')+
        button('go:'+f.id,'Send me<span>Pair up</span>',null,'dispatchSelf')+'</div>':
      blocked?button('go:'+f.id,'Send me<span>'+(partner?'Pair up':'One trip')+'</span>',null,'dispatchSelf'):
      '<div class="dispatchChoice" role="group" aria-label="Send me to '+f.name+' #'+(f.id+1)+'"><span>Send me</span>'+
        button('repeat:'+f.id,'Repeat',null,'dispatchAgain')+once+'</div>'
    const edit=f.planned?'Edit trail':'Plan trail'
    const lift=f.id!==s.focus&&lifts.find(l=>l.source!==f.id)
    const cost=f.id===s.focus?'Restore balance':paused?'Starts at 115s':focusCost
    const command=f.id===s.focus?'Release focus':queue?'Queue colony':'Send colony'
    return '<div class="site list" data-site="'+f.id+'">'+number+
      '<span><b>'+(f.id===plum?.food?'Border plum':f.name)+'</b> · '+f.amount+
      '<span class="detail"'+title+'>'+time+warning+(f===spotted?' · Spotted':'')+(helper?' · Pair for you':partner?' · Pair':f.heavy?' · Solo':'')+alert+(repeating?' · Repeating':'')+(f===last?' · Only known sugar':'')+'</span></span>'+
      '<button class="editTrail'+(f.planned?' marked':'')+'" data-act="plan:'+f.id+'" title="'+edit+'" aria-label="'+edit+' for '+f.name+'">'+icon('map')+'</button>'+
      self+
      button(f.id===s.focus?'balance':'focus:'+f.id,command+'<span>'+cost+'</span>'+
        (lift?'<span>'+lift.verb+' #'+(lift.source+1)+' pair</span>':''),null,'dispatchColony'+(f.id===s.focus?' active':''))+'</div>'
  }
  const available=sites.length?sites.map(site).join(''):'<p>Follow a gold or coral scent outside the nest to find food.</p>'
  const advice=plum?'<div class="detail"><b>'+plum.title+' · Last seen '+plum.marks+'</b><br>'+plum.next+
    (plum.flight?button('site:house','Review flight'):'')+'</div>':''
  const balance=focused?button('focus:-1','Restore balance','auto'):
    '<button disabled class="balanced">Balance on</button>'
  const mapHint=sightingOrders(s,button)||(sites.length?'<span class="detail">Repeat until the patch runs out or a trip becomes unsafe. Draw trails with the map icon.</span>':'')
  return hatchOrders(s,current,button)+'<div class="ordersGrid"><div><canvas id="atlas" width="840" height="578"></canvas>'+
    mapHint+
    '<div class="row">'+(view.workers?button('workers','Worker duties','workers'):'')+(view.rival?button('retreat','Retreat','retreat'):'')+'</div></div>'+
    '<div><div class="pantryLine"><strong>'+s.sugar+' sugar · '+Math.floor(Math.max(0,fuel)/60)+'m '+Math.max(0,fuel)%60+'s left<span class="detail">'+pantry+'</span></strong>'+balance+'</div>'+
    '<div id="sites">'+available+'</div>'+
    (sites.length||hint?'<div class="orderCost">'+effect+'</div>':'')+
    advice+'</div></div>'+pullHTML(s,button)+routeReport(s)+harvestLink(s)
}

export function standingOrders(s,button,settings,expanded){
  const body=settings+satelliteHTML(s,button)+relocateHTML(s,button)
  return body?'<details id="standing"'+(expanded?' open':'')+'><summary>Standing orders</summary>'+body+'</details>':''
}

export function bindAtlas(s){
  const beetle=document.getElementById('beetle')
  beetle?.addEventListener('toggle',()=>{
    if(beetle.open)beetle.scrollIntoView({block:'nearest'})
  })
  const canvas=document.getElementById('atlas')
  const rows=[...document.querySelectorAll('[data-site]')]
  let selected
  const show=id=>{
    if(selected===id)return
    selected=id
    drawAtlas(canvas,s,id)
    for(const row of rows)row.classList.toggle('lit',Number(row.dataset.site)===id)
  }
  const hit=e=>{
    const box=canvas.getBoundingClientRect()
    return atlasHit(s,(e.clientX-box.left)*3200/box.width,(e.clientY-box.top)*2200/box.height)
  }
  canvas.onpointermove=e=>{
    const id=hit(e)
    canvas.style.cursor=id===null?'default':'pointer'
    show(id)
  }
  canvas.onclick=e=>{
    const id=hit(e)
    if(id===null)return
    show(id)
    rows.find(r=>Number(r.dataset.site)===id)?.scrollIntoView({block:'nearest'})
  }
  for(const row of rows)row.onpointerenter=()=>show(Number(row.dataset.site))
  show(s.focus)
}
