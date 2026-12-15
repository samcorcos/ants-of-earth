import {firstTripHTML} from './first-trip.js'
import {hidingJam} from './kitchen.js'
import {strong} from './descent.js'
import {routeReport,soloCarrier} from './haul.js'
import {plumReport} from './border.js'
import {harvestLink} from './harvest.js'
import {pantryTime} from './economy.js'
import {drawAtlas,atlasHit} from './atlas.js'
import {planRoute} from './trail.js'
import {searchHTML} from './resettle.js'
import {satelliteHTML} from './satellite.js'

export function ordersHTML(s,button){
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
  const name='Worker '+String(current.number??current.id+1).padStart(2,'0')
  const lifting=sites.some(f=>f.heavy&&!strong(current)&&soloCarrier(s,f))
  function site(f){
    const repeating=current.haul?.source===f.id
    const partner=f.heavy&&!strong(current)
    const helper=partner&&soloCarrier(s,f)
    const plan=planRoute(s,f,f.planned?.points)
    const alert=f.id===0&&hidingJam(s)&&s.focus===0?' · Focus paused until 115s':f.alarm>s.time?' · Alarm':plan.risk?' · Rival':plan.hot?' · Hot':''
    const number='<b class="'+f.kind+'">'+(f.id+1)+'</b>'
    return '<div class="site list" data-site="'+f.id+'">'+number+
      '<span><b>'+(f.id===plum?.food?'Border plum':f.name)+(partner?' · Pair':f.heavy?' · Solo':'')+'</b> · '+f.amount+
      '<span class="detail">'+plan.seconds+'s trip'+alert+(helper?' · #'+helper.number+' lifts alone':'')+(repeating?' · Repeating':'')+(f===last?' · Only known sugar':'')+'</span></span>'+
      button('go:'+f.id,'Go')+(helper?button('repeat:'+f.id+':'+helper.id,'Repeat #'+helper.number):partner||repeating?'':button('repeat:'+f.id,'Repeat'))+button('plan:'+f.id,f.planned?'Edit trail':'Trail')+
      button('focus:'+f.id,s.focus===f.id?'Selected':'Focus',null,s.focus===f.id?'active':'')+'</div>'
  }
  const available=sites.length?sites.map(site).join(''):'<p>Discover a patch of food to organize a trail. Follow a gold or coral scent outside the nest.</p>'
  const advice=plum?'<b>'+plum.title+' · Last seen '+plum.marks+'</b><br>'+plum.next+
    (plum.flight?button('site:house','Review flight'):
      s.foods[plum.food].amount?' Red can erase marks. Go for one trip. Focus + Auto repeats it.':''):
    sites.length?'Go once or draw a Trail. Focus directs free carriers.':''
  return '<div class="ordersGrid"><div><canvas id="atlas" width="840" height="578"></canvas>'+
    (sites.length?'<span class="detail">Select a number · Gold for fruit · Coral for prey</span>':'')+
    '<div class="row">'+button('workers','Worker duties','workers')+button('retreat','Retreat','retreat')+'</div></div>'+
    '<div>'+firstTripHTML(s)+'<strong>'+s.sugar+' sugar · '+Math.floor(Math.max(0,fuel)/60)+' min '+Math.max(0,fuel)%60+'s of food at current size</strong>'+
    (advice?'<span class="detail">'+advice+'</span>':'')+
    '<div class="list"><span>Balance sugar and protein</span>'+button('focus:-1',s.focus===-1?'Selected':'Balance','auto',s.focus===-1?'active':'')+'</div>'+
    (lifting?'<span class="detail">Give a large sister a beetle route with Repeat. Focus the others on a second patch.</span>':
      sites.some(f=>!f.heavy||strong(current))?'<span class="detail"><strong>Repeat</strong> sends '+name+' until the patch empties or danger interrupts. Shift-click known food to start or stop.</span>':'')+
    routeReport(s)+
    harvestLink(s)+satelliteHTML(s,button)+searchHTML(s,button)+'<div id="sites">'+available+'</div></div></div>'
}

export function bindAtlas(s){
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
