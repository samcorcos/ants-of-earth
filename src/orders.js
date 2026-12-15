import {pullHTML} from './drag.js'
import {icon} from './icons.js'
import {hidingJam} from './kitchen.js'
import {strong} from './descent.js'
import {routeReport,soloCarrier} from './haul.js'
import {plumReport} from './border.js'
import {harvestLink} from './harvest.js'
import {pantryTime} from './economy.js'
import {reserveLabel} from './reasons.js'
import {distressQueue} from './distress.js'
import {drawAtlas,atlasHit} from './atlas.js'
import {planRoute} from './trail.js'
import {searchHTML as relocateHTML} from './resettle.js'
import {satelliteHTML} from './satellite.js'
import {autoForager,roseCost} from './staffing.js'

function rushCost(s,hands,realm){
  // Only these jobs are redirected by Assign. Loaded workers finish their
  // trip first. A task such as nursing can still take priority on Auto.
  const ready=hands.filter(a=>!a.load&&['idle','scout','forage','waiting'].includes(a.task)).length
  const crew=ready?(ready===1?'One worker':'Up to '+ready+' workers')+' can switch now.':'Workers finish their current jobs first.'
  if(realm?.trips.some(t=>t.kind==='theft'&&t.to===realm.active)){
    const raid=distressQueue(realm).find(q=>q.kind==='raid'&&q.id===realm.active)
    const defense=realm.nodes.find(n=>n.id===realm.active)?.defense||0
    if(raid&&defense<(s.shaft?2:1))
      return '<b class="alarm">Red raid in '+raid.seconds+'s.</b> '+crew+' A rush can leave the gate open. Use Send me for one trip.'
  }
  return crew+' Spare workers stop scouting and escorting. Specialists keep their roles.'
}

export function ordersHTML(s,button,view={workers:true,rival:true},realm){
  const sites=s.foods.filter(f=>f.seen&&f.amount)
  // Keep the selected route and the last known sugar source within reach.
  // Preserve the numbering on the map and the saved patch list.
  const fruit=sites.filter(f=>f.kind==='sugar')
  const last=fruit.length===1?fruit[0]:null
  const plum=plumReport(s)
  const priority=f=>f.id===s.focus?0:f===last||f.id===plum?.food?1:2
  sites.sort((a,b)=>priority(a)-priority(b))
  const workers=s.ants.filter(a=>!a.rival)
  const fuel=pantryTime(s,workers.length)
  const current=workers.find(a=>a.id===s.player)
  const hands=workers.filter(autoForager)
  // Digging can unlock Orders before the first sister and the Auto control.
  // A lone survivor later in the game can still use Auto immediately.
  const queue=!view.workers&&!hands.length&&s.issued===1&&s.brood.some(b=>b.stage==='pupa')
  const focusCost=hands.length?'Ignores alarms':queue?'After emergence':'Needs Auto'
  const focused=s.focus>=0
  const pantry=reserveLabel(s)
  const effect=queue?
    (current.load?'Unload before using Send me. ':'Use Send me for a trip now. ')+
    'After emergence, Auto workers rush the queued patch even through alarms.'+
    (s.firstTrip?' The first trip set in Brood takes priority if safe.':''):
    !hands.length?roseCost(s)||'Assign a generalist or carrier to Auto before sending the colony.':
    rushCost(s,hands,realm)
  function site(f){
    const repeating=current.haul?.source===f.id
    const partner=f.heavy&&!strong(current)
    const helper=partner&&soloCarrier(s,f)
    const plan=planRoute(s,f,f.planned?.points)
    const alert=f.id===0&&hidingJam(s)&&s.focus===0?' · Focus paused until 115s':f.alarm>s.time?' · Alarm':plan.risk?' · Rival':plan.hot?' · Hot':''
    const number='<b class="'+f.kind+'">'+(f.id+1)+'</b>'
    const repeat=helper?'repeat:'+f.id+':'+helper.id:partner||repeating?'':'repeat:'+f.id
    const edit=f.planned?'Edit trail':'Plan trail'
    const command=f.id===s.focus?'Release focus':queue?'Queue colony':'Send colony'
    const hint=helper?'Hold: Worker '+String(Number(helper.number)).padStart(2,'0')+' solo':repeat?'Hold to repeat':partner?'Needs help':'One trip'
    return '<div class="site list" data-site="'+f.id+'" data-repeat="'+repeat+'">'+number+
      '<span><b>'+(f.id===plum?.food?'Border plum':f.name)+'</b> · '+f.amount+
      '<span class="detail">'+plan.seconds+'s'+(helper?' · Pair for you':partner?' · Pair':f.heavy?' · Solo':'')+alert+(repeating?' · Repeating':'')+(f===last?' · Only known sugar':'')+'</span></span>'+
      '<button class="editTrail'+(f.planned?' marked':'')+'" data-act="plan:'+f.id+'" title="'+edit+'" aria-label="'+edit+' for '+f.name+'">'+icon('map')+'</button>'+
      button('go:'+f.id,'Send me<span>'+hint+'</span>',null,'dispatchSelf')+
      button(f.id===s.focus?'balance':'focus:'+f.id,command+'<span>'+(f.id===s.focus?'Restore balance':focusCost)+'</span>',null,'dispatchColony'+(f.id===s.focus?' active':''))+'</div>'
  }
  const available=sites.length?sites.map(site).join(''):'<p>Follow a gold or coral scent outside the nest to find food.</p>'
  const advice=plum?'<div class="detail"><b>'+plum.title+' · Last seen '+plum.marks+'</b><br>'+plum.next+
    (plum.flight?button('site:house','Review flight'):'')+'</div>':''
  const balance=focused?button('focus:-1','Restore balance','auto'):
    '<button disabled class="balanced">Balance on</button>'
  return '<div class="ordersGrid"><div><canvas id="atlas" width="840" height="578"></canvas>'+
    (sites.length?'<span class="detail">Hold Send me or Shift-click to repeat a solo trip. Draw trails with the map icon.</span>':'')+
    '<div class="row">'+(view.workers?button('workers','Worker duties','workers'):'')+(view.rival?button('retreat','Retreat','retreat'):'')+'</div></div>'+
    '<div><div class="pantryLine"><strong>'+s.sugar+' sugar · '+Math.floor(Math.max(0,fuel)/60)+'m '+Math.max(0,fuel)%60+'s left<span class="detail">'+pantry+'</span></strong>'+balance+'</div>'+
    '<div id="sites">'+available+'</div>'+
    (sites.length?'<div class="orderCost">'+effect+'</div>':'')+
    advice+'</div></div>'+pullHTML(s,button)+routeReport(s)+harvestLink(s)
}

export function standingOrders(s,button,settings,expanded){
  const body=settings+satelliteHTML(s,button)+relocateHTML(s,button)
  return body?'<details id="standing"'+(expanded?' open':'')+'><summary>Standing orders</summary>'+body+'</details>':''
}

export function bindAtlas(s,action){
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
  for(const row of rows){
    row.onpointerenter=()=>show(Number(row.dataset.site))
    const send=row.querySelector('.dispatchSelf'),repeat=row.dataset.repeat
    if(!repeat)continue
    let start
    send.onpointerdown=e=>{if(e.button===0)start=e.timeStamp}
    send.onpointercancel=()=>{start=null}
    send.onclick=e=>{
      const held=e.detail&&start!=null&&e.timeStamp-start>=450
      start=null
      if(!held&&!e.shiftKey)return
      e.stopPropagation()
      action(repeat)
    }
    send.onkeydown=e=>{
      if(!e.shiftKey||!['Enter',' '].includes(e.key))return
      e.preventDefault()
      e.stopPropagation()
      action(repeat)
    }
  }
  show(s.focus)
}
