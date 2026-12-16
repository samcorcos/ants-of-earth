// Read the scoped view only. A pact reveals guards but never a partner’s
// stores or intent. Inspecting a route spends nothing for either player.
const treaty=(s,id)=>s.deals.find(d=>d.accepted&&
  (d.from===s.me.id&&d.to===id||d.from===id&&d.to===s.me.id))

export function neighboringLandings(s,region,selected,{distance,owner,button,esc}){
  if(!s.me.recovering||s.me.stock<8)return ''
  const choices=new Map()
  for(const from of s.nodes){
    if(from.region!==region||!(from.guard>5)||from.siegeUntil>s.tick)continue
    const pact=treaty(s,from.owner)
    if(!pact)continue
    for(const id of from.links){
      const to=s.nodes.find(n=>n.id===id)
      if(!to||to.owner||to.region!==region)continue
      const trip=distance(from,to)
      if(s.tick+trip>=pact.expires||choices.get(id)?.trip<=trip)continue
      choices.set(id,{from,to,trip,pact})
    }
  }
  if(!choices.size)return ''
  const options=choices.has(selected)?[choices.get(selected)]:[...choices.values()].slice(0,2)
  const lines=options.map(({from,to,trip,pact})=>{
    const label=esc(to.name)+' · +'+to.yield+' yield'
    return (to.id===selected?'<b>'+label+'</b>':button('landing:'+to.id+':'+region,'Inspect '+label))+
      '<div class="f-brief">'+owner(s,from.owner)+' · '+esc(from.name)+' is '+trip+'s away. Pact ends in '+(pact.expires-s.tick)+'s.</div>'
  })
  return '<p>Rebuild near an ally. After you settle, they can choose to send 5 guards for 5 stock. No aid is promised.</p>'+lines.join('')
}

export function offerHelp(s,from,{distance,button,esc}){
  if(!from||from.guard<=5||from.siegeUntil>s.tick||s.me.stock<5)return ''
  for(const id of from.links){
    const to=s.nodes.find(n=>n.id===id)
    if(!to||to.region!==from.region||!(to.guard<=7)||to.owner===s.me.id)continue
    const pact=treaty(s,to.owner)
    if(!pact||s.tick+distance(from,to)>=pact.expires)continue
    if(s.routes.some(r=>r.to===id&&['supply','reserve','relay'].includes(r.type)))continue
    return '<p>Your ally has '+to.guard+' guards at '+esc(to.name)+'. Sending 5 costs 5 stock and leaves '+(from.guard-5)+' here.</p>'+
      button('rescue:'+from.id+':'+id,'Inspect supply to '+esc(to.name))
  }
  return ''
}

// Compare only committed, visible arrivals. The server resolves tied
// arrivals in dispatch order. An offer alone reveals no such traffic.
function supplyTiming(s,to,trip){
  const waves=s.routes.filter(r=>r.to===to.id&&!r.outpost&&r.owner!==s.me.id&&
    r.owner!==to.owner&&r.arrival>s.tick&&['claim','raid'].includes(r.type))
  if(!waves.length)return ''
  const at=s.tick+trip,times=waves.map(r=>r.arrival)
  const before=Math.max(...times.filter(t=>t<at))
  const after=Math.min(...times.filter(t=>t>at))
  const label=t=>{
    const group=waves.filter(r=>r.arrival===t)
    const kind=group.every(r=>r.type===group[0].type)?group[0].type:'attack'
    return group.length+' '+kind+(group.length>1?'s':'')
  }
  if(times.includes(at))return ' Supply would tie '+label(at)+' in '+trip+'s. Earlier orders arrive first.'
  if(!Number.isFinite(before))return ' Supply would arrive '+(after-at)+'s before '+label(after)+'.'
  const next=Number.isFinite(after)?' and '+(after-at)+'s before '+label(after):''
  return ' Supply would arrive '+(at-before)+'s after '+label(before)+next+'.'
}

export function supplyTerms(s,from,to,trip){
  const pact=treaty(s,to.owner)
  if(!pact||from.owner!==s.me.id||!from.links.includes(to.id))return ''
  if(s.tick+trip>=pact.expires)return 'The pact expires before aid can land. Renew access or risk losing this party.'
  if(from.guard<=5)return 'Leave at least one guard here.'
  if(s.me.stock<5)return 'You need 5 stock to send this team.'
  return (from.guard-5)+' stay here. Pact ends in '+(pact.expires-s.tick)+'s.'+supplyTiming(s,to,trip)
}
