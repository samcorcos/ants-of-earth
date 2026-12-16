import {warnRain,floodHTML} from './markers.js'
import {meanBias} from './worker-traits.js'
import {pantryTime} from './economy.js'

// A compressed regional weather model, not a forecast for real California.
// One exposed basin takes the brunt of each dry spell or storm. Upkeep,
// windfalls, local ecology and both teams' paths still belong to the live sims.
const first=4500,lead=600,period=2040,length=1080,peak=360,recede=900
const basins=['desert','coast','garden','forest']
const weather=(i)=>i%2?'rain':'drought'
const now=w=>Math.round(w.time)
const home=n=>n?.sim&&!n.sim.over&&['us','kin'].includes(n.owner)
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')

function windowAt(w){
  const time=now(w)
  // If this is the first load of an older campaign, never jump into a crisis.
  const anchor=w.climateStart??Math.max(first,time+lead)
  const index=Math.max(0,Math.floor((time-anchor+period-length)/period))
  const start=anchor+period*index
  return {start,index,t:time-start,event:weather(index),basin:basins[index%basins.length]}
}

function burden(s,event){
  // The granary, guarded trails and fungus garden retain their own mechanics.
  // This surcharge models water conservation or clearing wet chambers. A dry
  // lineage is cheaper to sustain through drought, a wet lineage through rain.
  const l=s?.lineage, dry=event==='drought'
  const fit=meanBias(s)*(dry?1:-1)
  const base=({seed:dry?9:25,fungus:dry?28:17,guard:dry?21:14})[l?.species]??18
  return Math.max(0,Math.round(base-12*fit))
}

export function seasonForecast(w,n){
  const {start,t,event,basin}=windowAt(w)
  const region=event==='drought'?['garden','desert']:['coast','forest']
  const level=n.id===basin?2:n.id==='creek'||region.includes(n.id)?1:0
  return {start,event,phase:t<0?'calm':event,level,startsIn:Math.max(0,-t),endsIn:length-t,
    peakIn:Math.max(0,peak-t),peakLeft:Math.max(0,recede-Math.max(t,peak)),
    extra:Math.round(level*burden(n.sim,event)/2),prepared:n.sim?.climateShelter===start}
}

// Only use the announced regional event. A wild site contributes no
// observations or traits, and departure may precede the weather change.
export function landingWeather(w,id,travel=0){
  if(w.climateStart==null||now(w)<1800)return
  const f=seasonForecast(w,{id})
  if(!f.level||f.startsIn>lead||f.endsIn<=travel)return
  return f.startsIn>travel?{next:f.event,in:f.startsIn-travel}:{event:f.event,in:f.endsIn-travel}
}

function turn(s,text,kind='alarm'){
  s.message=text
  s.events.push({time:s.time,text,kind})
  if(s.events.length>40)s.events.shift()
}

function apply(n,f,t){
  const s=n.sim
  const closed=f.level===2&&t>=peak&&t<recede
  const previous=s.climate
  if(closed&&!previous?.closed)turn(s,(f.event==='rain'?'Floodwater swept fruit away':'Fruit dried in the heat')+
    (f.prepared?' · forage at the sheltered plum':' · send sugar from a refuge'))
  if(!closed&&previous?.closed)turn(s,'Weather easing · fresh fruit can fall again','info')
  s.climate={event:f.event,closed,level:f.level,extra:f.extra,prepared:f.prepared}
  let ours=0,theirs=0
  for(const a of s.ants)if(!a.visiting){if(a.rival)theirs++;else ours++}
  s.energy+=ours*f.extra/100
  s.rival.energy+=theirs*.09*f.level

  // Reduce actual exposed crops, including later windfalls. Never remove an
  // inbound load, a nursery meal or honeydew from a defended aphid colony.
  const protectedId=n.id==='garden'?8:3
  for(const p of s.foods){
    if(p.kind!=='sugar'||p.name==='Honeydew')continue
    if(closed&&f.prepared&&p.id===protectedId){
      // A sheltered patch is a physical supply shared with rival foragers.
      if((t-peak)%45===0){
        p.amount=Math.min(6,p.amount+3)
        p.max=Math.max(p.max,p.amount)
        p.seen=true
      }
      continue
    }
    const cap=closed?0:f.level===2&&t<peak?3:14
    if(p.amount>cap)p.amount=cap
    if(!p.amount&&s.focus===p.id)s.focus=-1
  }
}

export function seasonStep(w,log){
  const time=now(w)
  if(w.climateStart===undefined){
    if(time<first-lead)return
    w.climateStart=time+lead
  }
  const {t,basin,event,start}=windowAt(w)
  const exposed=w.nodes.find(n=>n.id===basin)
  if(t===-lead&&exposed)log(w,'In ten minutes · '+event+' at '+exposed.name+' · prepare in Atlas',basin)
  if(event==='rain'&&t>=-lead&&t<=peak-90)warnRain(w,exposed,start,start+recede,log)
  if(t===0&&exposed)log(w,'Regional '+event+' · '+exposed.name+' has six minutes before peak',basin)
  if(t===peak&&exposed)log(w,'Peak '+event+' at '+exposed.name+' · exposed fruit gone for nine minutes',basin)
  if(t===recede&&exposed)log(w,'Peak passed at '+exposed.name+' · fruit can fall again',basin)
  for(const n of w.nodes){
    if(!home(n))continue
    const f=seasonForecast(w,n)
    if(t<0||!f.level){
      if(n.sim.climate)delete n.sim.climate
      continue
    }
    apply(n,f,t)
  }
}

function early(w){
  return !w.climateStart&&now(w)>=1800&&now(w)<first-lead&&w.nodes.filter(n=>home(n)&&n.owner==='us').length>=2
}

export function seasonOrder(w,action,id){
  if(action==='start'&&early(w)){
    w.climateStart=now(w)+lead
    return 'First drought in ten minutes · check the Atlas forecast'
  }
  const n=w.nodes.find(n=>n.id===id)
  if(action!=='prepare'||!home(n)||n.owner!=='us')return 'Choose one of your own nests'
  const f=seasonForecast(w,n),s=n.sim
  if(f.level!==2||f.startsIn>lead||!f.peakIn)return 'Prepare during the warning or before the peak'
  if(f.prepared)return 'The plum is already sheltered'
  if(s.sugar<8||s.protein<2)return 'Need eight sugar and two protein here'
  s.sugar-=8;s.protein-=2
  w.climateStart??=f.start
  s.climateShelter=f.start
  return n.name+' · a sheltered plum will sustain foragers during the peak'
}

export function flightWarning(w,n){
  if(n?.owner!=='wild')return ''
  const f=seasonForecast(w,n)
  if(f.level!==2||f.startsIn>lead||!f.peakLeft)return ''
  return 'Founding risk · '+n.name+(f.peakIn?' loses exposed fruit in '+clock(f.peakIn):' has lost exposed fruit')+
    '. Delay the flight for '+clock(f.peakIn+f.peakLeft)+' or send supplies after landing.'
}

function overview(n,f){
  const s=n.sim
  const crew=s.ants.filter(a=>!a.rival).length
  const reserve=pantryTime({...s,climate:{extra:f.extra}},crew)
  const assets='<b>'+n.name+'</b> · '+s.sugar+' sugar · '+s.protein+' protein'
  const stress=f.event==='drought'?'Water stress':'Draining wet chambers'
  const price=(f.extra?stress+' adds '+f.extra+'% upkeep.':'Local adaptation offsets extra upkeep.')+
    ' Current stores cover about '+clock(reserve)+' at that rate.'
  const crop=f.event==='drought'?'Exposed fruit dries out':'Floodwater strips exposed fruit'
  const warning=f.peakIn?crop+' for nine minutes at peak.':'Exposed fruit is gone until the peak passes.'
  let detail
  if(!f.peakLeft)detail='Fruit can fall again. Resupply until scouts find it.'
  else if(n.owner!=='us')detail=warning+' This independent nest manages its own stores.'
  else if(f.prepared)detail=warning+' Shelter ready. Three plum loads ripen every 45s at peak. Rivals can collect them too.'
  else if(!f.peakIn)detail=warning+' Send sugar now. It is too late to shelter a plum.'
  else if(s.sugar<8||s.protein<2)detail=warning+' Bring supplies before sheltering the plum.'
  else if(s.sugar<14)detail=warning+' Shelter costs leave just '+(s.sugar-8)+' sugar. Send food first.'
  else detail=warning+' Pledge sugar or shelter a plum for your foragers.'
  return '<p>'+assets+'<br>'+price+' '+detail+'</p>'
}

export function seasonHTML(w){
  if(now(w)<1800)return ''
  const {event,basin,t}=windowAt(w)
  const n=w.nodes.find(n=>n.id===basin)
  if(!n)return ''
  const f=seasonForecast(w,n)
  if(f.startsIn>lead)return '<p>Next '+event+' · '+n.name+' in '+clock(f.startsIn)+'. Preparations open ten minutes before it arrives.</p>'+
    (early(w)?'<details><summary>Change the season timing</summary><button data-act="climate:start">Start the weather cycle early · 10 min warning</button></details>':'')
  const headline=event==='rain'?'Heavy rain':'Drought'
  const timing=t<0?'starts in '+clock(-t):t<peak?'peak in '+clock(f.peakIn):t<recede?'peak ends in '+clock(f.peakLeft):'easing · '+clock(f.endsIn)+' left'
  const others=w.nodes.filter(m=>home(m)&&seasonForecast(w,m).level===1).map(m=>m.name)
  const refuges=w.nodes.filter(m=>home(m)&&!seasonForecast(w,m).level).map(m=>m.name)
  const stake=home(n)?overview(n,f):
    (flightWarning(w,n)?'<p>'+flightWarning(w,n)+'</p>':'')
  const donors=w.nodes.filter(m=>m.owner==='us'&&m.sim?.pledge?.to===n.id&&m.sim.pledge.kind==='sugar')
  const relief=donors.length?'<p>Sugar pledged from '+donors.map(m=>m.name).join(', ')+'.</p>':''
  const send=n.owner==='us'&&n.id!==w.active?'<button data-act="site:'+n.id+'">Review supply options · '+n.name+'</button>':''
  const prepare=n.owner==='us'&&!f.prepared&&f.peakIn?'<button data-act="climate:prepare:'+n.id+'" '+(n.sim.sugar<8||n.sim.protein<2?'disabled':'')+'>Shelter plum · 8 sugar + 2 protein</button>':''
  return '<h2>'+headline+' · '+n.name+' · '+timing+'</h2>'+stake+relief+send+prepare+floodHTML(w,n)+
    (others.length?'<p>Smaller crops and extra upkeep · '+others.join(', ')+'</p>':'')+
    (refuges.length?'<div class="detail">Refuges · '+refuges.join(', ')+'</div>':'')
}
