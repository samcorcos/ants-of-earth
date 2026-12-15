// A local memory for the flight screen. Keep raw saves out of network code.
const names={trail:'Pavement ant',guard:'Red wood ant',seed:'Red harvester',fungus:'Leafcutter'}
export function departure(realm){
  const s=realm?.nodes?.find(n=>n.id==='home')?.sim
  const first=s?.history?.firsts?.store?.time
  if(s?.over||!Number.isFinite(first)||first<0||!Object.hasOwn(names,realm.species))return null
  const minute=Math.floor(first/60)+':'+String(Math.floor(first%60)).padStart(2,'0')
  return {species:realm.species,label:names[realm.species],minute,summer:!!s.history.won}
}

export function invitation(flight,scene,button){
  return `<article class="f-intro"><div class="f-scene">${scene}</div>
    <small>${flight.label} · FIRST DELIVERY AT ${flight.minute}</small>
    <h2>Beyond your yard</h2>
    <p>${flight.summer?'Your workers made it through the heat.':'Your workers found their way home.'} Start the next trail in a place other colonies can reach. Your yard stays safe and paused here. Shared nests can fall even while you’re away.</p>
    <p>Join or resume on this server. Your crew will complete a matching nursery plan, then choose the ${flight.label} charter. The plan calls for one forage trip, two guards and three nursing turns. An established colony keeps its charter.</p>
    ${button('join','Connect and send nursery orders',true)}
    <p class="f-brief">The server saves progress with a browser cookie. Other players see your colony name and public actions. Your solo save, stores and location stay private.</p></article>`
}

// Recommendations only use visible neighbors. A hidden guard count never
// turns into a claim that a rival is weak or that a landing is safe.
export function options(s){
  const sites=s.nodes.filter(n=>n.region===s.region&&!n.owner).map(n=>{
    const near=s.nodes.filter(m=>n.links.includes(m.id))
    const rivals=near.filter(m=>m.owner).length
    const room=near.length-rivals
    return {n,room,rivals}
  })
  const patches=sites.filter(x=>x.n.patch).sort((a,b)=>b.n.yield-a.n.yield)
  const alternative=sites.filter(x=>!x.n.patch).sort((a,b)=>
    a.rivals-b.rivals||b.room-a.room||b.n.yield-a.n.yield)[0]
  return alternative?[...patches,alternative]:patches
}

export function landings(s,esc,button){
  const items=options(s)
  const region=s.regions.find(r=>r.id===s.region)
  const other=s.regions.find(r=>r.id===(region.id===4?0:4))
  const cards=items.map(({n,rivals,room})=>{
    const food=n.patch==='shore'?'salmonberry':'fig'
    const goal=n.patch?'Lead a worker to the '+food+' or collect a nearby seed.':'Scout a neighboring trail from this nest.'
    return `<section><small>${n.patch?'WORKER TRAIL':'REGIONAL STRATEGY'}</small>
      <h3>${esc(n.name)} · +${n.yield} yield</h3>
      <div class="f-brief">${room} wild links · ${rivals} occupied links</div>
      <p>${goal}</p>${button('settle:'+n.id,'Found at '+esc(n.name)+' · 8 stock',!!n.patch,s.me.stock<8)}</section>`
  })
  return `<article class="f-flight"><small>${esc(region.name)} · ${s.me.stock} STOCK</small>
    <h2>Choose your first trail</h2>
    <p>Each nest starts with five guards. Other colonies can attack here. Your old yard stays safe.</p>
    <div>${cards.join('')||'<p>No wild sites left here. Look for a new landing on the map.</p>'}</div>
    ${other?button('region:'+other.id,'Explore '+esc(other.name)):''}
    ${button('browse','Choose on the map')}</article>`
}

export function firstTrip(worker,coast){
  if(worker?.auto)return 'The crew knows the way. With enough guards, workers keep following this trail while you’re home.'
  if(worker?.away)return 'One guard is foraging. Watch the water and bring the load home.'
  if(worker?.trips)return 'Delivered · '+worker.earned+' stock earned. Teach this trail to keep it running while you’re back in the yard.'
  return 'First delivery · Send one guard to a seed or compete for the '+(coast?'salmonberry':'fig')+'. Bring the load home to teach the route.'
}
