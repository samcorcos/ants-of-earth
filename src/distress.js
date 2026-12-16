import {raiding,raidClock,gateStatus,inField} from './raids.js'
import {independentArrival} from './kin-journey.js'
import {lastShift} from './last-shift.js'
import {pantryTime} from './economy.js'
import {kinWarning} from './kin-flight.js'
import {broodAlert} from './brood-relief.js'
import {scentWarning} from './estrangement.js'
import {shortage} from './shortage.js'
// Rebuild alerts from live tasks and the time-stamped campaign log. No wall
// clock, extra event stream or independent save format to get out of sync.
import {seasonForecast,seasonOrder} from './seasons-long.js'
import {grainRelief} from './grain-relief.js'
import {site,order} from './campaign.js'
import {ecologyOrder} from './ecology.js'

const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const button=(key,label,off=false)=>'<button data-act="'+key+'"'+(off?' disabled':'')+'>'+label+'</button>'
const eta=t=>Math.max(0,Math.ceil((1-t.progress)*t.duration-1e-6))
function logKind(e){
  if(/^(?:\d+ workers?|One worker) (?:settled at|returned to)|^The migration was lost/.test(e.text))return 'settled'
  if(/scattered Red at |Guards repelled Red at |^Red took \d+ sugar from /.test(e.text))return 'result'
}

// An announcement shares one slot with first contact, survival and endings.
// Keep the ordinary hatch sound and card for small workforces. The Workers
// panel still records every emergence when the nursery gets busy.
export function birthPriority(s,event){
  const sister=s.ants.find(a=>!a.rival&&a.id===event.id)
  if(!sister)return 0
  if(sister.career?.frame?.raised||sister.career?.nurses?.some(n=>n.hand||n.trip))return 2
  return s.ants.filter(a=>!a.rival&&!a.visiting).length<6?1:0
}
const wellStocked=s=>s?.sugar>=7&&pantryTime(s,s.ants.filter(a=>!a.rival&&!a.visiting).length)>110
export function quietFruit(s,event){
  return event.kind==='info'&&event.text.startsWith('Fruit fell near ')&&wellStocked(s)
}
export function coveredNotice(e,w){
  // Successful repeat shipments stay in field reports. Keep a visible
  // receipt when a hungry nest needed the food to get back on its feet.
  if(w&&e?.text.endsWith(' received six sugar')){
    const s=site(w,e.id)?.sim
    if(s&&wellStocked({...s,sugar:s.sugar-6}))return true
  }
  return e&&(!!logKind(e)||e.text.includes(' turned away a carrier from ')||/^(Migration to |Red at |Red raiding |Rivals from .* raiding )/.test(e.text))
}

function raid(n,t){
  const s=n.sim, live=!!s.incursion
  const needed=s.shaft?2:1
  const ready=n.defense>=needed
  const watch=gateStatus(s)
  const building=!s.shaft&&s.ants.some(a=>!a.rival&&(a.task==='shaft'||a.job==='shaft'&&['home','tunnel'].includes(a.task)))
  const defend=button('post:'+n.id,'Post guard · 4',s.sugar<4)
  return {
    kind:'raid',id:n.id,live,seconds:eta(t),priority:live?0:1,
    title:'Raid · '+n.name,timing:raidClock(s,t),
    status:(t.side?t.side+(t.flank?' flank':'')+' · ':'')+n.defense+'/'+needed+' posts · '+s.sugar+' sugar',
    watch:watch?'Watch · '+watch:s.gateWatch?.size?'Watch · no party assigned':'',
    warning:building?'East shaft underway · 2 posts if open':'',
    detail:(t.field&&!live?'Red enters the yard first. The raid ends in '+eta(t)+'s. ':'')+
      (t.flank?'Their last party never returned. Red changed direction. Hold the entrance or move your rally point. ':'')+
      (ready?'Posts ready to block a breakthrough.':
      'Each guard post costs 4 sugar from this pantry. '+(s.shaft?'Two posts cover both entrances.':'One post covers the entrance.')+
      ' A breakthrough can cost up to '+(s.shaft?12:8)+' sugar.'),
    actions:(live||t.field?button('intercept:'+n.id,live?'Lead defense':'Meet Red'):button('inspectSite:'+n.id,'View site'))+(ready?'':defend)
  }
}
// Long seasons have an Atlas forecast. Surface just the last opportunity
// to shelter a crop, then bring back the warning if its pantry runs low.
function peak(w,n){
  const s=n.sim,f=seasonForecast(w,n)
  if(f.level!==2||f.peakIn>90||!f.peakLeft)return
  const prepare=f.peakIn>0&&!f.prepared
  if(!prepare&&s.sugar>=8)return
  const grain=grainRelief(s)
  return {
    kind:'peak',id:n.id,priority:1,seconds:f.peakIn||f.peakLeft,
    title:(f.event==='rain'?'Rain':'Drought')+(f.peakIn?' peaks':' eases')+' · '+n.name,
    status:s.sugar+' sugar · '+(prepare?s.protein+' protein':f.prepared?'Plum sheltered':'Send supplies'),
    detail:grain?'Weather reserve opens in '+grain.heat+'s. Compare milling here with incoming sugar.':
      prepare?'Exposed fruit disappears for nine minutes. For 8 sugar and 2 protein, a sheltered plum will ripen three loads every 45s. Rivals can collect them too.':
      'The pantry is running low. Use the Atlas to pledge supplies from another nest.',
    actions:button('inspectSite:'+n.id,'View site')+(grain?button('pantries::'+n.id,'Review sugar aid'):'')+
      (prepare?button('shelter:'+n.id,'Shelter plum',s.sugar<8||s.protein<2):'')
  }
}
function flood(n){
  const s=n.sim,e=s.ecology
  if(!e)return
  const age=e.age%150
  if(age<55||e.success&&e.secured&&wellStocked(s))return
  const high=age>=100
  const need=!e.secured&&!high
  const spill=s.events.findLast(event=>event.text.startsWith('Flood reached the lower pantry')&&s.time-event.time<=age-100+1)
  const risk=Math.ceil(s.sugar/2)
  const status=need?'At risk · '+risk+' of '+s.sugar+' sugar':
    high&&!e.secured?spill?.text.split(' · ').at(-1)||'Water over the lower bank':
      'High bank ready · '+s.sugar+' sugar'
  return {
    kind:'flood',id:n.id,priority:need?1:3,seconds:(high?150:100)-age,
    title:(high?'Flood recedes':'Flood arrives')+' · '+n.name,status,
    detail:need?'A porter needs time to reach high ground. A dam costs 2 sugar now. Keep one sugar safe for the creek challenge.':
      high&&!e.secured?'Deliver across the fallen log to help during the flood.':'Keep one sugar in the pantry until the water rises.',
    actions:button('inspectSite:'+n.id,'View site')+(need?button('dam:'+n.id,'Dam · 2 sugar',s.sugar<2):'')
  }
}

export function distressQueue(w,full=false){
  const items=[]
  const refused=scentWarning(w)
  if(refused)items.push(refused)
  for(const t of w.trips){
    if(t.kind!=='theft'&&t.kind!=='move')continue
    const n=site(w,t.to)
    if(n?.owner==='kin'){
      const risk=independentArrival(w,n,t)
      if(risk)items.push({...risk,kind:'kin',id:n.id,actions:button('inspectSite:'+n.id,'Review branch')})
      continue
    }
    if(n?.owner!=='us'||!n.sim||n.sim.over||t.destSeed!=null&&t.destSeed!==n.sim.seed)continue
    if(t.kind==='theft'){
      if(raiding(w,t))items.push(raid(n,t))
      else if(inField(w,t))items.push({
        kind:'raid',id:n.id,live:true,stranded:true,seconds:eta(t),priority:0,
        title:'Red still at '+n.name,timing:raidClock(n.sim,t),
        status:'No theft possible · workers can still be hurt',
        watch:gateStatus(n.sim),
        detail:'The raiders lost their base. Hold the entrance until they withdraw or take injured workers inside.',
        actions:button('intercept:'+n.id,'Lead defense')
      })
    }else{
      const count=t.party.length
      items.push({kind:'move',id:n.id,priority:2,seconds:eta(t),title:'Migration · '+n.name,
        status:count+(count===1?' sister':' sisters')+' from '+site(w,t.from).name,
        detail:'Workers '+t.party.map(a=>'#'+a.number).join(', ')+' have space reserved here.',
        actions:button('inspectSite:'+n.id,'View site')})
    }
  }
  for(const n of w.nodes){
    const kin=n.owner==='wild'&&kinWarning(w,n)
    if(kin)items.push(kin)
    const age=lastShift(w,n,full)
    if(age)items.push(age)
    const nursery=broodAlert(w,n,full)
    if(nursery)items.push(nursery)
    if(!n.sim?.pledge)continue
    const risk=shortage(w,n,full)
    if(risk)items.push(risk)
  }
  const creek=site(w,'creek')
  if(creek?.owner==='us'&&creek.sim&&!creek.sim.over){
    const alert=flood(creek)
    if(alert)items.push(alert)
  }
  if(w.climateStart!=null){
    for(const n of w.nodes){
      if(n.owner!=='us'||!n.sim||n.sim.over)continue
      const alert=peak(w,n)
      if(alert)items.push(alert)
    }
  }
  for(let i=w.log.length-1;i>=0;i--){
    const e=w.log[i]
    if(w.time-e.time>40)break
    const kind=logKind(e)
    if(kind)items.push({kind,id:e.id,priority:4,title:e.text,detail:'Reported '+Math.floor(w.time-e.time)+'s ago.',
      actions:button('inspectSite:'+e.id,'View site')})
  }
  return items.sort((a,b)=>a.priority-b.priority||a.seconds-b.seconds)
}

// Spend the threatened site's own supplies. Both actions revalidate the live
// alert, since a trip or flood can finish between rendering and clicking.
export function respond(w,action,id){
  const n=site(w,id)
  const alerts=distressQueue(w).filter(item=>item.id===id)
  if(action==='shelter'&&alerts.some(a=>a.kind==='peak'))return seasonOrder(w,'prepare',id)
  if(action==='post'&&alerts.some(a=>a.kind==='raid'&&!a.stranded)){
    if(n.defense>=(n.sim.shaft?2:1))return 'The entrances are already guarded.'
    return order({...w,active:id},'defend',id)
  }
  if(action==='dam'&&alerts.some(a=>a.kind==='flood')){
    return ecologyOrder(n.sim,'levee')?'Dam ready at '+n.name:'No dam needed or not enough sugar.'
  }
  return 'The situation has changed.'
}

function item(a,detail){
  return `<section class="d-${a.kind}">
    <div><b>${esc(a.title)}</b>${a.seconds!=null?'<time>'+esc(a.timing??a.seconds+'s')+'</time>':''}</div>
    ${a.status?'<span>'+esc(a.status).replace(/(\d+–\d+s) left$/, '<time>$1</time> left')+'</span>':''}
    ${a.watch?'<span>'+esc(a.watch)+'</span>':''}
    ${a.warning?'<span class="d-warning">'+esc(a.warning)+'</span>':''}
    ${detail?'<p>'+esc(a.detail)+'</p>':''}
    ${detail||a.kind==='raid'||a.kind==='scent'||a.kind==='flood'&&a.priority<3?'<div>'+a.actions+'</div>':''}
  </section>`
}
export function distressHTML(w,notice,brief=false){
  const alerts=distressQueue(w,true)
  return '<div class="d-queue">'+(notice?'<p role="status">'+esc(notice)+'</p>':'')+
    (brief?'':'<p>Time is paused. Post guards, build a dam or shelter a plum without leaving your nest. Leading a defense moves you to the threatened site and sets speed to 1×.</p>')+
    (alerts.map(a=>item(a,true)).join('')||'<p>All quiet.</p>')+'</div>'
}

let last,inPanel
function replace(root,html){
  if(!root||html===last)return
  // Preserve pointer presses and keyboard focus across the countdown,
  // including at 8× when a nominal second lasts only 125 ms.
  const clock=/<time>([^<]*)<\/time>/g
  if(last&&html&&last.replace(clock,'#')===html.replace(clock,'#')){
    const times=root.querySelectorAll('time')
    let i=0
    for(const [,value] of html.matchAll(clock))times[i++].textContent=value
    last=html
    return
  }
  last=html
  const focused=root.contains(document.activeElement)&&document.activeElement.dataset.act
  root.innerHTML=html
  if(focused)Array.from(root.querySelectorAll('button')).find(b=>b.dataset.act===focused)?.focus({preventScroll:true})
}

// The panel and HUD share a single mounted set of actions, so even when
// opening another window a second alert cannot erase the defense control.
export function drawDistress(w,modal,hidden){
  const root=document.getElementById('distress')
  if(!modal&&inPanel)document.querySelectorAll('#panel .d-panel,#panel .d-queue').forEach(el=>el.remove())
  inPanel=!!modal
  if(hidden||modal||!w.unlocked){
    replace(root,'')
    root.hidden=true
    return
  }
  const alerts=distressQueue(w)
  if(!alerts.length){
    replace(root,'')
    root.hidden=true
    return
  }
  root.hidden=false
  const heading=button('distress','Alerts · '+alerts.length)
  const compact=alerts.slice(0,3)
  replace(root,'<div class="d-heading">'+heading+(alerts.length>3?'<span>+'+(alerts.length-3)+' more</span>':'')+'</div>'+compact.map(a=>item(a,false)).join(''))
}
export function panelDistress(w){
  if(!w.unlocked)return ''
  const queue=distressQueue(w)
  if(!queue.length)return ''
  const lead=queue.find(a=>a.live)
  return '<div class="d-panel">'+button('distress','Alerts · '+queue.length)+
    (lead?button('intercept:'+lead.id,'Lead defense · '+esc(site(w,lead.id).name)+' · '+lead.seconds+'s'):'')+'</div>'
}
