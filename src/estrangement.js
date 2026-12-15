// Remember the first social break on a live link, even after observers
// deliver a later shipment. Costs here are only for actual arrivals.
import {familiar,scentGap,tolerance} from './scent.js'
import {freeSpaces,readiness,relocate} from './migration.js'
import {cost} from './lineage.js'

const find=(w,id)=>w.nodes.find(n=>n.id===id)
const live=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const pct=n=>(n>0?'+':'')+n+'%'
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const status=(a,b,r)=>live(a)&&live(b)&&a.sim.seed===r.left&&b.sim.seed===r.right
const button=(action,label)=>'<button data-act="'+action+'">'+label+'</button>'

export function turnedAway(w,t){
  const {from,to,gap}=t.barrier
  const a=find(w,from),b=find(w,to)
  if(!live(a)||!live(b))return
  const ledger=w.encounters??=[]
  let r=ledger.find(r=>r.from===from&&r.to===to&&status(a,b,r))
  if(!r){
    r={from,to,gap,left:a.sim.seed,right:b.sim.seed,first:w.time,
      origin:a.sim.lineage?.recognition,destination:b.sim.lineage?.recognition,
      missed:0,sugar:0,protein:0}
    ledger.unshift(r)
    // Keep the most recent pair for each current link plus a few old encounters.
    if(ledger.length>24)ledger.pop()
  }
  r.missed++
  r.last=w.time
  r.cargo=t.cargo||'sugar'
  r.target=t.to
  if(t.cargo==='protein')r.protein++
  else r.sugar+=2
}
export function introduction(w,r){
  if(!r)return 'Choose a crossing'
  const a=find(w,r.from),b=find(w,r.to)
  if(!status(a,b,r))return 'This crossing has changed hands'
  if(b.sim.welcome?.seed===r.left){
    delete b.sim.welcome
    return 'Nursery reopened'
  }
  if(familiar(a,b)||scentGap(a,b)<=tolerance)return 'The crossing is already open'
  if(b.sim.welcome||b.sim.refuge)return 'Release the current reservation first'
  b.sim.welcome={from:a.id,seed:r.left,host:r.right}
  return 'One place held for a sister at '+b.name
}

export function introductions(w,send,log){
  for(const b of w.nodes){
    const h=b.sim?.welcome
    if(!h)continue
    const a=find(w,h.from)
    if(!live(a)||!live(b)||a.sim.seed!==h.seed||b.sim.seed!==h.host||familiar(a,b)||scentGap(a,b)<=tolerance){
      delete b.sim.welcome
      continue
    }
    if(readiness(a,b,1))continue
    const party=relocate(a,b,1)
    send(w,a,b,'move',40,party)
    delete b.sim.welcome
    log(w,'Worker '+party.party[0].number+' from '+a.name+' will introduce her scent at '+b.name,b.id)
  }
}
export function scentWarning(w){
  for(const r of w.encounters||[]){
    if(w.time-r.last>100)continue
    const a=find(w,r.from),b=find(w,r.to)
    if(!status(a,b,r)||familiar(a,b)||scentGap(a,b)<=tolerance||b.sim.welcome?.seed===r.left||a.sim.introducing?.[b.id]===r.right)continue
    return {kind:'scent',id:b.id,priority:2,title:'A sister turned away · '+b.name,
      status:r.cargo==='protein'?'1 protein refused · 2 delivered':'2 sugar refused · 4 delivered',
      detail:'One carrier was refused entry. Compare their queens and decide whether to introduce a worker.',
      actions:button('encounter:'+w.encounters.indexOf(r),'Compare branches')}
  }
}
export function crossingLinks(w){
  return (w.encounters||[]).map((r,i)=>{
    const a=find(w,r.from),b=find(w,r.to)
    if(!status(a,b,r))return ''
    return button('encounter:'+i,a.name+' → '+b.name+' · '+
      (familiar(a,b)?'Familiar':scentGap(a,b)<=tolerance?'Open':r.missed+' turned away'))
  }).join('')
}
export function crossingHTML(w,r){
  if(!r)return ''
  const a=find(w,r.from),b=find(w,r.to)
  if(!status(a,b,r))return '<p>The old colonies no longer control this route.</p>'
  const left=a.sim.lineage,right=b.sim.lineage
  const open=familiar(a,b)||scentGap(a,b)<=tolerance
  const waiting=b.sim.welcome?.seed===r.left
  const reason=readiness(a,b,1)
  const occupied=b.sim.refuge||b.sim.welcome&&!waiting
  const busy=w.trips.some(t=>t.kind==='move'&&t.from===a.id&&t.to===b.id)
  const adapt=(l,habitat)=>pct(l.generation?cost(l.genes.climate,habitat):0)
  const current='<h2>'+a.name+' → '+b.name+'</h2>'+
    '<p>Lost '+r.sugar+' sugar and '+r.protein+' protein in '+r.missed+
    (r.missed===1?' shipment.':' shipments.')+' Last destination · '+find(w,r.target).name+'.</p>'
  const history='<details><summary>Compare families · '+left.recognition+' and '+right.recognition+'</summary>'+
    '<p>At '+b.name+', residents have '+adapt(right,b.id)+' upkeep. The family from '+a.name+
    ' would have '+adapt(left,b.id)+'.</p><p>First refusal at '+clock(r.first)+
    ' · scent gap '+r.gap+'. A gap above '+tolerance+
    ' can interrupt a convoy. Nest odor helps workers recognize nestmates. It cannot tell us whether the queens belong to different species.</p></details>'
  if(open)return current+'<p>'+(familiar(a,b)?'A sister introduced the two nests.':'The scents have converged.')+' Future carriers can pass this crossing.</p>'+history
  const delay=freeSpaces(b.sim)<1?'The nursery is full. Dig a chamber or wait for a vacancy.':reason
  const choice=busy?'<p>A sister is already traveling.</p>':
    '<p>'+(waiting?'A place is reserved. ':'')+'One sister can move permanently from '+a.name+
    ' to introduce her scent. Cost · 1 sugar and 40 seconds of travel.</p>'+
    (delay?'<p>'+delay+'</p>':'')+
    (occupied?'<p>Another branch already has reserved space here.</p>':button('welcomeWorker:'+w.encounters.indexOf(r),waiting?'Release the reserved place':'Hold one place for an introduction'))
  return current+choice+button('visit:'+b.id,'Visit '+b.name)+history+
    '<details><summary>Let a branch govern itself</summary><p>Its supply routes close. It keeps choosing local queens.</p>'+
    (a.id!==w.active?button('branch:'+a.id,'Release '+a.name+'…'):'')+
    (b.id!==w.active?button('branch:'+b.id,'Release '+b.name+'…'):'')+'</details>'
}
