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
  r.read=true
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
    if(r.read||w.time-r.last>100)continue
    const a=find(w,r.from),b=find(w,r.to)
    if(!status(a,b,r)||familiar(a,b)||scentGap(a,b)<=tolerance)continue
    return {kind:'scent',id:b.id,priority:2,title:'A sister turned away · '+b.name,
      status:a.name+' → '+b.name+' · scent gap '+scentGap(a,b),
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
  const current='<h2>'+a.name+' → '+b.name+'</h2><p>First refusal at '+clock(r.first)+
    ' · scent gap '+r.gap+'. Lost '+r.sugar+' sugar and '+r.protein+' protein in '+r.missed+
    ' shipments. '+find(w,r.target).name+' was the last destination.</p>'+
    '<p>At '+b.name+', the resident queen’s family has '+adapt(right,b.id)+
    ' upkeep. The family from '+a.name+' would have '+adapt(left,b.id)+'.</p>'+
    '<p>Today’s scents · '+left.recognition+' and '+right.recognition+'. A gap above '+tolerance+
    ' can interrupt a convoy. Nest odor helps workers recognize nestmates. It cannot tell us if the queens belong to different species.</p>'
  if(open)return current+'<p>'+ (familiar(a,b)?'A sister has introduced the two nests.':'The scents have converged.')+' Future carriers can pass this crossing.</p>'
  return current+(busy?'<p>A sister is already traveling.</p>':
    '<p>One worker can settle at '+b.name+' and introduce her colony. She costs '+a.name+
    ' one sugar and leaves permanently. Her 40s trip starts when a worker and a nursery space are both available.</p>'+
    (reason?'<p>'+reason+'. '+(freeSpaces(b.sim)<1?'Hold a place and dig a chamber for faster admission.':'')+'</p>':'')+
    (occupied?'<p>Another branch already has reserved space here.</p>':button('welcomeWorker:'+w.encounters.indexOf(r),waiting?'Release the reserved place':'Hold one place for an introduction')))+
    button('visit:'+b.id,'Visit '+b.name)+
    '<p>Or keep the branches apart. Let one govern itself and its supply routes will close. It will keep choosing local queens.</p>'+
    (a.id!==w.active?button('branch:'+a.id,'Release '+a.name+'…'):'')+
    (b.id!==w.active?button('branch:'+b.id,'Release '+b.name+'…'):'')
}
