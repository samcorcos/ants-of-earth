// Red harvester foragers respond to encounters with successful returners.
// A short memory near the entrance approximates the contact rate. The time
// windows and metabolic savings are decisions for this game.
import {dist} from './terrain.js'
import {carryPace} from './descent.js'
import {muddy} from './natoma.js'
import {grainCrew,grainReady} from './grain-window.js'

const gate=(s,a)=>a.inside||dist(a,s.home)<70||s.shaft&&dist(a,s.shaft)<70
const active=(s,h)=>h?.enabled&&s.lineage?.species==='seed'
const span=s=>s.heat>=.4||s.climate?.event==='drought'?12:25
function recent(s,h){
  return h.arrivals.filter(r=>r.at>s.time-span(s))
}

export function harvesterOrder(s){
  if(s.lineage?.species!=='seed')return 'Only harvester ants use this order'
  const h=s.pulse??={arrivals:[],saved:0,pauses:0}
  h.enabled=!h.enabled
  h.arrivals=[]
  for(const a of s.ants)if(a.holding){
    delete a.holding
    a.wait=0
  }
  return h.enabled?'Foragers will wait for returning sisters':'Foragers will follow demand directly'
}

export function homecoming(s,a){
  const h=s.pulse
  if(!active(s,h)||a.rival||!a.load)return
  h.arrivals.push({at:s.time,number:a.number})
  if(h.arrivals.length>8)h.arrivals.shift()
}

// Only two idle nestmates at the same gate can swap the first departure.
// Estimate a straight trip from a known patch. Delays, danger and detours can
// still cost the seed. No free pass for a forecaster who comes back late.
function pioneer(s,a,f){
  const e=s.lineage.economy
  if(!f||e.reserve+(e.tray?.n||0)>=8+4*s.rooms||s.mode==='natoma'&&muddy(f.x,f.y))return
  const origin=!a.inside&&s.shaft&&dist(a,s.shaft)<70?s.shaft:s.home
  const distance=dist(origin,f)
  const inTime=b=>grainReady(s,b,6+distance/70+distance/(53*carryPace(b)))
  if(inTime(a))return
  return s.ants.find(b=>b!==a&&!b.rival&&!b.visiting&&b.auto&&b.task==='idle'&&b.wait<=0&&
    !b.load&&!b.haul&&!b.errand&&['general','carrier'].includes(b.role)&&
    (b.inside?origin===s.home:dist(b,origin)<70)&&inTime(b))
}

// One pioneer stays free to break a lull. Heavy prey always admits a partner.
// Food in the pantry, a sister's arrival and the current weather are local.
export function holdAtGate(s,a,best,outbound){
  const h=s.pulse
  delete a.holding
  if(!active(s,h)||a.rival||!gate(s,a)||s.sugar<=2||a.errand||
    best?.heavy||s.opening?.active&&s.opening.id===a.id)return false
  const arrivals=recent(s,h)
  const better=!outbound&&!arrivals.length&&pioneer(s,a,best)
  if(!better&&outbound<1+arrivals.length)return false
  a.holding=true
  a.reason=better?'Yielding to Worker '+better.number+' for a seed trip':
    'Waiting for a successful forager · '+arrivals.length+' recent returns'
  a.wait=1.5
  h.pauses++
  return true
}

export function restSavings(s,dt){
  const h=s.pulse
  if(!active(s,h)||s.heat<.4&&s.climate?.event!=='drought')return
  for(const a of s.ants)if(a.holding&&a.auto&&!a.rival&&!a.load&&a.task==='idle'&&gate(s,a)){
    const units=Math.min(s.energy,dt*.45)
    s.energy-=units
    h.saved+=units
  }
}

export function harvesterHTML(s){
  if(s.lineage?.species!=='seed')return ''
  const h=s.pulse
  const history=h?.enabled?recent(s,h):[]
  const waiting=s.ants.filter(a=>a.auto&&a.task==='idle'&&a.holding).length
  const last=history.at(-1)
  const note=h?.enabled?'<p>One pioneer + '+history.length+' returns in '+span(s)+'s · '+waiting+' waiting'+
    (last?' · Worker '+last.number+' returned '+Math.floor(s.time-last.at)+'s ago':'')+
    '. Saved about '+(h.saved/75).toFixed(1)+' sugar.</p>':''
  return '<section class="habitat"><small>AT THE ENTRANCE</small><h2>'+grainCrew(s)+'</h2>'+
    '<p>Unload from dry ground before your gathering hours end. Sun families stop later in the morning but start later in the evening. Check each sister in Workers.</p>'+
    '<h2>Wait for returners</h2>'+
    '<p>Let a forager lead. At the entrance, sisters favor one likely to bring back a seed. Each delivery frees another to leave. A hot, quiet entrance saves food, but a long route can leave sisters waiting. At two sugar they all go.</p>'+
    '<button data-act="lineage:grain-pace" aria-pressed="'+!!h?.enabled+'">'+(h?.enabled?'Release waiting workers':'Pace departures')+'</button>'+note+
    '<details><summary>Why count returns?</summary><p>Returning red harvesters stimulate departures through encounters near the entrance. Waiting can limit water loss in dry air. The game represents that saving as reduced sugar use while resting. Each family’s daily shift in seed gathering is a game rule. All have the same total gathering time.</p></details></section>'
}

// Even a disabled pulse forgets a worker's old hold at the gate.
export default {
  id:'harvester',species:'seed',applies:s=>s.lineage?.species==='seed',
  deposit(s,a){if(s.pulse)homecoming(s,a)},
  waitForReturns:(s,a,best,count)=>s.pulse&&holdAtGate(s,a,best,count),
  conserve(s,dt){if(s.pulse)restSavings(s,dt)}
}
