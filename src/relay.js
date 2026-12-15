import {pantryTime} from './economy.js'
import {seasonForecast} from './seasons-long.js'
// A worn approach is closed to new supply trains while the crews establish
// a second path. Queens and migrants keep their ordinary geography.
const banks=['garden','house']
const rim=['desert','forest','coast']
// Earlier saves have no per-bank counts. Keep their challenges playable.
// Once there are recorded arrivals, prioritise the busier bank.
export const hasRegion=w=>w.nodes.some(n=>rim.includes(n.id))
const node=(w,id)=>w.nodes.find(n=>n.id===id)
const live=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const passes=(path,id)=>path.some((to,i)=>i>0&&(
  to==='creek'&&path[i-1]===id||to===id&&path[i-1]==='creek'))

export function relayOptions(w){
  if(!banks.every(id=>live(node(w,id)))||!live(node(w,'creek')))return []
  const sites=rim.filter(id=>live(node(w,id)))
  return sites.flatMap((a,i)=>sites.slice(i+1).map(b=>[a,b]))
}
export const sameEdge=(a,b,edge)=>!!edge&&(edge[0]===a&&edge[1]===b||edge[0]===b&&edge[1]===a)
export const currentRelay=w=>w.finale?.status==='running'?w.finale.relay:null
export const sealed=(w,a,b)=>sameEdge(a,b,currentRelay(w)?.closed)

export function approaches(w){
  const [shut,via]=[...banks].sort((a,b)=>(w.crossings?.[b]||0)-(w.crossings?.[a]||0))
  return {closed:[shut,'creek'],via}
}

export function prepareRelay(w,ends){
  // A paused player can dispatch and start repairs on exactly the same
  // tick. Mark the trips already underway, not their floating point times.
  // Saves made during older trials retain their original crossing credit.
  for(const t of w.trips)if(t.kind==='supply')t.beforeClosure=true
  const endpoints=ends.map(id=>({id,seed:node(w,id).sim.seed,sugar:0}))
  return {...approaches(w),endpoints,creek:node(w,'creek').sim.seed}
}

export function relayArrival(w,t,path){
  for(const id of banks)if(passes(path,id)){
    const counts=w.crossings??={garden:0,house:0}
    counts[id]++
  }
  const r=currentRelay(w)
  // All arrivals feed the crews. Only a new departure tests the detour.
  if(!r||t.cargo==='protein')return
  const end=r.endpoints.find(e=>e.id===t.to&&e.seed===node(w,t.to).sim.seed)
  if(!end)return
  end.sugar+=t.barrier?4:6
  if(!t.beforeClosure&&passes(path,r.via))r.crossed=true
}

// Countdown labels round up. Compare the actual remaining ticks before
// committing a load, so an apparent 50s match doesn't hide a late arrival.
export function crossingDeadline(w,id,seconds){
  if(!currentRelay(w)?.endpoints.some(e=>e.id===id))return ''
  const slack=w.finale.duration*30-(w.tick-w.finale.start)-Math.round(seconds*30)
  return slack<0?' · after deadline':slack===0?' · on the deadline':''
}

function crossingTrip(w,r){
  return w.trips.find(t=>t.kind==='supply'&&!t.beforeClosure&&!t.interrupted&&t.cargo!=='protein'&&
    r.endpoints.some(e=>e.id===t.to)&&passes(t.route??[t.from,t.to],r.via))
}

export function relayStatus(w){
  const r=currentRelay(w)
  const creek=node(w,'creek')
  if(!live(creek)||creek.sim.seed!==r.creek)return {lost:'The Willow Creek relay fell'}
  for(const e of r.endpoints){
    const n=node(w,e.id)
    if(!live(n)||n.sim.seed!==e.seed)return {lost:n.name+' no longer holds the trail'}
  }
  const missing=r.endpoints.find(e=>e.sugar<6)
  if(missing)return {wait:node(w,missing.id).name+' needs '+(6-missing.sugar)+' more sugar by convoy'}
  if(!r.crossed){
    const action=!crossingTrip(w,r)?'Send a new sugar convoy from '+name(w,r.via)+' to '+r.endpoints.map(e=>name(w,e.id)).join(' or '):
      'The new convoy needs to arrive before time runs out.'
    return {wait:'Both crews supplied. '+action}
  }
  const hungry=r.endpoints.find(e=>node(w,e.id).sim.sugar<7)
  return hungry?{wait:node(w,hungry.id).name+' needs seven sugar in store'}:{ready:true}
}

const name=(w,id)=>node(w,id).name
export const linkName=(w,pair)=>pair.map(id=>name(w,id)).join(' ↔ ')

export function relayNote(w){
  const r=currentRelay(w)
  if(!r)return ''
  const tally=r.endpoints.map(e=>name(w,e.id)+' '+e.sugar+'/6').join(' · ')
  const trip=!r.crossed&&crossingTrip(w,r)
  const left=trip&&(1-trip.progress)*trip.duration
  const eta=trip?Math.max(1,Math.ceil(left-1e-6))+'s to arrival'+crossingDeadline(w,trip.to,left):'new convoy needed'
  const crossing=name(w,r.via)+' crossing · '+(r.crossed?'complete':eta)
  return '<div class="notice"><b>'+linkName(w,r.closed)+' closed to convoys</b>'+
    '<br>'+tally+' · '+crossing+' · '+(w.finale.duration-w.finale.elapsed)+'s left</div>'
}

function stores(w,id){
  const n=node(w,id),s=n.sim
  const left=pantryTime(s,s.ants.filter(a=>!a.rival).length)
  const weather=seasonForecast(w,n)
  const fruit=s.foods.some(f=>f.seen&&f.kind==='sugar'&&f.amount)
  const stock=!s.sugar?Math.ceil(120-(s.hungry||0))+'s to worker loss':
    !fruit?'No known fruit':left<=50?'Low · '+left+'s of food':
    weather.level===2&&weather.peakLeft?(weather.peakIn?'Next '+weather.event+' peak':'Peak '+weather.event):
    s.sugar<7?'Too little to send':'Can send six'
  return '<div><span>'+n.name+'<small>'+s.sugar+' sugar · '+stock+'</small></span></div>'
}

export function relayChoice(w){
  const options=relayOptions(w)
  if(!options.length)return '<p>Hold Rose Garden, Pantry Lane, Willow Creek and two regional nests to open a new supply trail.</p>'
  const {closed,via}=approaches(w)
  const total=w.crossings?.[closed[0]]
  const traffic=total?' ('+total+' crossings)':''
  return '<p>Close '+linkName(w,closed)+traffic+' for repairs. Deliver six sugar to each crew in 120s. After closure, dispatch a new convoy through '+
    name(w,via)+' and Willow Creek. Arrivals on the final tick count. Each crew spends six and keeps at least one.</p>'+
    '<div class="ending-ledger">'+Array.from(new Set(options.flat()),id=>stores(w,id)).join('')+'</div>'+
    '<p>With 30s until a worker starves, a linked nest can send sugar in 25s. The usual trip takes 50s.</p>'+
    options.map((pair,i)=>'<button class="primary" data-act="ending:relay'+(i?'-'+pair.join('-'):'')+'">Link '+linkName(w,pair)+'</button>').join('')
}
