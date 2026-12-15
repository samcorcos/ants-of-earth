// A donor may either commit to one sister or answer the first pantry that
// cannot cover the next journey. Dispatch after dedicated routes have acted.
import {pantryTime} from './economy.js'
import {supplyRoute,supplyTime} from './supply.js'
import {scentBarrier} from './scent.js'

const live=n=>n.owner==='us'&&n.sim&&!n.sim.over
export const shareMin=16,aidBelow=7,buffer=35,lookAhead=110
export const trigger=eta=>Math.min(lookAhead,eta+buffer)
export const dedicatedReady=(w,a,n)=>a.sim.sugar>=shareMin&&n?.owner==='us'&&
  n.sim.sugar<aidBelow&&!w.trips.some(t=>t.kind==='supply'&&t.to===n.id)
export const runway=n=>pantryTime(n.sim,n.sim.ants.filter(a=>!a.rival&&!a.visiting).length)

export function reliefChoice(w,a){
  if(!live(a)||a.sim.sugar<shareMin||a.sim.climate?.closed)return
  const options=[]
  for(const n of w.nodes){
    if(a===n||!live(n)||n.sim.sugar>=shareMin)continue
    if(w.trips.some(t=>t.kind==='supply'&&t.to===n.id&&!t.interrupted&&t.cargo!=='protein'))continue
    const left=runway(n)
    if(left>lookAhead)continue
    const route=supplyRoute(w,a.id,n.id)
    if(!route)continue
    const eta=supplyTime(route)
    if(left>trigger(eta))continue
    const cargo=scentBarrier(w,route)?4:6
    options.push({n,route,eta,left,cargo})
  }
  // Avoid saving the closest nest by default. If two pantries would empty
  // together, favor a shorter, familiar route.
  return options.sort((x,y)=>x.left-y.left||y.cargo-x.cargo||x.eta-y.eta)[0]
}

export function reliefStep(w,send){
  // Only a donor within reach of its own threshold can answer. Match
  // multiple volunteers by urgency and travel rather than Atlas array order.
  if(!w.nodes.some(a=>a.respond))return
  const pending=w.nodes.filter(a=>a.respond&&!a.aid)
  while(pending.length){
    const offers=pending.map(a=>({a,choice:reliefChoice(w,a)})).filter(x=>x.choice)
    if(!offers.length)break
    offers.sort((x,y)=>x.choice.left-y.choice.left||x.choice.eta-y.choice.eta||
      y.choice.cargo-x.choice.cargo||runway(y.a)-runway(x.a)||(x.a.id<y.a.id?-1:1))
    const {a,choice}=offers[0]
    pending.splice(pending.indexOf(a),1)
    const {n,route,eta,left,cargo}=choice
    a.sim.sugar-=6
    send(w,a,n,'supply',eta,{route})
    a.sim.relief={to:n.id,eta,left,cargo,time:Math.round(w.time),sent:(a.sim.relief?.sent||0)+6}
  }
}

export function reliefHTML(w,n){
  if(!w.nodes.some(b=>b!==n&&live(b)))return ''
  const last=n.sim.relief,who=w.nodes.find(b=>b.id===last?.to)
  const other=w.nodes.find(b=>b.id===n.aid)
  const title=n.respond?'Stop emergency sharing':other?'Replace relief to '+other.name+' with emergency sharing':'Share with the most urgent nest'
  return '<button data-act="respond:'+n.id+'" class="'+(n.respond?'active':'')+'">'+title+'</button>'+
    '<p class="detail">Send six sugar from stores of 16+ when a pantry has 35 seconds or less to spare after travel. A returning forager could still beat the convoy.</p>'+
    (last&&who?'<p class="detail">Last dispatch to '+who.name+' · '+last.left+'s of food, '+last.eta+'s journey · '+last.cargo+' expected. Sent '+last.sent+' sugar in total.</p>':'')
}
