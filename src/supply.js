import {transit} from './kin-relay.js'
import {sealed,relayArrival} from './relay.js'
import {failedStop} from './shipment.js'
// Shared atlas graph. Each convoy reserves its directed legs until arrival.
// Opposing traffic has its own lane. A busy bridge can force a longer haul.
export const links=[
  ['home','garden'],['home','house'],['garden','house'],
  ['garden','creek'],['house','creek'],
  ['creek','desert'],['creek','forest'],['creek','coast']
]

// Extra links are freight trails only. Founders and migrants still use links.
export const freightLinks=w=>w.bypass?[...links,w.bypass]:links
const open=(w,id,kin)=>w.nodes.some(n=>n.id===id&&(n.owner==='us'||id===kin&&n.owner==='kin')&&n.sim&&!n.sim.over)
const leg=(a,b)=>a+'>'+b
const itinerary=t=>t.route??[t.from,t.to] // Saves from before routed convoys.

export function supplyRoute(w,fromId,toId,kin=null){
  if(kin!==fromId&&kin!==toId)kin=null
  if(fromId===toId||!open(w,fromId,kin)||!open(w,toId,kin))return null
  const graph=freightLinks(w)
  const busy=new Set()
  for(const trip of w.trips){
    if(trip.kind!=='supply'&&!trip.kinEndpoint)continue
    const path=itinerary(trip)
    for(let i=1;i<path.length;i++)busy.add(leg(path[i-1],path[i]))
  }
  // Equal leg durations make breadth-first search a minimum-time route.
  // The fixed link order also makes equal-time choices stable on reload.
  const queue=[[fromId]],seen=new Set([fromId])
  for(const path of queue){
    const here=path.at(-1)
    for(const [a,b] of graph){
      if(here!==a&&here!==b)continue
      const next=here===a?b:a
      if(seen.has(next)||sealed(w,a,b)||busy.has(leg(here,next))||!open(w,next,kin))continue
      const route=[...path,next]
      if(next===toId)return route
      seen.add(next)
      queue.push(route)
    }
  }
  // If the network has split, an adopted worker can still escort a
  // shipment between two immediate neighbors of her independent branch.
  for(const n of w.nodes){
    if(n.owner!=='kin'||!transit(w,n.id,fromId,toId))continue
    const touches=id=>links.some(pair=>pair.includes(id)&&pair.includes(n.id))&&!sealed(w,n.id,id)
    if(touches(fromId)&&touches(toId)&&!busy.has(leg(fromId,n.id))&&!busy.has(leg(n.id,toId)))return [fromId,n.id,toId]
  }
  return null
}

export const supplyTime=route=>25*(route.length-1)

export function supplyArrived(w,t){
  // Provisions have already left the sender. A lost relay cannot forward
  // them. Legacy trips were direct, so they only require a live recipient.
  const path=itinerary(t)
  if(t.from===t.to||path[0]!==t.from||path.at(-1)!==t.to)return false
  if(t.interrupted||t.route&&failedStop(w,t)||!path.slice(1).every((id,i)=>open(w,id)||path.length===3&&i===0&&transit(w,id,t.from,t.to)))return false
  relayArrival(w,t,path)
  w.deliveries=(w.deliveries||0)+1
  w.routes??=[]
  const key=[t.from,t.to].sort().join(':')
  if(!w.routes.includes(key))w.routes.push(key)
  return true
}
