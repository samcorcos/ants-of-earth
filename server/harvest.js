// A named 24-hour emergency reserve. Its six guards come from real
// garrisons. A personally taught trip supplies one stock per pair.
import {journey} from './corridor.js'
const day=86400, cadence=300
const members=(w,h)=>h.people.map(id=>w.players[id-1])
const bases=(w,h)=>h.sites.map(id=>w.nodes[id-1])
const live=(w,p)=>w.harvests?.find(h=>h.people.includes(p.id))
const connected=(w,h)=>[0,2].every(i=>w.deals.some(d=>d.accepted&&d.expires>w.tick&&
  ((d.from===h.people[1]&&d.to===h.people[i])||(d.to===h.people[1]&&d.from===h.people[i]))))
const attacking=(w,h)=>w.routes.some(r=>!r.outpost&&['claim','raid'].includes(r.type)&&
  h.people.includes(r.owner)&&h.people.includes(w.nodes[r.to-1].owner))
const assembled=h=>h.teams.every(k=>k===2)
function note(w,h,text,api,topic='harvest') {
  const b=w.nodes[h.sites[1]-1]
  const message='Harvest watch · '+b.name+' · '+text
  api.log(w,message,h.people,b.region)
  for(const p of members(w,h))api.remember(w,p,topic,message,b)
}
function publish(w,h,text,api,topic){
  note(w,h,text,api,topic)
  const center=w.nodes[h.sites[1]-1]
  const news=(w.watchNews??={})[center.region]??=[]
  news.unshift({tick:w.tick,id:h.id,people:h.names,sites:h.stops,text})
  if(news.length>8)news.length=8
}
function close(w,h,api,text,topic){
  if(h.signed!=null){
    publish(w,h,text,api,topic)
    w.routes=w.routes.filter(r=>r.harvest!==h.id)
  }else{
    const leader=w.players[h.people[1]-1]
    leader.offerReady=w.tick+60
    api.log(w,'Harvest watch · '+text,h.people,w.nodes[h.sites[1]-1].region)
  }
  w.harvests=w.harvests.filter(o=>o!==h)
}
export function endHarvest(w,api,lost){
  if(!w.harvests?.length)return
  for(const h of w.harvests)if(lost?h.sites.includes(lost.id):h.until<=w.tick)
    close(w,h,api,h.signed==null?'Invitation closed.':(lost?'Lost '+lost.name+'.':'Day ended.')+
      ' Watch closed after '+h.calls+' calls. Unused teams dispersed.')
}
export function harvestOrder(w,p,c,check,api){
  if(c.action==='offer'){
    const [a,b,d]=[c.from,c.via,c.to].map(id=>Number.isInteger(id)&&w.nodes[id-1])
    check(a&&d&&b?.owner===p.id&&b.links.includes(a.id)&&b.links.includes(d.id),'Choose two neighbors of your own center.')
    check(a.owner===c.left&&d.owner===c.right,'Check the current owners first.')
    const people=[a.owner,b.owner,d.owner]
    check(new Set(people).size===3&&people.every(id=>id&&!w.players[id-1].ai),'Choose three different player colonies.')
    check(!(p.offerReady>w.tick),'Wait before offering again.')
    const h={people,sites:[a.id,b.id,d.id],stops:[a.name,b.name,d.name],approved:[false,true,false],until:w.tick+180}
    check(connected(w,h),'Both neighbors must have a pact with you at signing.')
    check(members(w,h).every(m=>!(m.harvestReady>w.tick)&&!live(w,m)),'Someone is already committed.')
    check(!attacking(w,h),'Wait for attacks between members to resolve first.')
    check(api.taught(w,b),'Teach a worker a food trail at the center first.')
    h.names=members(w,h).map(m=>m.name)
    h.id=w.nextHarvestId=(w.nextHarvestId??0)+1
    w.harvests??=[]
    w.harvests.push(h)
    return
  }
  const h=live(w,p)
  check(h&&h.id===c.id,'That watch is no longer open.')
  if(c.action==='leave')return close(w,h,api,p.name+(h.signed==null?' declined the watch.':' stood down. Committed guards dispersed.'))
  const i=h.people.indexOf(p.id)
  const sites=bases(w,h)
  const [a,b,d]=sites
  if(c.action==='keep'){
    check(i===1&&h.signed!=null&&assembled(h),'Only the center can seize an assembled watch.')
    check(b.guard<=api.fieldLimit(w,b)-6,'Make room for six guards at the center.')
    b.guard+=6
    if(b.guard===12)b.mustered=true
    for(const other of [a,d]){
      api.witness(w,p,other,'seizure',{partner:other.owner})
      const pact=w.deals.find(x=>x.accepted&&[x.from,x.to].includes(p.id)&&[x.from,x.to].includes(other.owner))
      if(pact){
        api.endPact(w,pact)
        w.deals=w.deals.filter(x=>x!==pact)
      }
    }
    p.seized={site:b.name,tick:w.tick}
    return close(w,h,api,p.name+' took the six guards for itself and broke faith.','seizure')
  }
  check(c.action==='join'&&h.signed==null&&!h.approved[i],'This invitation has already been signed.')
  check(connected(w,h),'Renew both pacts before signing.')
  check(!attacking(w,h),'Wait for attacks between members to resolve first.')
  check(api.taught(w,sites[i]),'Teach a food trail at your watch site first.')
  check(sites.every((n,j)=>!h.approved[j]||api.taught(w,n)),'A signer must resume a taught trail first.')
  h.approved[i]=true
  if(!h.approved.every(Boolean))return
  h.signed=w.tick
  h.until=w.tick+day
  h.teams=[0,0,0]
  h.calls=0
  h.next=w.tick
  for(const m of members(w,h))m.harvestReady=h.until
  publish(w,h,'Signed for one day. Three calls at most, five minutes apart. Two guards and one food per member per call.',api)
}
// Protection follows signatories, including sites acquired after signing.
// A public announcement or an unsigned invitation never protects a site.
export function watchPartner(w,p,n){
  if(!w.harvests?.length||!n.owner||n.owner===p.id)return false
  const h=live(w,p)
  return h?.signed!=null&&h.until>w.tick&&h.people.includes(n.owner)
}
function respond(w,h,api){
  if(!assembled(h))return
  const sites=bases(w,h),b=sites[1]
  const n=sites.filter(a=>a.siegeUntil>w.tick&&a.guard<=7).sort((a,b)=>a.guard-b.guard||a.id-b.id)[0]
  if(!n)return
  h.teams.fill(0)
  h.dispatch={to:n.id,arrival:w.tick+journey(b,n)}
  h.next=w.tick+cadence
  h.calls++
  w.routes.push({type:'reserve',owner:b.owner,from:b.id,harvest:h.id,...h.dispatch})
  note(w,h,'Six guards left for '+n.name+'.',api)
}
export function reliefWatch(w,n,api){
  if(!w.harvests?.length)return
  const h=live(w,w.players[n.owner-1])
  if(h?.signed!=null&&h.sites.includes(n.id))respond(w,h,api)
}
export function needsTeam(w,n){
  if(!w.harvests?.length||n.guard<7||n.siegeUntil>w.tick)return
  const h=live(w,w.players[n.owner-1])
  if(h?.signed==null||h.calls>=3||h.next>w.tick||h.dispatch)return
  const i=h.people.indexOf(n.owner)
  if(h.sites[i]!==n.id||h.teams[i])return
  const b=w.nodes[h.sites[1]-1]
  if(w.tick+journey(n,b)>=h.until)return
  return h
}
export function fundTeam(w,n,api){
  const h=needsTeam(w,n)
  if(!h)return 0
  const i=h.people.indexOf(n.owner),b=w.nodes[h.sites[1]-1]
  n.guard-=2
  h.teams[i]=i===1?2:1
  if(i!==1)w.routes.push({type:'muster',owner:n.owner,from:n.id,to:b.id,arrival:w.tick+journey(n,b),harvest:h.id})
  note(w,h,n.name+' committed two guards and one food.',api)
  respond(w,h,api)
  return 1
}
export function arriveTeam(w,r,api){
  const h=w.harvests?.find(o=>o.id===r.harvest)
  if(!h)return
  if(r.type==='muster'){
    h.teams[h.people.indexOf(r.owner)]=2
    return respond(w,h,api)
  }
  const n=w.nodes[r.to-1]
  const fit=Math.max(0,Math.min(6,api.fieldLimit(w,n)-n.guard))
  n.guard+=fit
  if(n.guard===12)n.mustered=true
  delete h.dispatch
  let outside=fit-2
  for(const p of members(w,h))if(p.id!==n.owner&&outside>0){
    api.witness(w,p,n,'aid')
    api.progress(w,p,'fungus',n)
    outside-=2
  }
  publish(w,h,fit?'Relief reached '+n.name+'.':'No room at '+n.name+'. Reserve dispersed.',api,'watchResult')
  if(fit<6)note(w,h,fit+' of six joined. The remainder dispersed.',api)
}
export function harvestView(w,p,me,region){
  if(!w.harvests?.length&&!w.watchNews)return
  const h=live(w,p)
  if(h)me.harvest=h
  const news=w.watchNews?.[region]??[]
  const active=w.harvests?.filter(o=>o.signed!=null&&w.nodes[o.sites[1]-1].region===region)
    .map(o=>({id:o.id,sites:o.stops,people:o.names,until:o.until}))
  if(news.length||active?.length)return {active:active??[],news}
}
