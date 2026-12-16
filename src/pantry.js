import {washHTML} from './markers.js'
import {carePriority,trailConflict} from './caretaker.js'
import {interruption,warningHTML,backupOffers} from './backup-aid.js'
import {order,site,packing,convoyMin} from './campaign.js'
import {shareMin,aidBelow,trigger,runway,reliefChoice,dedicatedReady} from './relief.js'
import {supplyRoute,supplyTime} from './supply.js'
import {scentBarrier} from './scent.js'
import {grainRelief,millOnce,sugarBeforeLoss} from './grain-relief.js'
import {starvationTime,lowSugarTime,sugarCarriers} from './economy.js'

const live=n=>n.owner==='us'&&n.sim&&!n.sim.over
const clock=t=>t<90?t+'s':Math.floor(t/60)+'m '+t%60+'s'
const sugar=t=>t.kind==='supply'&&!t.interrupted&&t.cargo!=='protein'
const arrival=t=>Math.max(1,Math.ceil((1-t.progress)*t.duration-1e-6))
const amount=t=>t.barrier?4:6
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

// The pantry list and a breaking supply line should agree on the first
// convoy due and the remaining food. Each estimate excludes future harvests.
export function pantryStatus(w,n){
  const s=n.sim,tray=s.lineage?.economy?.tray,sprouts=tray?.ripe?tray.left:0
  const empty=!s.sugar&&!sprouts
  const left=runway(n)
  const due=w.trips.filter(t=>sugar(t)&&t.to===n.id).sort((a,b)=>arrival(a)-arrival(b))[0]
  const loss=Math.max(0,Math.ceil(starvationTime-(empty?s.hungry||0:0)))
  const needs=empty||left<=lowSugarTime&&(!due||arrival(due)>=left)
  return {n,left,empty,due,loss,needs,sprouts,
    incoming:due&&{sugar:amount(due),seconds:arrival(due)}}
}

function rank(w){
  const rows=w.nodes.filter(live).map(n=>pantryStatus(w,n))
  return rows.sort((a,b)=>Number(b.needs)-Number(a.needs)||a.left+a.loss-b.left-b.loss)
}

// Early Atlas hides standing routes, but a hungry nest can still request aid.
export function needsShipment(w,n){
  const rows=rank(w)
  return rows.length>1&&rows.some(r=>r.n===n&&r.needs&&!r.due)
}

let stamp,world
export function drawPantry(w,modal){
  const el=document.getElementById('stockWatch')
  if(!w.unlocked){world=null;el.hidden=true;return}
  const key=[Math.floor(w.tick/30),w.active,w.trips.length,modal].join(':')
  if(world===w&&stamp===key)return
  world=w
  stamp=key
  const rows=rank(w)
  el.hidden=rows.length<2
  if(el.hidden)return
  const {n,left,empty,due,loss,needs}=rows.find(x=>x.n.id!==w.active)
  const gap=!needs&&interruption(w)
  if(gap){
    el.className='low'
    el.innerHTML='<b>'+esc(gap.n.name)+' · supply</b><span>'+esc(gap.a.name)+' stalled</span>'
    el.title='Review stalled shipments and urgent aid'
    return
  }
  const count=sugarCarriers(n.sim).length
  const note=due?'+'+amount(due)+' in '+arrival(due)+'s':count?count+' carrying':''
  const timing=empty?'Loss in '+loss+'s':left?'~'+clock(left):'Sugar depleted'
  el.className=empty?'empty':needs?'low':''
  el.innerHTML='<b>'+esc(n.name)+' · '+n.sim.sugar+' sugar</b><span>'+timing+(note?' · '+note:empty||!left?'':' to empty')+'</span>'
  el.title='Compare sugar and aid. '+n.name+(empty?' may lose a worker in '+loss+'s.':' has about '+left+'s of food at current staffing.')+' Incoming food is separate.'
}

function delivery(w,n){
  return w.nodes.filter(a=>live(a)&&a!==n).map(a=>{
    const route=supplyRoute(w,a.id,n.id)
    if(!route)return
    return {a,eta:supplyTime(route),...packing(a.sim,route),cargo:scentBarrier(w,route)?4:6,stock:a.sim.sugar}
  }).filter(Boolean).sort((x,y)=>Number(y.stock>=shareMin)-Number(x.stock>=shareMin)||
    Number(y.stock>=convoyMin)-Number(x.stock>=convoyMin)||y.cargo-x.cargo||x.time-y.time||
    Number(y.a.id===w.active)-Number(x.a.id===w.active)||y.stock-x.stock)[0]
}

function granary({n,due}){
  const g=grainRelief(n.sim)
  if(!g)return ''
  const count=g.amount+g.left
  const tray=n.sim.lineage.economy.tray
  const caveat=g.thin?'Upkeep could take the last seed immediately. ':
    g.risk&&due&&sugarBeforeLoss(n.sim,due)?'A convoy is due before a loss. ':
    g.risk?'A worker could be lost first. ':'Heat is due before a loss. '
  return '<p><b>'+count+' dry seed'+(count===1?'':'s')+'</b> · Weather reserve opens in '+g.heat+'s · up to '+g.later+' sugar. '+caveat+
    (tray?'To recover '+tray.n+' damp seeds, choose Return seeds in Lineage before they sprout. Setup sugar stays spent.':'')+'</p>'+
    '<div class="row"><button data-act="pantries:mill:'+n.id+':'+g.key+'">Mill '+g.amount+' now · +'+g.amount+' sugar</button>'+
    '<span>'+g.left+' dry left · keep Weather reserve</span></div>'
}

function actions(w,row){
  const {n,due,empty,loss}=row
  const offer=due?null:delivery(w,n)
  const button=(mode,label)=>'<button data-act="pantries:'+mode+':'+n.id+':'+(offer?.a.id||'')+'">'+label+'</button>'
  const own=n.id===w.active
  const visit=own?'':'<button data-act="visit:'+n.id+'">Visit</button>'
  const care=button('delegate',n.delegated?'Stop delegated care':'Delegate nest care')
  let help=''
  if(offer){
    const {a,eta,time,cost,cargo,stock}=offer
    const to=a.aid&&site(w,a.aid)
    const next=reliefChoice(w,a)
    const sharing=to?'Dedicated to '+esc(to.name):a.respond?'Urgent first':'Manual shipments'
    const dedicated=to===n
    const urgentHint=a.sim.climate?.closed?'Urgent aid waits for weather to clear.':next?'Urgent first picks '+esc(next.n.name)+' now.':'Urgent first checks here at '+trigger(eta)+'s left.'
    const ready=dedicated&&dedicatedReady(w,a,n)||a.respond&&next?.n===n
    help='<p><b>'+esc(a.name)+' · '+stock+' sugar</b> · '+sharing+(ready?' · ready on resume':'')+'</p>'
    if(stock>=convoyMin){
      help+='<div class="row">'+button('send','Send '+cost+' now · '+time+'s')+
        '<span>'+ (stock-cost)+' stay · '+cargo+' arrive'+(empty&&time>=loss?' · late':'')+'</span></div>'
    }else help+='<p>Need '+convoyMin+' sugar to pack a convoy.</p>'
    help+='<div class="row">'+button('aid',dedicated?'Stop dedicated aid':'Dedicate to '+esc(n.name))+
      button('respond',a.respond?'Stop urgent aid':'Urgent first')+'</div>'+
      '<p class="detail">One rule per donor with '+shareMin+'+ sugar. Dedicated sends below '+aidBelow+' here. '+urgentHint+'</p>'
  }else if(!due)help='<p>Routes busy or cut off.</p>'
  return washHTML(w,n,true)+granary(row)+help+'<div class="row">'+care+visit+'</div>'+
    '<p class="detail">'+(n.sim.care?.active?esc(carePriority(n.sim))+'. ':'')+'Care assigns free workers and spends on protection. It sends no convoys.</p>'+
    trailConflict(n)
}

export function pantryHTML(w,notice,target){
  const rows=rank(w)
  const lead=rows.find(x=>x.n.id===target)||rows.find(x=>x.n.id!==w.active)||rows[0]
  return '<section class="sugar-view">'+(notice?'<p role="status">'+esc(notice)+'</p>':'')+
    warningHTML(w)+'<small>PAUSED · TIME TO EMPTY WITHOUT DELIVERIES</small>'+rows.map(r=>{
      const {n,empty,left,due,loss,sprouts}=r
      const count=sugarCarriers(n.sim).length
      const label=esc(n.name)+' · '+n.sim.sugar+' sugar'+(sprouts?' + '+sprouts+' sprouts extra':'')+' · '+(empty?'worker loss in '+loss+'s':'~'+clock(left))
      const inbound=(count?count+' carrying':'No fruit carried')+(due?' · '+amount(due)+' from '+esc(site(w,due.from).name)+' in '+arrival(due)+'s':'')
      return '<details '+(r===lead?'open':'')+'><summary>'+label+'<span>'+inbound+(n.id===w.active?' · here':'')+'</span></summary>'+actions(w,r)+'</details>'
    }).join('')+'</section>'
}

export function pantryOrder(w,key){
  stamp=null
  const [,mode,to,from]=key.split(':')
  const row=rank(w).find(r=>r.n.id===to)
  if(!row)return 'That nest is unavailable.'
  if(mode==='mill'){
    const g=millOnce(row.n.sim,from)
    return g?row.n.name+' · +'+g.amount+' sugar · '+g.left+' dry left · Weather reserve kept.':'Check the granary again.'
  }
  if(mode==='backup'||mode==='unback'){
    const gap=interruption(w)
    const offer=gap&&gap.n===row.n&&backupOffers(w,gap).find(x=>x.b.id===from)
    if(!offer||offer.b.id!==from||!!offer.b.respond!==(mode==='unback'))return 'The route has changed.'
    return order({...w,active:from},'respond',from)
  }
  if(mode==='delegate')return order(w,'delegate',to)
  const offer=delivery(w,row.n)
  if(!offer||row.due||offer.a.id!==from||!['send','aid','respond'].includes(mode))return 'The route has changed.'
  return order({...w,active:from},mode==='send'?'supply':mode,mode==='respond'?from:to)
}
