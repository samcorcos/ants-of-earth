import {markRoadReturn,finishRoadBook} from './road-memory.js'
// Trips are stamped at pickup, and only counted after the pantry receipt.
// A second ant already carrying a load when the first arrives is too early.
export function startRoad(f,sites){
  f.road=f.start+'-'+f.attempt
  f.roadBook=true
  for(const n of sites)n.sim.road={run:f.road,patches:{}}
}
export function closeRoad(w){
  finishRoadBook(w,following)
  for(const n of w.nodes)if(n.sim?.road?.run===w.finale.road)delete n.sim.road
}

export function roadHint(s,a){
  const t=a.tripRecord
  if(!s.road||s.road.shared||s.road.run!==t?.road||!a.load||a.inside)return
  if(!t.marked)return t.placed!=null?'Off the marked trail. Bring the load home for food. The next trip can still follow the trail.':undefined
  if(t.pickup==null)return 'This load can count for the patch. Sharing needs two workers who follow the marked return from the food.'
  if(a.task==='home'&&a.path.length>1)return 'Stay on the marked trail to share it. A shortcut still feeds the nest, but loses this return.'
}

const identity=(s,a)=>a.career?.originKey||s.seed+'/'+a.id
const following=(s,a,t,p)=>p?.leader&&t.road===s.road.run&&t.marked&&
  t.placed===p.placed&&t.pickup>p.at&&identity(s,a)!==p.leader

export function roadDelivery(s,a,t){
  const r=s.road
  if(!r||r.run!==t.road||a.visiting)return
  if(!t.marked){
    if(!r.shared&&t.placed!=null&&following(s,a,{...t,marked:true},r.patches[t.source]))markRoadReturn(t,'diverted')
    return
  }
  const id=t.source,f=s.foods[id]
  if(!f||t.placed==null)return
  let p=r.patches[id]
  if(!p||p.placed!==t.placed)p=r.patches[id]={id,name:f.name+' #'+(id+1),placed:t.placed}
  if(r.shared)return
  if(following(s,a,t,p)){
    markRoadReturn(t,'next')
    r.shared=p.name+' · #'+p.number+' then #'+a.number
  }else if(!p.leader&&t.repeat){
    markRoadReturn(t,'first')
    Object.assign(p,{leader:identity(s,a),number:a.number,at:s.time})
  }
}

export const roadGoal={
  goal:'At each of two nests, deliver food from two marked patches and share one of the trails. The two richest nests each spend four sugar at 40s and 80s.',
  tip:'Mark both trails in Orders. Choose Repeat under Send me on the richer patch. After delivery a sister must pick up there and return on that trail. Relay loads count for patches only.'
}

function evidence(n,run){
  const s=n.sim,r=s.road
  if(r?.run!==run)return {note:'Joined too late'}
  const patches=Object.values(r.patches)
  if(r.shared)return {ready:patches.length>=2,note:r.shared+(patches.length>=2?' · ready':' · try another patch')}
  for(const a of s.ants){
    const t=a.tripRecord
    if(!t||!a.load||a.rival||a.visiting)continue
    const p=r.patches[t.source]
    if(following(s,a,t,p))return {note:'#'+a.number+' bringing '+p.name+' home after #'+p.number}
  }
  const first=patches.find(p=>p.leader&&s.foods[p.id]?.amount&&s.foods[p.id].planned?.placed===p.placed)
  if(first)return {note:'#'+first.number+' delivered · send a sister to '+first.name}
  if(patches.some(p=>p.leader))return {note:'Repeat trail ended · try a fresh patch'}
  const routes=s.foods.filter(f=>f.seen&&f.amount&&!f.heavy)
  if(!patches.length&&routes.length<2)return {note:'Scout for a second patch'}
  return {note:Math.min(2,patches.length)+'/2 patches used · try Repeat'}
}

export function roadStatus(w){
  const rows=[]
  for(const n of w.nodes)if(n.owner==='us'&&n.sim&&!n.sim.over)rows.push({n,...evidence(n,w.finale.road)})
  const count=rows.filter(r=>r.ready).length
  return {rows,ready:count>=2,label:count+'/2 nests ready'}
}

export function roadBoard(w){
  const {rows,label}=roadStatus(w)
  const ledger=rows.map(({n,note})=>'<div><span>'+n.name+'<small>'+note+'</small></span>'+
    (w.active===n.id?'':'<button data-act="visit:'+n.id+'">Visit</button>')+'</div>').join('')
  return '<b>'+label+'</b><p>'+roadGoal.goal+'</p><div class="ending-ledger">'+ledger+'</div><p>'+roadGoal.tip+'</p>'
}
