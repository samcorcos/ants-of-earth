// Joint stores travel on the same trails as normal supplies. Only the
// invited endpoint may be independent. Kin never become free relay sites.
import {supplyRoute,supplyTime} from './supply.js'
import {failedStop,shipmentReport} from './shipment.js'
import {scentBarrier} from './scent.js'
import {endCaretaking} from './caretaker.js'
import {turnedAway} from './estrangement.js'
import {kinTarget,flightForecast} from './kin-flight.js'
import {leavingBlock} from './campaign.js'

const cargo=(kind,barrier)=>kind==='kinReturn'?(barrier?1:2):(barrier?4:6)
const name=(w,id)=>w.nodes.find(n=>n.id===id).name
export function kinTerms(w,a,n,cost){
  if(a===n||a.owner!=='us'||!a.sim||a.sim.over||n.owner!=='kin'||!n.sim||n.sim.over)
    return {reason:'Choose an independent branch'}
  const pending=w.trips.find(t=>t.kinEndpoint===n.id&&!t.interrupted)
  if(pending)return {reason:(pending.kind==='reunite'?'Reunion party':pending.kind==='supply'?'Harvest gift':'Exchange')+' on the trail · '+Math.ceil((1-pending.progress)*pending.duration)+'s'}
  const out=supplyRoute(w,a.id,n.id,n.id)
  if(!out)return {reason:'No open trail from '+a.name+'. Visit a closer nest, wait for traffic or back this branch instead.'}
  const booked={...w,trips:[...w.trips,{route:out,kinEndpoint:n.id}]}
  const back=supplyRoute(booked,n.id,a.id,n.id)
  // Keep the same two-protein reserve as independent flights. A trade
  // cannot spend an announced queen's ration to cancel her departure.
  const target=n.intent&&w.nodes.find(b=>b.id===n.intent.to)
  const reserve=2+(target?cost(target).protein:0)
  return {out,back,reserve,eta:supplyTime(out),sugar:cargo('exchange',scentBarrier(w,out)),protein:back&&cargo('kinReturn',scentBarrier(w,back))}
}

export function kinOrder(w,a,n,kind,send,log,cost){
  const {reason,out,back,reserve,eta}=kinTerms(w,a,n,cost)
  if(reason)return reason
  const unite=kind==='reunite'
  if(!unite&&!back)return 'Wait for the return trail to clear'
  if(unite&&a.sim.sugar<12)return 'Set aside twelve sugar for reunion'
  if(!unite&&n.sim.protein<2+reserve)return n.name+' keeps '+reserve+' protein in reserve'
  if(!unite&&a.sim.sugar<6)return 'Trade requires six sugar here'
  const extra=route=>({route,kinEndpoint:n.id,relayStart:w.tick})
  a.sim.sugar-=unite?12:6
  send(w,a,n,kind,eta,extra(out))
  if(unite)return log(w,'Reunion party to '+n.name+' · '+eta+'s until arrival',n.id)
  // Both parties leave now. Each delivery depends on its own route.
  n.sim.protein-=2
  send(w,n,a,'kinReturn',supplyTime(back),{...extra(back),cargo:'protein'})
  return log(w,'Trading with '+n.name+' · sugar and protein on the trail',n.id)
}

export function kinArrival(w,t,n,log){
  const broken=t.interrupted||failedStop(w,t)
  if(t.kind==='supply'&&t.packedBy!=null)shipmentReport(w,t,!broken)
  if(broken)return log(w,'Kin party lost contact at '+name(w,broken),t.from)
  const what=t.cargo||'sugar',amount=cargo(t.kind,t.barrier)
  n.sim[what]+=amount
  // If stewardship changed en route, the original settlement still
  // receives the goods. Never release a managed worker a second time.
  if(t.kind==='reunite')delete n.kinHold
  if(t.kind==='reunite'&&n.owner==='kin'){
    endCaretaking(n)
    delete n.intent
    n.owner='us'
  }
  if(t.barrier){
    n.refusal={...t.barrier,time:w.time,kind:what,delivered:amount}
    turnedAway(w,t)
  }else delete n.refusal
  return log(w,n.name+(t.kind==='reunite'?' rejoined · ':' received ')+amount+' '+what+(t.barrier?' after a scent refusal':''),n.id)
}

export const careOnReturn=n=>n.delegated?
  ' After reunion, choose Delegate care again at '+n.name+' for free.':''

function backingAdvice(w,a,n){
  if(a.id!==w.active)return
  if(leavingBlock(w,a))return 'You cannot switch branches until travel and threats at '+a.name+' clear.'
  if(n.sim.sugar<12||a.sim.sugar>=12)return
  // After a switch the kin endpoint changes. A relay's familiar worker
  // may only be able to guide the original owner through the gap.
  const swapped={...w,active:n.id,nodes:w.nodes.map(b=>b.id===a.id?{...b,owner:'kin'}:
    b.id===n.id?{...b,owner:'us'}:b)}
  if(!supplyRoute(swapped,n.id,a.id,a.id))return
  return 'Back '+n.name+' to stop this flight. Then '+n.name+' can pay 12 sugar to reunite '+a.name+'.'
}

export function kinHTML(w,a,n,button,cost){
  const {reason,out,back,reserve,eta,sugar,protein}=kinTerms(w,a,n,cost)
  const target=kinTarget(w,n)
  let warning=''
  if(target){
    const left=n.intent.at-w.time
    const party=w.trips.find(t=>t.kind==='reunite'&&t.kinEndpoint===n.id&&!t.interrupted)
    const response=party?((1-party.progress)*party.duration<=left+1e-5?'Reunion due before departure.':'Reunion due after departure.'):
      !reason&&left+1e-5>=eta&&a.sim.sugar>=12?'Reunite now to stop this flight.':
      (!reason&&backingAdvice(w,a,n))||'Reunion cannot stop her from here right now. Back this branch from a free nest or let her fly.'
    warning='<p class="alarm">Queen for '+target.name+' in '+Math.max(0,Math.ceil(left-1e-5))+'s. '+
      flightForecast(w,n,target)+' '+response+'</p>'
  }
  if(reason)return warning+'<p>'+reason+'</p>'
  const trade=n.sim.protein<2+reserve?'Trade needs '+(reserve+2)+' protein · kin keep '+reserve:
    !back?'Return trail blocked':'Trade 6 sugar for 2 protein · '+protein+' back in '+supplyTime(back)+'s'
  return '<p>'+out.map(id=>name(w,id)).join(' → ')+' · '+eta+'s<br>Send 6 sugar. '+sugar+' arrive'+
    (sugar<6?' after scent refusal':'')+'. Reunion uses 6 more to join the nests.</p>'+warning+
    button('exchange:'+n.id,trade,'',!back||a.sim.sugar<6||n.sim.protein<2+reserve)+
    button('reunite:'+n.id,'Reunite · 12 sugar · '+eta+'s','',a.sim.sugar<12)
}
