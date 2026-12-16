import {cacheCount} from './cache-news.js'
import {washLabel,markerHTML,stopMarkers,waitForTrail} from './markers.js'
import {rememberPacker,lineBreak,lineReport} from './shipment.js'
// A standing shipment is assembled at the pantry from actual returning loads.
// Goods in the basket cannot be spent locally or pledged a second time.
import {supplyRoute,supplyTime} from './supply.js'
import {deliveredReport} from './recruit.js'
import {seasonForecast} from './seasons-long.js'

const node=(w,id)=>w.nodes.find(n=>n.id===id)
const open=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const named=f=>f.name+' #'+(f.id+1)
const floor=kind=>kind==='sugar'?6:2
const batch=kind=>kind==='sugar'?6:3
const basket=(to,f)=>({to,source:f.id,kind:f.kind,packed:0,needed:batch(f.kind),state:'packing',sent:0})
const kinGift=(n,p)=>p.emigrant!=null&&n?.owner==='kin'&&n.sim&&!n.sim.over
function release(s,reason){
  const p=s.pledge
  if(!p)return
  if(p.emigrant!=null&&s.harvestPair?.guest.id===p.emigrant){
    s.harvestPair.stopped=reason||'Packing stopped'
  }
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
  const p=s.pledge=basket(to,f)
  p.state=assess(w,a,p).state
  return named(f)+' → '+n.name+' · '+describe(p)
}
export function packDeposit(s,a,units){
  const p=s.pledge
  if(!p||a.rival||a.source!==p.source||p.kind!==a.load||p.state!=='packing')return 0
  if(p.emigrant!=null){
    const pair=s.harvestPair
    if(!pair||p.emigrant!==a.id||p.last?.time===s.time||a.haul?.sharedAt!==pair.at||a.fruitRun?.at!==s.time||
      a.fruitRun.fall!==pair.fall||a.fruitRun.id!==pair.source)return 0
  }
  const amount=Math.min(units,p.needed-p.packed,Math.max(0,s[p.kind]-floor(p.kind)))
  if(amount){
    s[p.kind]-=amount
    p.packed+=amount
    rememberPacker(s,a,p)
  }
  return amount
}

// A migrant can send one batch from her own fruit returns. Unlike a
// standing colony line this never switches to a different source or sister.
export function branchPledge(w,a,n,f,guest,start=false){
  if(a.sim.pledge)return 'Stop the current supply line in Atlas first'
  if(!n?.sim||guest.career?.homeSeed!==n.sim.seed)return 'Choose her original nest'
  const p={...basket(n.id,f),emigrant:guest.id}
  p.state=assess(w,a,p).state
  if(p.state!=='packing')return describe(p)
  if(start)a.sim.pledge=p
  return ''
}

function interruption(s,n,p){
  const r=s.harvestPair
  if(!r||r.seed!==n.sim.seed||r.from!==n.id||!!r.independent!==(n.owner==='kin'))return 'The receiving nest changed'
  const b=s.ants.find(a=>a.id===p.emigrant&&!a.rival&&!a.visiting)
  if(!b||b.number!==r.guest.number||b.career?.homeSeed!==r.seed)return 'The migrant left the crew'
  // Repeat can end on the frame after unloading the last piece. Keep the
  // paid batch until the next one-second convoy check, even on a dry patch.
  if(p.packed===p.needed&&p.last?.id===b.id)return
  const f=s.foods[r.source]
  if(!f||(f.fell||0)!==r.fall)return 'The fruit changed'
  // The last piece may already be on the way to the pantry.
  if(!f.amount&&!(b.load==='sugar'&&b.source===r.source))return 'Patch empty'
  if(b.haul?.sharedAt!==r.at||b.haul.source!==r.source)
    return f.alarm>s.time?'Alarm on the trail':'The migrant left Repeat'
}

// A standing order lets one worker check a known trail after its
// report expires. It cannot recruit on the strength of a remote count.
const byReport=(s,p)=>p.emigrant==null&&s.recruit&&s.recruit.mode!=='classic'
function lineNews(s,f,p){
  if(!byReport(s,p))return ''
  const note=deliveredReport(s,f)
  if(!note)return '<br>Waiting for a fresh report at the nest'
  const who=Number.isSafeInteger(note.worker)&&note.worker>0?'Worker '+String(note.worker).padStart(2,'0'):'Nest report'
  const amount=!note.amount?'empty':note.amount>=3?'rich':'a little left'
  return '<br>'+who+' · '+amount+' · seen '+Math.floor(s.time-note.time)+'s ago'
}
function assess(w,a,p){
  const n=node(w,p.to),s=a.sim
  const kin=kinGift(n,p)?n.id:null
  if(!open(n)&&!kin||!open(a))return {state:'blocked'}
  if(kin&&w.trips.some(t=>t.kinEndpoint===kin&&!t.interrupted))return {state:'busy'}
  const kind=p.kind
  const inFlight=w.trips.filter(t=>t.kind==='supply'&&(t.cargo||'sugar')===kind&&t.to===n.id)
  if(inFlight.some(t=>t.from===a.id))return {state:'transit'}
  const risk=seasonForecast(w,n)
  const target=kind==='protein'?4:risk.level===2&&risk.peakLeft>0&&risk.peakIn<=360?32:16
  // A one-time gift to an independent nest can fund a competing queen.
  // Standing relief to managed nests still stops at its usual threshold.
  if(!kin&&n.sim[kind]+inFlight.reduce((sum,t)=>sum+(t.barrier?2*p.needed/3:p.needed),0)>=target)return {state:'full'}
  if(s[kind]<floor(kind))return {state:'reserve'}
  const route=supplyRoute(w,a.id,p.to,kin)
  if(!route)return {state:w.trips.some(t=>t.kind==='supply'||t.kinEndpoint)&&supplyRoute({...w,trips:[]},a.id,p.to,kin)?'busy':'blocked'}
  if(p.packed===p.needed)return {state:'packing',route}
  const f=s.foods[p.source]
  const reports=byReport(s,p)
  const stock=b=>reports?deliveredReport(s,b)?.amount:b.amount
  if(!f?.seen||stock(f)===0){
    if(s.satellite?.source===p.source&&cacheCount(s.satellite))return {state:'packing'}
    if(s.ants.some(v=>!v.rival&&v.load===p.kind&&v.source===p.source))return {state:'packing'}
    // Switch only to a route sisters have already demonstrated, never to
    // undiscovered windfalls. Prefer nearby trails with a full batch left.
    const fresh=s.foods.filter(b=>b.seen&&b.taught&&b.kind===kind&&stock(b)>0&&!(b.alarm>s.time))
      .sort((l,r)=>Math.min(3,stock(r))-Math.min(3,stock(l))||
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
  const kin=kinGift(n,p)?n.id:null
  if(!open(n)&&!kin||!open(a)){release(s);return}
  const personal=p.emigrant!=null
  if(personal){
    const reason=interruption(s,n,p)
    if(reason){
      release(s,reason)
      return log(w,a.name+' · '+reason+' · '+p.packed+' sugar unpacked',a.id)
    }
  }
  const old=p.state,source=p.source
  const {state,route}=assess(w,a,p)
  p.state=state
  if(personal&&state!=='packing'){
    release(s,describe(p))
    return log(w,a.name+' · '+describe(p)+' · '+p.packed+' sugar unpacked',a.id)
  }
  if(source!==p.source)log(w,a.name+' switched to '+named(s.foods[p.source])+' for '+n.name,a.id)
  if(['blocked','dry','reserve'].includes(state)&&(state!==old||!a.lineBreak)){
    const cause=state==='dry'?named(s.foods[p.source])+' ran dry':
      state==='reserve'?a.name+' fell below its '+floor(p.kind)+' '+p.kind+' reserve':'Relay disconnected'
    lineBreak(w,a,n.id,p.kind,cause)
  }
  if(state!==old&&['blocked','dry'].includes(state))log(w,a.name+' → '+n.name+' · '+describe(p),a.id)
  if(w.won&&p.kind==='sugar'&&(p.washout||p.packed&&state==='packing')){
    const path=route??(state==='packing'?supplyRoute(w,a.id,p.to,kin):null)
    if(waitForTrail(w,a,n,p,path,walk,log))return
  }
  if(!route)return
  const extra={route,cargo:p.kind,packedBy:p.last?.number}
  if(kin)Object.assign(extra,{kinEndpoint:kin,relayStart:w.tick})
  send(w,a,n,'supply',supplyTime(route),extra)
  p.packed=0
  p.sent+=p.needed
  p.state='transit'
  if(personal){
    s.harvestPair.sentAt=w.time
    delete s.pledge
  }
  log(w,a.name+' · Worker '+p.last.number+' finished packing '+p.needed+' '+p.kind+' for '+n.name,n.id)
}

function describe(p){
  return ({full:'Recipient stocked',dry:'Trail empty · teach another '+p.kind+' trail',reserve:'Restoring local reserves',
    packing:'Gathering for export',busy:'Waiting for traffic',transit:'Shipment underway',blocked:'Reclaim the relay'})[p.state]
}
function followLine(a){
  const s=a.sim,p=s.pledge
  const ant=p.emigrant!=null?s.ants.find(v=>!v.rival&&v.id===p.emigrant):
    s.ants.find(v=>!v.rival&&v.source===p.source&&(v.load||v.task==='forage'||v.task==='waiting'||v.outbound?.job==='forage'))??
    s.ants.find(v=>!v.rival&&v.id===p.last?.id&&v.number===p.last.number)
  return ant?'<button data-act="packer:'+a.id+':'+ant.id+'">Follow Worker '+ant.number+' at '+a.name+'</button>':''
}
export function pledgeHTML(w,a,n){
  const s=a.sim,p=s.pledge
  let html=lineReport(w,a)
  if(p){
    const f=s.foods[p.source]
    html+='<hr><small>SUPPLY LINE · '+node(w,p.to).name+'</small><p>'+named(f)+' · '+(washLabel(w,p)||describe(p))+lineNews(s,f,p)+
      (p.emigrant!=null?'<br>Shared harvest · one shipment from Worker '+s.harvestPair.guest.number+' only':'<br>Any worker returning from this patch can pack')+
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
    '<p>Send 6 sugar or 3 protein from fresh loads. Any worker returning from the chosen patch can pack. Keep 6 sugar or 2 protein here. Sisters switch to another proven trail when this patch runs dry. Shipments pause at 16 sugar (32 ahead of a crisis) or 4 protein there.</p>'+
    (options||'<p>Scout a patch before choosing a trail.</p>')+'</details>'
}
