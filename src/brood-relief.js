import {searchOrder} from './search.js'
import {supplyRoute,supplyTime} from './supply.js'
import {scentBarrier} from './scent.js'

const live=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const feeding=n=>live(n)&&n.sim.protein===0&&n.sim.larvae>0
const elapsed=(w,n)=>n.sim.shortSince==null?0:Math.floor(w.time-n.sim.shortSince+1e-5)
const moving=(w,n)=>w.trips.some(t=>t.to===n.id&&t.kind==='supply'&&t.cargo==='protein'&&!t.interrupted)
const active=(w,n)=>feeding(n)&&elapsed(w,n)>=90&&!moving(w,n)&&
  !n.sim.ants.some(a=>!a.rival&&!a.visiting&&a.load==='protein')

export function broodClock(w,n){
  if(!feeding(n)){
    if(n.sim?.shortSince!=null)delete n.sim.shortSince
    return
  }
  n.sim.shortSince??=w.time
}
function donor(w,n,a){
  if(!live(a)||a===n||a.sim.protein<5||a.sim.climate?.closed)return
  const route=supplyRoute(w,a.id,n.id)
  if(!route)return
  const eta=supplyTime(route)
  return {a,route,eta,amount:scentBarrier(w,route)?2:3}
}

// A player may bridge a gap from existing stores. A long-term supply line
// still needs to be taught at a source with a real returning protein carrier.
export function broodAlert(w,n,full){
  if(!w.unlocked||!active(w,n))return
  const s=n.sim,crew=s.ants.filter(a=>!a.rival&&!a.visiting)
  const scouts=crew.filter(a=>a.task==='scout').length
  const mins=Math.floor(elapsed(w,n)/60)
  const status=s.larvae+' waiting · '+scouts+' searching · '+crew.length+' workers'
  const alert={kind:'brood',id:n.id,priority:(crew.length<4||mins>=5)?0.5:2,
    title:'No protein · '+n.name,status,
    detail:'Larvae have waited '+mins+' min. Without a meal they cannot replace aging workers. Check the savory scents or teach a protein route at another nest.',
    actions:'<button data-act="visit:'+n.id+'">Visit nest</button>'}
  if(!full)return alert
  if(s.searchPolicy!=='fan'){
    alert.actions+='<button data-act="sweepBrood:'+n.id+'">Fan out · change search here</button>'
    alert.detail+=' Spread scouts across new ground at the cost of revisiting familiar trails. This changes future searches for all foods.'
  }else alert.detail+=' Scouts already fan out. Check their paths before sending more food.'
  const offers=w.nodes.map(a=>donor(w,n,a)).filter(Boolean)
  offers.sort((x,y)=>y.amount-x.amount||x.eta-y.eta||y.a.sim.protein-x.a.sim.protein)
  if(!offers.length){
    alert.detail+=' No open donor with five protein.'
    return alert
  }
  const {a,amount,eta}=offers[0]
  alert.detail+=' '+a.name+' keeps '+(a.sim.protein-3)+' protein.'+(amount===2?' Scent mismatch costs one load.':'')
  alert.actions+='<button data-act="feedBrood:'+n.id+':'+a.id+'">Send 3 from '+a.name+' · '+amount+' arrive in '+eta+'s</button>'
  return alert
}
export function sendBrood(w,n,source,send,log){
  if(!active(w,n))return 'Check the nursery again before sending'
  const option=donor(w,n,w.nodes.find(a=>a.id===source))
  if(!option)return 'The donor or route is no longer available'
  const {a,route,eta}=option
  a.sim.protein-=3
  send(w,a,n,'supply',eta,{route,cargo:'protein'})
  return log(w,a.name+' sent protein to '+n.name+' · '+eta+'s',n.id)
}

export function sweepBrood(w,n,log){
  if(!active(w,n))return 'Check the nursery again before changing search'
  searchOrder(n.sim,'fan')
  return log(w,n.name+' scouts will fan out on their next search. Change the pattern in Orders.',n.id)
}
