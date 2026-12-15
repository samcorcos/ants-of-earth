import {seasonForecast} from './seasons-long.js'
import {supplyRoute,supplyTime} from './supply.js'
import {scentBarrier} from './scent.js'
import {runway,shareMin} from './relief.js'

const live=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const stalled=['dry','reserve','blocked']
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const find=(w,id)=>w.nodes.find(n=>n.id===id)
// Explain a missing shipment before the last safe departure. Report only
// the worst exposed basin. Other destinations keep the normal stock watch.
export function interruption(w){
  for(const a of w.nodes){
    const p=a.sim?.pledge
    if(!live(a)||p?.kind!=='sugar'||!stalled.includes(p.state))continue
    const n=find(w,p.to)
    if(!live(n))continue
    const weather=seasonForecast(w,n)
    if(weather.level!==2||weather.peakLeft<=0||weather.peakIn>360)continue
    return {a,n,p,weather}
  }
}

export function backupOffers(w,row){
  const {a,n}=row
  const options=[]
  for(const b of w.nodes){
    if(!live(b)||b===n||b===a||b.aid||b.sim.climate?.closed||b.sim.pledge)continue
    const feeder=supplyRoute(w,b.id,a.id)
    const route=supplyRoute(w,b.id,n.id)
    if(!feeder||!route)continue
    options.push({b,seconds:supplyTime(route),cargo:scentBarrier(w,route)?4:6,
      ready:b.sim.sugar>=shareMin,left:runway(b)})
  }
  return options.sort((x,y)=>Number(y.b.respond)-Number(x.b.respond)||
    Number(y.ready)-Number(x.ready)||y.cargo-x.cargo||x.seconds-y.seconds||y.left-x.left)
}

export function warningHTML(w){
  const row=interruption(w)
  if(!row)return ''
  const {a,n,p,weather}=row
  const f=a.sim.foods[p.source]
  const reason={dry:(esc(f?.name||'Source'))+' #'+(p.source+1)+' ran dry',reserve:'Below the six-sugar reserve',blocked:'No open route'}[p.state]
  const timing=weather.peakIn?'Peak in '+weather.peakIn+'s':weather.peakLeft+'s of peak weather left'
  const offers=backupOffers(w,row)
  let action='Check the pantries below for a direct shipment.'
  if(offers.length){
    action=offers.map(({b,cargo,seconds})=>{
      const surplus=b.sim.sugar-shareMin
      const label=b.respond?'Stop '+esc(b.name)+' sharing':esc(b.name)+' · '+b.sim.sugar+' stored'
      return '<button data-act="pantries:'+(b.respond?'unback':'backup')+':'+n.id+':'+b.id+'" >'+label+
        ' · '+cargo+' in '+seconds+'s'+(surplus<0?' · needs '+(-surplus):'')+'</button>'
    }).join('')+
    '<p>Choose a backup. At 16+ sugar it sends six to the most urgent nest. Travel times are to '+esc(n.name)+'. Another colony may receive aid first.</p>'
  }
  return '<div class="aid-warning"><small>'+weather.event.toUpperCase()+' · '+timing+'</small><p><b>'+esc(a.name)+' → '+n.name+
    '</b><br>'+reason+' · '+p.packed+'/'+p.needed+' packed.</p>'+action+'</div>'
}
