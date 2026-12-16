// Independent nests can commit surplus to neighboring vacancies. Compare
// only expected family costs. The actual draw happens once, at takeoff.
import {kinMate,kinForecast} from './lineage.js'
import {links} from './supply.js'
import {blocked,duration,cost as flightCost} from './campaign.js'
import {landingWeather} from './seasons-long.js'
import {unlocks} from './unlocks.js'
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

function candidate(w,a,n,cost){
  const s=a.sim
  if(!n||n.owner!=='wild'||n.id==='home'||n.index>=4&&!w.achieved.creek)return
  if(!links.some(pair=>pair.includes(a.id)&&pair.includes(n.id)))return
  if(claimed(w,n))return
  if(short(s,minimum(cost(n))))return
  return {n,...kinMate(s,n.id)}
}

export function kinFlightStep(w,a,cost,depart,log){
  const s=a.sim
  if(a.owner!=='kin'||!s||s.over||s.climate?.closed||a.ready>w.time||
      s.stats.fed<(s.lastKinBrood??0)+5||s.ants.filter(b=>!b.rival&&!b.visiting).length<6){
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

// The public notice precedes a normal flight by up to 45 seconds.
// Never infer the chamber from a hidden colony or an unannounced spell.
export function flightForecast(w,a,n){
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
  return kinForecast(a,n,weather)+supplies
}

export function kinWarning(w,n){
  const a=w.nodes.find(a=>a.intent?.to===n.id&&kinTarget(w,a)===n)
  if(!a)return
  const seconds=Math.max(0,Math.ceil(a.intent.at-w.time-1e-5))
  const status=a.name+' plans to launch in '+seconds+'s'
  const live=b=>b.owner==='us'&&b.sim&&!b.sim.over&&!b.sim.incubation
  const ready=w.nodes.filter(b=>live(b)&&!blocked({...w,active:b.id},n))
  const shortcut=!ready.length&&n.id==='house'&&w.nodes.find(b=>b.id==='home'&&live(b)&&
    b.sim.border?.view&&trailPermit({...w,active:b.id}))
  const source=ready.find(b=>b.id===w.active)||ready[0]||shortcut
  const advice=shortcut?'Use the border plum shortcut from '+source.name+' to fly first.':
    source?'Send your own queen from '+source.name+' first to keep control.':
    'None of your nests can launch here now. Check '+a.name+' for reunion or a change of stewardship.'
  return {kind:'kin',priority:2,id:n.id,seconds,title:'Kin eye '+n.name,status,
    detail:flightForecast(w,a,n)+' '+advice+' If she settles here, the nest will govern itself.',
    actions:(source?'<button data-act="inspectSite:'+n.id+'">'+(source.id===w.active?'Compare flights':'Flight via '+source.name)+'</button>':'')+
      '<button data-act="inspectSite:'+a.id+'">Review '+a.name+'</button>'}
}
