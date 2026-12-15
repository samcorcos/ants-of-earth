import {mealWindow} from './last-shift.js'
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
  const status=s.larvae+(s.larvae===1?' larva':' larvae')+' · '+scouts+' searching · '+crew.length+(crew.length===1?' worker':' workers')
  const alert={kind:'brood',id:n.id,priority:(crew.length<4||mins>=5)?0.5:2,
    title:'No protein · '+n.name,status,
    detail:'Brood waiting for protein · '+mins+' min.',
    actions:'<button data-act="visit:'+n.id+'">Visit nest</button>'}
  if(!full)return alert
  const sugar=w.nodes.find(a=>live(a)&&a.sim.pledge?.to===n.id&&a.sim.pledge.kind==='sugar')
  if(sugar)alert.detail+=' '+sugar.name+' pledges sugar only.'
  if(!s.foods.some(f=>f.seen&&f.kind==='protein'&&f.amount))alert.detail+=' No known prey left.'
  if(s.searchPolicy!=='fan'){
    alert.actions+='<button data-act="sweepBrood:'+n.id+'">Fan out here</button>'
    alert.detail+=' Fan out explores fresh ground but delays revisits.'
  }else alert.detail+=' Scouts already fan out.'
  alert.actions+=nurseryOrders(w,n)
  const offers=w.nodes.map(a=>donor(w,n,a)).filter(Boolean)
  offers.sort((x,y)=>y.amount-x.amount||x.eta-y.eta||y.a.sim.protein-x.a.sim.protein)
  if(!offers.length){
    alert.detail+=' No open donor with five protein. Follow savory scents or teach another nest a protein route.'
    return alert
  }
  const {a,amount,eta}=offers[0]
  alert.detail+=mealWindow(n,eta)+' '+a.name+' keeps '+(a.sim.protein-3)+' protein.'+(amount===2?' Scent mismatch costs one load.':'')
  alert.actions+='<button data-act="feedBrood:'+n.id+':'+a.id+'">Send 3 from '+a.name+' · '+amount+' arrive in '+eta+'s</button>'
  if(a.sim.protein>=6&&!s.nurseryAid)
    alert.actions+='<button data-act="backNursery:'+n.id+':'+a.id+'">Send 3 now · repeat from '+a.name+' at 6+ protein</button>'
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

// The receiving nest can ask one named donor to keep covering future gaps.
// The order never redirects an existing pledge or overrides an occupied lane.
export function backNursery(w,n,source,send,log){
  if(!w.unlocked||!live(n))return 'Choose a living nursery'
  if(source==='stop'){
    delete n.sim.nurseryAid
    return log(w,'Stopped repeat protein aid for '+n.name+' · convoys already out will continue',n.id)
  }
  const a=w.nodes.find(node=>node.id===source)
  if(!active(w,n)||!donor(w,n,a)||a.sim.protein<6)return 'Check the nursery and donor before committing'
  n.sim.nurseryAid={from:source,seed:a.sim.seed}
  return sendBrood(w,n,source,send,log)
}

export function repeatBrood(w,n,send,log){
  const plan=n.sim?.nurseryAid
  if(!plan)return
  const a=w.nodes.find(node=>node.id===plan.from)
  if(!live(n)||!live(a)||a.sim.seed!==plan.seed){
    delete n.sim.nurseryAid
    return
  }
  if(a.sim.protein>=6&&active(w,n))sendBrood(w,n,a.id,send,log)
}

export function nurseryOrders(w,n){
  if(!live(n))return ''
  const from=n.sim.nurseryAid?.from
  const a=w.nodes.find(node=>node.id===from)
  if(!live(a))return ''
  const status=moving(w,n)?'Protein on the way':
    !active(w,n)?'Standing by':a.sim.protein<6?'Donor needs six protein':'Waiting for an open route'
  return '<p>Repeat protein aid · '+a.name+' → '+n.name+' · '+status+
    '. After 90s without protein for larvae, send three if the donor has six.</p>'+
    '<button data-act="backNursery:'+n.id+':stop">Stop repeat aid</button>'
}
