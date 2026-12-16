import {capacity,journey} from '../server/corridor.js'
import {canRally,rallyStock,claimSize,richYield,guardReserve,shift,rainAfter,nextHarvestAt} from '../server/gate-rules.js'

// Use only the resident's snapshot. Neither an invitation nor an unsigned
// watch protects a gate. A foreign pantry or future order is never visible.
function hostile({me,tick,deals,nodes},owner){
  if(!owner||owner===me.id)return false
  if(me.returnSite?.host===owner&&me.returnSite.until>tick)return false
  if(nodes?.some(o=>o.owner===owner&&o.truce?.until>tick&&o.truce.partner===me.name))return false
  const h=me.harvest
  if(h?.signed!=null&&h.until>tick&&h.people.includes(owner))return false
  return !deals.some(d=>d.accepted&&(d.from===owner||d.to===owner))
}
function rivals(s,n){
  return s.nodes.filter(o=>n.links.includes(o.id)&&o.guard!=null&&hostile(s,o.owner))
}
const same=(p,q)=>p&&q&&Math.hypot(p.x-q.x,p.y-q.y)<1
export function lastLayer(s,n,f,a){
  const {me,tick}=s,g=n.ground,i=f.sites.indexOf(n.id)
  if(i<0||n.owner!==me.id||n.yield!==richYield-1||!(g?.base>=richYield)||
    g.sown||g.pending||!a||a.ration||a.leg?.blocked)return
  const end=a.away?a.queue?.at(-1)??a.leg?.to:a.route?.at(-1)
  const carry=a.load>1&&f.crops[a.load-1]&&a.returning&&a.leg?.end>tick&&same(end,f.gates[i])
  if(!carry){
    if(a.load||a.returning||!a.scatter)return
    if(!a.away&&(!a.auto||a.duty||a.retry>tick||n.guard<=guardReserve||n.siegeUntil>tick))return
    if(!f.crops.some((crop,j)=>j>0&&!crop.until&&same(end,crop)))return
  }
  // Show an unload time only on the actual final leg. At the gate the
  // earliest possible rain is a lower bound, never a promised pickup.
  const lat=s.regions?.find(r=>r.id===n.region)?.lat
  if(n.region>=4&&lat==null)return
  const back=a.leg?.end??tick
  if(g.until<=rainAfter(back,n.region,lat))return
  const full=me.stock>=capacity(me)
  if(!a.scatter)return full?'Scattering off. No room to store this seed while the pantry is full. Yield stays at '+n.yield+' for now.':undefined
  const neighbors=rivals(s,n).filter(o=>o.guard>claimSize&&s.players.some(p=>p.id===o.owner&&p.ai))
  if(!neighbors.length)return
  const gates=neighbors.slice(0,2).map(o=>o.name+' '+o.guard).join(' · ')
  const clock=carry&&!a.queue?.length?' She unloads in '+(back-tick)+'s.':''
  return 'Yield '+n.yield+' → '+richYield+' may draw raids. Nearby guards · '+gates+'.'+clock+
    ' Stop scattering to delay recovery.'+(full?' Pantry full.':'')
}

// Preserve a live trip, lost food or a specific instruction at the gate.
function idle(s,n,f,a){
  return f.sites.includes(n.id)&&n.owner===s.me.id&&!a?.away&&(!a?.report||
    ['Returning to guard duty.','Defending the nest. Five guards must stay.',
     'Pantry full. Waiting at the nest.','Guard duty. Waiting for danger to pass.'].includes(a.report))
}
export function nurseWatch(s,n,f,a,attacks){
  const {me,tick}=s
  if(!idle(s,n,f,a)||!(n.readyAt<=tick)||me.duty||me.dutyReady>tick||
     me.policy!=='guard'||me.stock<shift.start+shift.pair+shift.reserve)return
  const raids=attacks.filter(r=>r.to===n.id&&r.type==='raid'&&!r.outpost&&hostile(s,r.owner))
  if(!raids.length||raids.length===1&&!(n.siegeUntil>tick&&n.guard<shift.below))return
  const pressure=raids.length>1?raids.length+' raids approaching.':'Under siege.'
  return pressure+' Back to region → Call nurses for '+shift.start+' stock. Below '+shift.below+
    ' guards in a siege, each pair costs '+shift.pair+' more.'
}

// A march that leaves this gate too weak to repel a claim may also expose
// the other end of the trail. Check the current defenders again afterwards.
export function claimWatch(s,n,f,a,attacks){
  const {me,tick}=s
  if(!idle(s,n,f,a)||me.duty||me.stock<claimSize||n.guard<=claimSize)return
  const left=n.guard-claimSize
  const weak=rivals(s,n).filter(o=>o.guard<claimSize)
  if(!weak.length)return
  if(attacks.length){
    const r=attacks[0]
    if(r.type!=='claim'||r.outpost||r.to!==n.id||left>=claimSize)return
    const from=weak.find(o=>o.id===r.from&&o.owner===r.owner)
    if(!from)return
    const last=s.regions.reduce((sum,r)=>sum+r.owned,0)===1
    const help=last&&canRally(me,n,tick,left)?' Guard can rally for '+rallyStock+' stock.':''
    return from.name+' has '+from.guard+' guards. Sending a claim leaves '+left+' here. Keep '+claimSize+' to repel.'+help
  }
  if(!(n.siegeUntil>tick))return
  // As on the region map, suggest inspecting only AI opponents.
  const choices=weak.filter(o=>s.players.some(p=>p.id===o.owner&&p.ai)&&
      !s.routes.some(r=>r.type==='claim'&&r.to===o.id&&r.owner===me.id))
    .sort((x,y)=>x.guard-y.guard||journey(n,x)-journey(n,y))
  if(!choices.length)return
  const target=o=>o.name+' '+o.guard+(o.guard===1?' guard':' guards')+(o.siegeUntil>tick?' (siege)':'')+' · '+journey(n,o)+'s'
  return choices.slice(0,2).map(target).join('. ')+'. Harvest in '+(nextHarvestAt(tick)-tick)+
    's. Back to region → Claim costs '+claimSize+' stock and leaves '+left+' here.'
}
