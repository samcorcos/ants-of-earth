import {washLabel,markerHTML,stopMarkers,waitForTrail} from './markers.js'
import {rememberPacker,lineBreak,lineReport} from './shipment.js'
// A standing shipment is assembled at the pantry from actual returning loads.
// Goods in the basket cannot be spent locally or pledged a second time.
import {supplyRoute,supplyTime} from './supply.js'
import {seasonForecast} from './seasons-long.js'

const node=(w,id)=>w.nodes.find(n=>n.id===id)
const open=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const named=f=>f.name+' #'+(f.id+1)
const floor=kind=>kind==='sugar'?6:2
const batch=kind=>kind==='sugar'?6:3
function release(s){
  const p=s.pledge
  if(!p)return
  s[p.kind]+=p.packed
  stopMarkers(s)
  delete s.pledge
}
export function severPledges(w,id){
  for(const t of w.trips)if((t.kind==='supply'||t.kinEndpoint)&&t.route?.slice(1).includes(id))t.interrupted??=id
  for(const n of w.nodes)if(n.sim?.pledge&&(n.id===id||n.sim.pledge.to===id))release(n.sim)
}

export function pledgeOrder(w,to,source){
  const a=node(w,w.active),n=node(w,to)
  if(!open(a))return 'Choose your nest'
  const s=a.sim
  if(to==='stop'){
    release(s)
    return 'Packing stopped · unsent food stays here'
  }
  if(!open(n)||n===a)return 'Choose another nest'
  const f=s.foods[source]
  if(!f?.seen||!f.amount)return 'Find an active food source first'
  release(s)
  const p=s.pledge={to,source:f.id,kind:f.kind,packed:0,needed:batch(f.kind),state:'packing',sent:0}
  p.state=assess(w,a,p).state
  return named(f)+' → '+n.name+' · '+describe(p)
}
export function packDeposit(s,a,units){
  const p=s.pledge
  if(!p||a.rival||a.source!==p.source||p.kind!==a.load||p.state!=='packing')return 0
  const amount=Math.min(units,p.needed-p.packed,Math.max(0,s[p.kind]-floor(p.kind)))
  if(amount){
    s[p.kind]-=amount
    p.packed+=amount
    rememberPacker(s,a,p)
  }
  return amount
}

function assess(w,a,p){
  const n=node(w,p.to),s=a.sim
  if(!open(n)||!open(a))return {state:'blocked'}
  const kind=p.kind
  const inFlight=w.trips.filter(t=>t.kind==='supply'&&(t.cargo||'sugar')===kind&&t.to===n.id)
  if(inFlight.some(t=>t.from===a.id))return {state:'transit'}
  const risk=seasonForecast(w,n)
  const target=kind==='protein'?4:risk.level===2&&risk.peakLeft>0&&risk.peakIn<=360?32:16
  if(n.sim[kind]+inFlight.reduce((sum,t)=>sum+(t.barrier?2*p.needed/3:p.needed),0)>=target)return {state:'full'}
  if(s[kind]<floor(kind))return {state:'reserve'}
  const route=supplyRoute(w,a.id,p.to)
  if(!route)return {state:w.trips.some(t=>t.kind==='supply'||t.kinEndpoint)&&supplyRoute({...w,trips:[]},a.id,p.to)?'busy':'blocked'}
  if(p.packed===p.needed)return {state:'packing',route}
  const f=s.foods[p.source]
  if(!f?.seen||!f.amount){
    if(s.satellite?.source===p.source&&s.satellite.loads.length)return {state:'packing'}
    if(s.ants.some(v=>!v.rival&&v.load===p.kind&&v.source===p.source))return {state:'packing'}
    // Switch only to a route sisters have already demonstrated, never to
    // undiscovered windfalls. Prefer nearby trails with a full batch left.
    const fresh=s.foods.filter(b=>b.seen&&b.taught&&b.kind===kind&&b.amount&&!(b.alarm>s.time))
      .sort((l,r)=>Math.min(3,r.amount)-Math.min(3,l.amount)||
        Math.hypot(l.x-s.home.x,l.y-s.home.y)-Math.hypot(r.x-s.home.x,r.y-s.home.y))[0]
    if(!fresh)return {state:'dry'}
    p.source=fresh.id
  }
  return {state:'packing'}
}
export function pledgeStep(w,a,send,log,walk){
  const s=a.sim,p=s.pledge
  if(!p)return
  const n=node(w,p.to)
  if(!open(n)||!open(a)){release(s);return}
  const old=p.state,source=p.source
  const {state,route}=assess(w,a,p)
  p.state=state
  if(source!==p.source)log(w,a.name+' switched to '+named(s.foods[p.source])+' for '+n.name,a.id)
  if(['blocked','dry','reserve'].includes(state)&&(state!==old||!a.lineBreak)){
    const cause=state==='dry'?named(s.foods[p.source])+' ran dry':
      state==='reserve'?a.name+' fell below its '+floor(p.kind)+' '+p.kind+' reserve':'Relay disconnected'
    lineBreak(w,a,n.id,p.kind,cause)
  }
  if(state!==old&&['blocked','dry'].includes(state))log(w,a.name+' → '+n.name+' · '+describe(p),a.id)
  if(w.won&&p.kind==='sugar'&&(p.washout||p.packed&&state==='packing')){
    const path=route??(state==='packing'?supplyRoute(w,a.id,p.to):null)
    if(waitForTrail(w,a,n,p,path,walk,log))return
  }
  if(!route)return
  send(w,a,n,'supply',supplyTime(route),{route,cargo:p.kind,packedBy:p.last?.number})
  p.packed=0
  p.sent+=p.needed
  p.state='transit'
  log(w,a.name+' · Worker '+p.last.number+' finished packing '+p.needed+' '+p.kind+' for '+n.name,n.id)
}

function describe(p){
  return ({full:'Recipient stocked',dry:'Trail empty · teach another '+p.kind+' trail',reserve:'Restoring local reserves',
    packing:'Gathering for export',busy:'Waiting for traffic',transit:'Shipment underway',blocked:'Reclaim the relay'})[p.state]
}
function followLine(a){
  const s=a.sim,p=s.pledge
  const ant=s.ants.find(v=>!v.rival&&v.source===p.source&&(v.load||v.task==='forage'||v.task==='waiting'||v.outbound?.job==='forage'))??
    s.ants.find(v=>!v.rival&&v.id===p.last?.id&&v.number===p.last.number)
  return ant?'<button data-act="packer:'+a.id+':'+ant.id+'">Follow Worker '+ant.number+' at '+a.name+'</button>':''
}
export function pledgeHTML(w,a,n){
  const s=a.sim,p=s.pledge
  let html=lineReport(w,a)
  if(p){
    const f=s.foods[p.source]
    html+='<hr><small>SUPPLY LINE · '+node(w,p.to).name+'</small><p>'+named(f)+' · '+(washLabel(w,p)||describe(p))+
      '<br>'+p.packed+'/'+p.needed+' '+p.kind+' packed · '+p.sent+' sent'+
      (p.last?'<br>Last load by Worker '+p.last.number:'')+'</p><button data-act="pledge:stop">Stop · unpack '+p.packed+'</button>'+followLine(a)+markerHTML(w,a)
  }
  if(a===n){
    for(const donor of w.nodes.filter(d=>open(d)&&d.sim.pledge?.to===a.id)){
      const line=donor.sim.pledge
      html+='<button data-act="visit:'+donor.id+'">Visit '+donor.name+' · '+line.kind+' · '+(washLabel(w,line)||describe(line))+'</button>'+followLine(donor)
    }
    return html
  }
  const trails=s.foods.filter(f=>f.seen&&f.amount)
  const options=trails.map(f=>'<button data-act="pledge:'+n.id+':'+f.id+'" '+
    (p?.source===f.id&&p.to===n.id?'disabled':'')+'>'+named(f)+' · '+f.amount+' loads · '+f.kind+'</button>').join('')
  return html+'<details><summary>'+(p?'Replace supply line':'Teach a supply line')+'</summary>'+
    '<p>Send 6 sugar or 3 protein from fresh loads. Keep 6 sugar or 2 protein here. Sisters switch to another proven trail when this patch runs dry. Shipments pause at 16 sugar (32 ahead of a crisis) or 4 protein there.</p>'+
    (options||'<p>Scout a patch before choosing a trail.</p>')+'</details>'
}
