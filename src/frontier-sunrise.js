import {river} from './locality.js'
import {bank,channel,deck,floodAt,halfWidth,riverSite,turn,west} from '../server/sunrise.js'
import {outwardPace} from '../server/habitat.js'
import {atTurn,nearTurn,arrivalHint} from './frontier-aim.js'

export const atRiver=f=>f.region==='American River'&&f.names[0]==='Laurel'
export const ledgeAt=(f,x,y)=>atRiver(f)&&nearTurn({x,y},turn)?turn:null
const water=t=>t%120>=60
export const riverClock=t=>({wet:water(t),changeIn:60-t%60})
const phase=t=>(water(t)?'Low water':'Flood')+' in '+riverClock(t).changeIn+'s'
const onLedge=p=>p?.x===turn.x&&p?.y===turn.y

export function riverPreview(n,tick){
  if(!riverSite(n)||!['Ford','Heron'].includes(n.name))return ''
  const ford=n.name==='Ford'
  return `<div style="display:flex;gap:10px;align-items:center;margin:8px 0" class="f-brief">
    <svg role="img" aria-label="Ford above Sunrise crossing, Heron below. The east seed is south of the water." style="flex:none;width:96px;height:110px" viewBox="628 0 272 350">
      <rect x="628" width="272" height="350" rx="15" fill="#563c26"/>
      <polyline points="${channel.map(p=>p.x+','+p.y).join(' ')}" stroke="#3d9499" stroke-width="${water(tick)?2*bank:13}" fill="none" stroke-linejoin="round"/>
      <path d="M825 56L712 107V205L825 312" stroke="#f6ddac" stroke-width="5" fill="none" stroke-dasharray="10 7"/>
      <circle cx="825" cy="56" r="14" fill="${ford?'#ffe4a2':'#b7a48a'}"/>
      <circle cx="825" cy="312" r="14" fill="${ford?'#b7a48a':'#ffe4a2'}"/>
      <circle cx="712" cy="107" r="11" fill="#f9c04c"/>
      <ellipse cx="712" cy="205" rx="11" ry="16" fill="#edd298"/>
    </svg><span><strong>Sunrise crossing</strong> · ${water(tick)?'High water':'Low water'}<br>${ford?
    'High water strips loads. For the east seed, turn at the gold ledge. Heron can stay on the south bank.':
    'Race Ford to the east seed. High water threatens their crossing while your path stays dry.'}</span></div>`
}

// Fit the north-up centerline and the two ends of the ledge to the
// actual collision geometry. A narrow channel marks low water.
export function drawSunrise(c,f){
  // A pale gravel wash fades downriver. Its edge marks the west limit
  // of the blue water where an exposed carrier can lose her load.
  c.save()
  const gravel=c.createLinearGradient(west-100,0,west,0)
  gravel.addColorStop(0,'#93805000')
  gravel.addColorStop(1,'#ccbc87a0')
  c.strokeStyle=gravel;c.lineWidth=26
  c.beginPath()
  for(const [x,y] of river.slice(20,32))c.lineTo(712+(x-2339)/5,150+(y-1112)/5)
  c.stroke()
  c.restore()
  c.save()
  c.beginPath()
  c.rect(west,0,900-west,410)
  c.clip()
  c.lineJoin=c.lineCap='round'
  c.beginPath()
  for(const p of channel)c.lineTo(p.x,p.y)
  const width=f.wet?2*bank:62/5
  for(const [w,color] of [[width+9,'#45382199'],[width+3,'#c9d2aa'],[width,'#266574'],[width*.68,'#3c919d']]){
    c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  c.beginPath()
  for(const p of deck)c.lineTo(p.x,p.y)
  c.lineWidth=halfWidth*2;c.strokeStyle='#6a4925';c.stroke()
  c.lineWidth=halfWidth;c.strokeStyle='#eec371';c.stroke()
  c.restore()
  c.save()
  for(let j=0;j<33;j++){
    const size=2+j%5
    c.beginPath()
    c.ellipse(west-(j*17)%44,247+j*1.9+(j*13)%9,size,size*.8,j*.9,0,2*Math.PI)
    c.fillStyle=['#796a4c','#b8a37b','#d4c091'][j%3];c.fill()
  }
  c.restore()
}

export function drawBend(c,f,i){
  c.save()
  if(i===1){
    c.beginPath();c.moveTo(f.gates[i].x,f.gates[i].y)
    c.lineTo(turn.x,turn.y);c.lineTo(f.crops[2].x,f.crops[2].y)
    c.setLineDash([3,6]);c.strokeStyle='#ffe7b3';c.lineWidth=2;c.stroke()
  }
  for(const [r,color] of [[14,'#372318'],[11,'#ffd165'],[5,'#674125']]){
    c.beginPath();c.arc(turn.x,turn.y,r,0,2*Math.PI)
    c.fillStyle=color;c.fill()
  }
  c.restore()
}

// Public clock only. Solve each empty leg with that worker's family and
// departure weather. Test each loaded leg at contact, even across a turn.
function seedTrip(path,tick,bias,first=1){
  let t=tick
  const distance=i=>Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y)
  for(let i=first;i<path.length;i++){
    const pace=outwardPace(water(t)?-bias:bias,true)
    t+=Math.ceil(distance(i)/(48*pace))
  }
  const pickup=t
  for(let i=path.length-1;i>0;i--){
    const span=Math.ceil(distance(i)/34)
    if(floodAt(path[i],path[i-1],t,span)<1)return {pickup,lost:true}
    t+=span
  }
  return {pickup,seconds:t-tick}
}
export function seedForecast(f,tick,bias=0){
  const gate=f.gates[1],seed=f.crops[2]
  return [[gate,seed],[gate,turn,seed]].map(path=>seedTrip(path,tick,bias))
}

export const riverTrip=(f,tick,bias,p,first=1)=>seedTrip([f.gates[1],p,f.crops[2]],tick,bias,first)

// Her first leg is already paid. Use the actual turn from Ford. A detour
// adds another return leg, even from the same position.
export function ledgeChoice(f,a,tick){
  if(!atRiver(f)||a?.site!==f.sites[1]||!a.away||a.leg||a.returning||a.auto||
     a.load||!atTurn(a,turn))return
  const gate=f.gates[1],seed=f.crops[2]
  if(seed.until)return
  const tripAt=t=>riverTrip(f,t,a.cohort?.bias??0,a,2)
  const now=tripAt(tick)
  // A pause occupies a guard and can put either leg in a new weather
  // phase. Only compare it if still within the scout's idle allowance.
  const wait=Math.max(0,seed.ready-now.pickup)
  if(wait&&!(tick+wait<a.idle+60))return
  const trip=wait?tripAt(tick+wait):now
  if(trip.lost||trip.pickup<seed.ready)return
  return {wait,loaded:tick+wait+trip.seconds,home:tick+Math.ceil(Math.hypot(gate.x-a.x,gate.y-a.y)/48)}
}

const direct=(a,cache)=>a?.route?.length===1&&a.route[0].x===cache.x&&a.route[0].y===cache.y

const overLedge=(a,seed)=>a?.route?.length===2&&onLedge(a.route[0])&&
  a.route[1].x===seed.x&&a.route[1].y===seed.y

// The handoff panel normally compares the main crop. At Ford, a slower
// pickup can also be useful on the learned shortcut as water recedes.
export function seedHandoff(f,i,a,brood){
  if(i!==1||!atRiver(f)||!brood||!a?.route)return ''
  const first=(a.cohort?.generation??0)+1,next=brood.generation+1
  const seed=f.crops[2]
  if(overLedge(a,seed)){
    const gap=t=>seedForecast(f,t,a.cohort?.bias)[1].pickup-seedForecast(f,t,brood.bias)[1].pickup
    const dry=gap(0),wet=gap(60)
    if(!dry&&!wet)return ''
    const lead=d=>d?'Worker '+(d<0?first:next)+' by '+Math.abs(d)+'s':'tied'
    return ' East seed via the ledge in steady weather · '+lead(dry)+' in Dry · '+lead(wet)+' in Wet.'
  }
  if(!direct(a,seed))return ''
  const pickup=bias=>seedForecast(f,60,bias)[0].pickup
  const shift=pickup(a.cohort?.bias)-pickup(brood.bias)
  if(!shift)return ''
  return ' Worker '+(shift<0?first:next)+' reaches the east seed sooner in Wet. As water falls, Worker '+
    (shift<0?next:first)+'’s later crossing may save the load.'
}

export function riverAdvice(content,v,n,a,me){
  const guide=content.querySelector('[data-river]')
  const {f,tick}=v
  // A manual planter may still have yesterday's report at the gate.
  const sprouted=a?.report==='Viable seed scattered. Waiting for water.'&&!n.ground?.sown
    ?n.ground?'The seed sprouted. Another layer still needs to recover.':'The seed sprouted. Forage here has recovered.':undefined
  if(!guide){
    if(n.name!=='Laurel')return
    if(sprouted)return sprouted
    const west=f.crops[1]
    if((a?.report==='Another worker got there first.'||a?.report==='No seed ready on arrival.')&&a.scatter&&!a.away&&!a.auto&&n.guard>1&&
       n.ground&&!n.ground.sown&&!west.until&&west.ready<=tick&&f.crops[2].ready>tick)
      return a.report+' The west seed is ready. Choose Seed for the short trip. Scattering is on.'
    return
  }
  const b=guide.querySelector('button'),text=guide.querySelector('span')
  const here=a?.away&&!a.returning&&!a.leg&&(onLedge(a)||atTurn(a,turn))
  const toward=a?.leg&&!a.returning&&nearTurn(a.leg.to,turn)
  b.disabled=!!(a?.away&&!here)
  b.textContent=here?'Take east cache':toward?'Approaching ledge':'Walk to gold ledge'
  b.onclick=()=>{
    const {x,y}=here?f.crops[2]:turn
    v.send({action:'move',x,y})
  }
  const bias=a?.keptFor&&a.keptFor===n.family?.generation?a.cohort?.bias:n.family?.bias
  const [cut,bend]=seedForecast(f,tick,bias)
  const cache=f.crops[2]
  // Scatter is an order. It can wake an idle trail before the next
  // harvest. An empty worker can still change course before pickup.
  const idle=a?.auto&&!a.away&&!cache.until
  const plant=idle&&direct(a,cache)&&!a.scatter&&n.ground&&!n.ground.sown&&
    n.guard>5&&!(n.siegeUntil>tick)&&!(a.retry>tick)
  // Compare the next harvest that could find ripe seed with an order
  // right now. Don't guess a future guard response or worker assignment.
  const harvest=Math.ceil(Math.max(tick+1,cache.ready)/15)*15
  const repeat=plant&&a.report==='Waiting for fresh food.'&&!a.duty&&
    !(n.family?.brood?.born<=harvest)&&me&&me.job?.from!==n.id&&me.stock<80-(me.pledge??0)&&
    seedForecast(f,harvest,bias)[0].lost
  const caution=plant&&cache.ready<=tick&&cut.lost?
    ' Walk to the ledge before scattering or she may leave on the shortcut.':
    repeat?' At harvest in '+(harvest-tick)+'s her shortcut risks the flood. Walk to the ledge first.':
    direct(a,cache)?' '+(a.auto?'Repeating':'Teaching')+' the shortcut risks the next flood.':''
  const route=cache.until?'A dropped ration may disappear first. Outside the gold strip high water takes a load.':cache.ready>bend.pickup?'East seed returns in '+(cache.ready-tick)+'s.':
    (cache.ready>cut.pickup?'Too early for the straight pickup.':cut.lost?'Straight loses the load.':'Straight clears in '+cut.seconds+'s.')+
    ' Ledge '+bend.seconds+'s without a pause.'
  text.textContent=phase(tick)+'. '+(here&&!onLedge(a)?
    'At your turn. '+arrivalHint(cache,tick,riverTrip(f,tick,a.cohort?.bias??0,a,2)):
    here&&cache.ready>tick?'At the ledge. The east cache refills in '+(cache.ready-tick)+'s.':
    here?'At the ledge. Continue to the east cache to return this way.':
    toward?(onLedge(a.leg.to)?'Ledge':'Turn')+' in '+(a.leg.end-tick)+'s. Turns cost time away from guard duty.':
    a?.away?'High water strips loads. In the channel the gold strip protects a carrier.':
    'East cache from here if uncontested. '+route+caution)
  if(sprouted)return sprouted
  // A passive report is refreshed at harvest, up to 14s after renewal.
  const last=a?.route?.at(-1)
  if(idle&&cache.ready<=tick&&last?.x===cache.x&&last.y===cache.y&&a.report==='Waiting for fresh food.')
    return 'The east seed is ready. The taught trail is still active.'
}

// A manual rescue changes the proved route. At a restored Ford the
// worker can have old runs but still need to store food on this bend.
// Show only current blocks. Any scout target comes from a visible attack.
export function fordReturn(s,n,f,a,incoming){
  const {me,tick}=s,grant=me.returnSite
  if(!grant?.seeded||grant.site!==n.id||!atRiver(f)||n.name!=='Ford'||
     n.ground||n.family||n.readyAt>tick||n.guard<=5||!a?.runs||a.away||a.duty||
     a.retry>tick||me.job?.from===n.id||Object.values(me.skill??{}).some(k=>k.from===n.id))return
  const seed=f.crops[2]
  if(!overLedge(a,seed))return
  if(a.report==='Seed delivered · +0 stock.')
    return 'Seed delivered · +0 stock. To raise a daughter, this trail needs a delivery that adds stock.'
  if(seed.until)return
  const cap=80-(me.pledge??0),full=me.stock>=cap
  const wasFull=a.report==='Pantry full. Waiting at the nest.'
  if(seed.ready>tick){
    if(a.auto&&wasFull&&!full)return 'Pantry space available. East seed in '+(seed.ready-tick)+'s.'
    return
  }
  if(!a.auto){
    if(a.report!=='Viable seed scattered. Waiting for water.')return
    return full?'Plot restored. Teach the ledge first. To raise a daughter, leave room for an automatic delivery.':
      'Plot restored. Teach the ledge. An automatic delivery that adds stock lets you raise a daughter.'
  }
  const siege=n.siegeUntil-tick
  if(siege>0&&(full||me.food?.nextStock>=cap))
    return 'Siege holds her for '+siege+'s. Harvest can fill the pantry before her trip. Wait for the guards to recover.'
  if(siege>0)return 'Siege holds her for '+siege+'s. The pantry has room for a delivery when the guards recover.'
  if(!wasFull)return
  const launch=tick+15-tick%15
  // A scout costs a guard. Compare the next uncontested trip to a
  // visible attack, including the delay before automatic departure.
  if(incoming&&incoming.arrival<=launch+seedForecast(f,launch)[1].seconds)
    return (full?'Pantry full. ':'Pantry space available. ')+(incoming.arrival<=launch?
      'The attack is due by her next departure. A siege can hold her at the nest.':
      'She may still be out when the attack arrives. Keep a guard for defense.')
  if(!full)return 'Pantry space available. The next harvest in '+(launch-tick)+'s can restart her trail if room remains.'
  const from=incoming&&s.nodes.find(o=>o.id===incoming.from&&o.owner===incoming.owner)
  if(from&&n.links.includes(from.id)&&!me.watch&&!s.routes.some(r=>r.owner===me.id&&r.type==='watch')&&
     n.guard===12&&me.food?.gross<=me.food?.demand)
    return 'Pantry full. A scout to '+from.name+' costs 1 stock and 1 guard. If your worker stores the seed, you can raise a daughter.'
  return 'Pantry full. To raise a daughter, make room for food from this trail.'
}
