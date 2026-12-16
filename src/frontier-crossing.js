// Two local views of one reach. A flight must never serialize the yard,
// its food, crop timing, trace or family into a shared-world command.
import {parkSeed} from './park.js'
import {sunriseBerry} from './sunrise.js'
import {loss} from './return-path.js'
import {atRiver,seedForecast} from './frontier-sunrise.js'
import {nextCohort} from './frontier-aim.js'
import {channel,deck,halfWidth,project,turn} from '../server/sunrise.js'

const traces=new WeakMap()
export const willowFor=flight=>traces.get(flight)
const point=p=>Number.isFinite(p?.x)&&p.x>=0&&p.x<=3200&&Number.isFinite(p.y)&&p.y>=0&&p.y<=2200
export function rememberWillow(w,flight){
  if(w.seed!==parkSeed)return flight
  const n=w.nodes.find(n=>n.id==='creek'),s=n?.sim
  if(!s?.sunrise||!Number.isSafeInteger(s.groundSeed)||!Array.isArray(n.memories))return flight
  const r=n.memories.findLast(r=>r?.habitat==='creek'&&r.groundSeed===s.groundSeed&&
    r.name==='Peach'&&r.cargo==='sugar'&&!r.fromCache&&!r.partner&&
    r.source?.x===sunriseBerry.x&&r.source.y===sunriseBerry.y&&
    (r.fate==='Delivered'||r.fate===loss.flood))
  // An old save without this ground, a carrier or a reliable line
  // cannot supply an example. Never reconstruct a trip from orders.
  if(!r||r.sampled||!Number.isSafeInteger(r.worker)||r.worker<1||
     !Number.isFinite(r.start)||!Number.isFinite(r.end)||!(r.start<r.end&&r.end<=w.time)||
     !Array.isArray(r.path)||r.path.length<2||r.path.length>160||!r.path.every(point))return flight
  traces.set(flight,{worker:r.worker,lost:r.fate===loss.flood,path:r.path.map(p=>project([p.x,p.y]))})
  return flight
}

// A trip started while the river is still high can reach its first
// exposed point after it drains. Limit the lookahead to this ledge trip.
// Recheck on every poll. The offer never reserves food or sends a worker.
export function compareFord(s,n,f,a){
  if(!atRiver(f)||n.id!==f.sites[1]||n.owner!==s.me.id||!(n.guard>1)||
     a?.away||a&&a.owner!==s.me.id)return
  const seed=f.crops[2],tick=s.tick
  if(seed.until)return
  const next=nextCohort(n,a),bias=next?.bias??0
  const [straight,ledge]=seedForecast(f,tick,bias)
  if(seed.ready>Math.max(straight.pickup,ledge.pickup))return
  let wait
  if(straight.lost&&straight.pickup>=seed.ready&&!a?.auto){
    for(let d=1;d<ledge.seconds;d++){
      if(n.family?.brood?.born<=tick+d)break
      const [later]=seedForecast(f,tick+d,bias)
      if(!later.lost&&later.pickup>=seed.ready){wait=d;break}
    }
  }
  const outcome=trip=>trip.pickup<seed.ready?'too early':trip.lost?'flood takes the load':
    (trip.pickup-tick)+'s to pickup · '+trip.seconds+'s round trip'
  return {worker:(next?.generation??0)+1,straight:outcome(straight),ledge:outcome(ledge),wait}
}

// These are centerlines, not measured banks. Use the server projection
// and one frame for both plots, even when a manual return went far afield.
function plots(memory,f){
  const {path,lost}=memory,gate=f.gates[1],seed=f.crops[2]
  const xs=path.map(p=>p.x),ys=path.map(p=>p.y)
  const x=Math.min(470,...xs)-28,y=Math.min(gate.y,...ys)-28
  const box=[x,y,Math.max(gate.x,...xs)+28-x,Math.max(245,...ys)+28-y].join(' ')
  const line=(points,color,width,dash='')=>
    `<polyline points="${points.map(p=>p.x+','+p.y).join(' ')}" stroke="${color}" stroke-width="${width}" ${dash}/>`
  function chart(then){
    const start=then?path[0]:seed,end=then?path.at(-1):gate
    const label=then?'Recorded Willow peach return':'East seed to Ford, straight or via the gold ledge'
    const route=then?path:[seed,turn,gate]
    return `<svg role="img" aria-label="${label}" viewBox="${box}" fill="none" stroke-linejoin="round">
      ${line(channel,'#58c6cd',13)}${line(deck,'#efb258',2*halfWidth)}
      ${line(route,'#241e19',9)}${line(route,then?'#fff7da':'#ffe37d',5)}
      ${then?'':line([seed,gate],'#fffae6',5,'stroke-dasharray="11 7"')}
      <circle cx="${start.x}" cy="${start.y}" r="10" fill="${then?'#ff8a45':'#ffdd81'}" stroke="#3f250e" stroke-width="3"/>
      ${then&&lost?`<path transform="translate(${end.x} ${end.y})" d="M-11 -11L11 11 M11 -11L-11 11" stroke="#ff8369" stroke-width="8"/>`:
      `<circle cx="${end.x}" cy="${end.y}" r="11" fill="#201209" stroke="#fff8df" stroke-width="4"/>`}
    </svg>`
  }
  return `<div><strong>Willow · Worker ${memory.worker}</strong>${chart(true)}${lost?'Flood took the peach at ×':'Peach delivered to the nest'}</div>
    <div><strong></strong>${chart(false)}Dashed straight · solid via ledge</div>`
}

export function willowPanel(holder,memory){
  holder.innerHTML=`<button aria-expanded="false">Compare Willow Creek</button>
    <div class="sf-comparison" hidden>
      <div class="sf-plots"></div>
      <div><strong>Seed</strong> · <span></span><br>
        <strong>Walk to gold ledge</strong> · <span></span>
        <p class="sf-until"></p>
        One guard leaves. Times assume no rivals or pauses. Walking cancels a taught order.
      </div>
      <footer>North up · NHD river. One field unit spans five Willow units. Sampled yard trail. Separate colonies and clocks. Ledge and floods simulated.</footer>
    </div>`
  const button=holder.querySelector('button'),panel=holder.querySelector('.sf-comparison')
  const maps=panel.querySelector('.sf-plots'),[direct,bend]=panel.querySelectorAll('span')
  const tip=panel.querySelector('.sf-until')
  function show(open){
    panel.hidden=!open
    button.setAttribute('aria-expanded',String(open))
    if(open)panel.scrollIntoView({block:'nearest'})
  }
  button.onclick=()=>show(panel.hidden)
  return (s,n,f,a)=>{
    const choice=compareFord(s,n,f,a)
    holder.hidden=!choice
    if(!choice){show(false);return}
    if(!maps.childElementCount)maps.innerHTML=plots(memory,f)
    maps.lastElementChild.firstElementChild.textContent='Ford · Worker '+choice.worker
    direct.textContent=choice.straight
    bend.textContent=choice.ledge
    tip.textContent=choice.wait?'Recheck Seed in about '+choice.wait+'s. She could leave before the water drops.':''
  }
}
