// Red harvester foragers respond to encounters with successful returners.
// A short memory near the entrance approximates the contact rate. The time
// windows and metabolic savings are decisions for this game.
import {dist} from './terrain.js'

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

// One pioneer stays free to break a lull. Heavy prey always admits a partner.
// Food in the pantry, a sister's arrival and the current weather are local.
export function holdAtGate(s,a,best,outbound){
  const h=s.pulse
  delete a.holding
  if(!active(s,h)||a.rival||!gate(s,a)||s.sugar<=2||a.errand||
    best?.heavy||s.opening?.active&&s.opening.id===a.id)return false
  const arrivals=recent(s,h)
  if(outbound<1+arrivals.length)return false
  a.holding=true
  a.reason='Waiting for a successful forager · '+arrivals.length+' recent returns'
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
  return '<section class="habitat"><small>AT THE ENTRANCE</small><h2>Wait for returners</h2>'+
    '<p>Let one forager lead. Each delivery frees another to leave. A hot, quiet entrance saves food, but a long route can leave sisters waiting. At two sugar they all go.</p>'+
    '<button data-act="lineage:grain-pace" aria-pressed="'+!!h?.enabled+'">'+(h?.enabled?'Release waiting workers':'Pace departures')+'</button>'+note+
    '<details><summary>Why count returns?</summary><p>Returning red harvesters stimulate departures through encounters near the entrance. Waiting can limit water loss in dry air. The game represents that saving as reduced sugar use while resting. Departure limits and timing are simplified.</p></details></section>'
}
