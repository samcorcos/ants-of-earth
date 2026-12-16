// Independent nests can commit surplus to neighboring vacancies. Compare
// only expected family costs. The actual draw happens once, at takeoff.
import {kinMate,kinForecast} from './lineage.js'
import {flightSearch} from './descent.js'
import {links} from './supply.js'
import {blocked,duration,cost as flightCost} from './campaign.js'
import {landingWeather} from './seasons-long.js'
import {atlasView,unlocks} from './unlocks.js'
import {redPreparation} from './red-region.js'
import {trailPermit} from './border.js'

const claimed=(w,n)=>w.trips.some(t=>t.to===n.id&&['found','kin','red'].includes(t.kind))
// A plan reserves nothing. The flight and the family's remaining food
// must both be affordable on every whole-second check up to takeoff.
const minimum=c=>({sugar:c.sugar+12,protein:c.protein+2})
const short=(s,m)=>s.sugar<m.sugar?'sugar':s.protein<m.protein?'protein':null

// Orders can change the race while the atlas is paused. Do not suggest
// paying for a reunion to prevent a flight already blocked by another queen.
export function kinTarget(w,a){
  if(a?.owner!=='kin'||!a.sim||a.sim.over||!a.intent)return
  return w.nodes.find(n=>n.id===a.intent.to&&n.owner==='wild'&&!claimed(w,n))
}

function eligible(w,a,n,cost){
  const s=a.sim
  if(!n||n.owner!=='wild'||n.id==='home'||n.index>=4&&!w.achieved.creek)return
  if(!links.some(pair=>pair.includes(a.id)&&pair.includes(n.id)))return
  return !claimed(w,n)&&!short(s,minimum(cost(n)))
}
function candidate(w,a,n,cost){
  if(eligible(w,a,n,cost))return {n,...kinMate(a.sim,n.id)}
}
function ready(w,a){
  const s=a.sim
  return s&&!s.over&&!s.climate?.closed&&!(a.ready>w.time)&&
    s.stats.fed>=(s.lastKinBrood??0)+5&&s.ants.filter(b=>!b.rival&&!b.visiting).length>=6
}

// A free change of steward puts the pending queen under player control.
// It cannot restart the 45s notice. Check the same food, territory and
// weather conditions when handing back control, even in a paused Atlas.
function pending(w,a){
  const plan=a.owner==='kin'?a.intent:a.owner==='us'?a.kinHold:null
  if(!Number.isFinite(plan?.at)||plan.at<=w.time+1e-5||plan.at>w.time+45+1e-5||!ready(w,a))return
  const n=w.nodes.find(n=>n.id===plan.to)
  if(eligible(w,a,n,flightCost))return n
}
export function holdFlight(w,a){
  if(pending(w,a))a.kinHold={to:a.intent.to,at:a.intent.at}
  delete a.intent
}
export function resumeFlight(w,a){
  if(a.kinHold&&pending(w,a))a.intent=a.kinHold
  delete a.kinHold
}
export function flightTerms(w,a){
  const n=pending(w,a)
  if(!n)return ''
  const left=Math.ceil((a.intent??a.kinHold).at-w.time-1e-5)
  return a.owner==='kin'?' Keep '+a.name+' under your control for '+left+'s to stop its '+n.name+' flight.':
    ' Returning control lets '+a.name+' resume its '+n.name+' flight in '+left+'s if stores hold.'
}

export function kinFlightStep(w,a,cost,depart,log){
  const s=a.sim
  if(a.owner!=='kin'||!ready(w,a)){
    if(a.kinHold&&!pending(w,a))delete a.kinHold
    delete a.intent
    return
  }
  if(a.intent){
    const target=w.nodes.find(n=>n.id===a.intent.to)
    const job=candidate(w,a,target,cost)
    if(job&&w.time+1e-5<a.intent.at)return
    delete a.intent
    if(job){
      s.lastKinBrood=s.stats.fed
      return depart(w,a,job.n,job.index,false)
    }
    if(target?.owner==='wild'&&!claimed(w,target)){
      const m=minimum(cost(target)),kind=short(s,m)
      if(kind)log(w,a.name+' called off the '+target.name+' flight · '+s[kind]+' '+kind+' left, needs '+m[kind],a.id)
    }
  }
  const options=w.nodes.map(n=>candidate(w,a,n,cost)).filter(Boolean)
  const best=options.sort((x,y)=>x.fit.upkeep-y.fit.upkeep)[0]
  if(!best)return
  a.intent={to:best.n.id,at:w.time+45}
  log(w,a.name+' preparing a queen for '+best.n.name+' · departure in 45s if stores hold',a.id)
}

// Use the same Red outposts and destination as the visible Atlas. A
// private cache being prepared in our own yard is a separate observation.
function competingOutpost(w,n){
  const s=w.nodes.find(b=>b.id===w.active)?.sim
  if(!s||s.over)return null
  const view=unlocks(s,w),map=atlasView(w,view)
  if(!view.atlas||!map.nodes.includes(n))return null
  return map.nodes.find(b=>{
    const plan=redPreparation(b)
    return plan?.to===n.id&&plan.name===n.name
  })??null
}

// The public notice precedes a normal flight by up to 45 seconds.
// Never infer the chamber from a hidden colony or an unannounced spell.
export function flightForecast(w,a,n,rival=competingOutpost(w,n)){
  const m=minimum(flightCost(n))
  const supplies=' '+a.name+' has '+a.sim.sugar+' sugar and '+a.sim.protein+' protein. The colony checks each second and cancels below '+
    m.sugar+' sugar or '+m.protein+' protein.'
  let weather
  if(a.sim.lineage?.species==='fungus'&&w.climateStart!=null){
    const observer=w.nodes.find(b=>b.id===w.active)?.sim
    if(observer&&unlocks(observer,w).network){
      const wait=Math.max(0,Math.round(a.intent.at)-Math.round(w.time))
      weather=landingWeather(w,n.id,wait+duration(n))
    }
  }
  const race=rival?' Red at '+rival.name+' is preparing too. A contest arriving before takeoff can delay them even if Red holds.':''
  return kinForecast(a,n,weather)+flightSearch(a.sim)+supplies+race
}

export function kinWarning(w,n){
  const a=w.nodes.find(a=>a.intent?.to===n.id&&kinTarget(w,a)===n)
  if(!a)return
  const seconds=Math.max(0,Math.ceil(a.intent.at-w.time-1e-5))
  const rival=competingOutpost(w,n)
  const status=a.name+' plans to launch in '+seconds+'s'+(rival?' · Red preparing too':'')
  const live=b=>b.owner==='us'&&b.sim&&!b.sim.over&&!b.sim.incubation
  const ready=w.nodes.filter(b=>live(b)&&!blocked({...w,active:b.id},n))
  const shortcut=!ready.length&&n.id==='house'&&w.nodes.find(b=>b.id==='home'&&live(b)&&
    b.sim.border?.view&&trailPermit({...w,active:b.id}))
  const source=ready.find(b=>b.id===w.active)||ready[0]||shortcut
  const advice=shortcut?'Use the border plum shortcut from '+source.name+' to fly first.':
    source?'Send your own queen from '+source.name+' first to keep control.':
    'None of your nests can launch here now. Check '+a.name+' for reunion or a change of stewardship.'
  return {kind:'kin',priority:2,id:n.id,seconds,title:'Kin eye '+n.name,status,
    detail:flightForecast(w,a,n,rival)+' '+advice+' If she settles here, the nest will govern itself.',
    actions:(source?'<button data-act="inspectSite:'+n.id+'">'+(source.id===w.active?'Compare flights':'Flight via '+source.name)+'</button>':'')+
      '<button data-act="inspectSite:'+a.id+'">Review '+a.name+'</button>'+
      (rival?'<button data-act="inspectSite:'+rival.id+'">Review '+rival.name+'</button>':'')}
}
