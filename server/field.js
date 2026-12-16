import {preserveTrail} from './trail-record.js'
import {rainAfter,guardReserve} from './gate-rules.js'
import {riverSite,floodAt,fruitSteps} from './sunrise.js'
import {crossing,lakeSite,soft} from './natoma.js'
import {needsTeam,fundTeam} from './harvest.js'
import {ordinary,spot,layout,habitat,outwardPace} from './habitat.js'
import { capacity } from './corridor.js'
// Independent shared patches. Movement uses absolute server times so visiting,
// leaving and restoring a save mid-trip cannot change an arrival or harvest.
const gates=[{x:80,y:205},{x:820,y:205}]
const pools=[{x:265,y:205,r:66},{x:635,y:205,r:66}]
const crops=[
  {x:450,y:205,name:'Split fig',value:4,renew:40},
  {x:140,y:85,name:'Seed',value:1,renew:30},
  {x:760,y:85,name:'Seed',value:1,renew:30}
]
// The western shortcut is shorter but crosses seasonal runoff. The eastern
// approach is longer and still passable in Bloom. Site names survive old
// saves whose inserted California seed banks shifted all later numeric IDs.
const ports=['Vancouver Ridge','Vancouver Verge']
const channels=[{x:240,y:198,r:69},{x:638,y:94,r:54}]
const berries=[
  {x:400,y:205,name:'Salmonberry',value:6,renew:60},
  {x:135,y:345,name:'Seed',value:1,renew:30},
  {x:800,y:330,name:'Seed',value:1,renew:30}
]
const port=n=>n.region===4?ports.indexOf(n.name):-1
const host=(w,n)=>ordinary(n)?w.grounds?.[spot(w,n).local.id]:n.region===4?w.shore:w.field
const index=n=>n.id===5||n.id===6?n.id-5:port(n)
export const patchKind=n=>index(n)<0?null:n.region===4?'shore':'fig'
function worker(w,n){
  if(!ordinary(n))return host(w,n)?.workers[index(n)]
  if(!w.grounds)return
  const {local,i}=spot(w,n)
  return w.grounds[local.id]?.workers[i]
}
export function incumbent(w,n){
  const a=worker(w,n)
  return a?.owner===n.owner&&a.keptFor===n.family.generation?(a.cohort?.generation??0)+1:0
}
export function taught(w,n){
  const a=worker(w,n)
  return a?.owner===n.owner&&a.auto&&a.route?.length
}
const gate=a=>(a.land?habitat(a.land).gates:gates)[a.i]
// Called during contact before the field advances. A blocked segment,
// an intermediate turn or a different post cannot supply the missing guard.
export function tiedGuard(w,n){
  const a=worker(w,n)
  if(!a?.away||a.owner!==n.owner||!a.returning||a.queue?.length||
     a.leg?.end!==w.tick||a.leg.blocked)return 0
  const {x,y}=gate(a)
  return a.leg.to.x===x&&a.leg.to.y===y?(a.cohort?.generation??0)+1:0
}
const atCrop=(a,i,t)=>a.land?habitat(a.land).food(i,t):cropAt(i,t,a.coast)
const ids=(w,coast)=>coast?w.shore?.ids??ports.map(name=>w.nodes.find(n=>n.region===4&&n.name===name).id):[5,6]
const plants=a=>a.land?habitat(a.land).crops:a.coast?berries:crops
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const point=({x,y})=>({x,y})
const wet=(t,coast)=>coast?t%600<300:t%120>=60
const change=(t,coast)=>coast?300-t%300:60-t%60
const cropAt=(i,t,coast)=>!coast?crops[i]:i===0&&!wet(t,true)?{...berries[i],value:2,renew:120}:berries[i]
const empty=()=>({workers:[null,null],ready:[0,0,0]})
// One shared cache can replace a seed at a time. The seed clock continues
// underneath it. A pickup consumes that slot and restarts seed renewal.
export function spill(w,n){
  const local=ordinary(n)?spot(w,n):null
  const f=host(w,n)??empty()
  if(f.spill?.until>w.tick)return false
  const i=local?.i??index(n)
  f.spill={slot:i%2+1,until:w.tick+36}
  if(local)(w.grounds??={})[local.local.id]=f
  else if(port(n)>=0){
    f.ids??=ids(w,true)
    w.shore=f
  }else w.field=f
  return true
}
const ration={name:'Spilled ration',value:3}
const spilled=(f,i,t)=>f?.spill?.slot===i&&f.spill.until>t
const ready=(f,i,t)=>spilled(f,i,t)?0:f.ready[i]
function cropView(f,i,t,crop){
  if(spilled(f,i,t))return {...crop,...ration,ready:0,until:f.spill.until}
  return {...crop,ready:f?.ready[i]??0}
}
// A worker scatters viable seeds instead of bringing food into storage.
// Seeds germinate when the hollows flood or coastal runoff returns.
export function sow(w,n){
  const tick=w.tick
  if(!n.ground||n.ground.sown)return false
  n.ground.until=Math.min(n.ground.pending?Infinity:n.ground.until,rainAfter(tick,n.region,w.regions?.[n.region]?.lat))
  n.ground.sown=true
  return true
}
export function loseField(w,n) {
  const leaving=worker(w,n)
  if(leaving)host(w,n).workers[leaving.i]=null
  if(w.shore) for(const r of w.routes) if(r.berryUntil && (r.from===n.id||r.to===n.id)) r.broken=true
}
// Look up the immutable gate layout just once for a pass through all
// sites. Only positions are cached. Each guard limit uses live occupation.
export function fieldLayout(w){
  return w.grounds&&layout(w)
}
export function fieldLimit(w,n,positions){
  const slot=positions?.[n.id]
  const a=slot?w.grounds[slot.local.id]?.workers[slot.i]:(w.field||w.shore||w.grounds)&&worker(w,n)
  return (n.detour?.freight?.run?11:12)-(a?.away?1:0)
}

function speed(a,land,tick){
  const fit=((land?land.moist(tick):wet(tick,a.coast))?-1:1)*(a.cohort?.bias??0)
  return (a.load?34:48)*(a.returning?1:outwardPace(fit,land))
}
function position(w,a,tick) {
  if(!a.leg) return point(a)
  const {to,start,end}=a.leg
  let f=Math.min(1,(tick-start)/(end-start))
  let shore=false
  if(a.land&&lakeSite(w.nodes[a.site-1])){
    // Old saves have straight legs already in transit. Keep their original
    // positions as well as deadlines. The next order uses the new surface.
    const dry=Math.ceil(dist(a,to)/speed(a,habitat(a.land),start))
    const mud=end-start>dry&&crossing(a,to,a.load)
    if(mud){
      f=mud.progress(f)
      shore=true
    }
  }
  return {x:a.x+(to.x-a.x)*f,y:a.y+(to.y-a.y)*f,...(shore?{throughMud:true}:{})}
}

// Test the segment, not just its endpoints. Wet hollows break the trail.
function walk(w,a,to,tick) {
  const land=a.land&&habitat(a.land)
  const mud=land&&lakeSite(w.nodes[a.site-1])&&soft(land.moist(tick),land.change(tick))
    ?crossing(a,to,a.load):null
  const duration=Math.max(1,Math.ceil(dist(a,to)*(mud?.cost??1)/speed(a,land,tick)))
  let first=a.load&&land&&riverSite(w.nodes[a.site-1])?floodAt(a,to,tick,duration):1
  const dx=to.x-a.x,dy=to.y-a.y
  for(const p of land?land.pools:a.coast?channels:pools) {
    const len=dx*dx+dy*dy
    if(!len) continue
    const mid=((p.x-a.x)*dx+(p.y-a.y)*dy)/len
    const span=(p.r**2-(p.x-a.x-mid*dx)**2-(p.y-a.y-mid*dy)**2)/len
    if(span<=0) continue
    const entry=Math.max(0,mid-Math.sqrt(span))
    const exit=Math.min(1,mid+Math.sqrt(span))
    if(entry>=exit) continue
    const at=tick+duration*(mud?mud.time(entry):entry)
    const flood=land?(land.blocked(at)?at:at+land.change(at)):wet(at,a.coast)?at:at+change(at,a.coast)
    if(flood<tick+duration*(mud?mud.time(exit):exit)) first=Math.min(first,(flood-tick)/duration)
  }
  if(first<1 && !a.retreat) {
    const stop=mud?mud.progress(first):first
    a.leg={start:tick,end:tick+Math.max(1,Math.ceil(duration*first)),to:{x:a.x+dx*stop,y:a.y+dy*stop},blocked:true}
  } else a.leg={start:tick,end:tick+duration,to:point(to)}
}

// A lone colony shares its first ripe crop with a local insect. Encounters
// begin on departure, without cost for unopened or abandoned patches.
// These are invented timings for feeding guilds, not species distributions.
const visitors={
  scrub:{name:'Ground beetle',seconds:9},
  marsh:{name:'Hoverfly',seconds:7},
  roots:{name:'Fruit fly',seconds:7}
}
const alone=(w,sites,id)=>sites.every(i=>!w.nodes[i-1].owner||w.nodes[i-1].owner===id)
function wake(w,n,a,f){
  if(!a.land||f.wild?.end||f.wild?.until>w.tick||f.ready[0]>w.tick||w.players[n.owner-1].ai)return
  if(!alone(w,spot(w,n).local.sites,n.owner))return
  f.wild={end:w.tick+visitors[habitat(a.land).cover].seconds}
}
function feed(f,land,tick){
  // Workers take precedence at exact ties. A visitor never removes a load
  // in transit. A fed beetle rests through the next ripening.
  const wild=f.wild
  delete wild.end
  if(f.ready[0]>tick){wild.until=tick+15;return}
  const food=land.food(0,tick)
  wild.ate=tick
  wild.until=tick+food.renew+40
  if(land.cover==='scrub')wild.took=f.ready[0]=tick+food.renew
  else wild.sipUntil=tick+food.renew
}
function sip(f,land,tick){
  const wild=f?.wild
  if(!(wild?.sipUntil>tick))return 0
  const taken=land.cover==='marsh'?2:1+Math.floor((tick-wild.ate)/3)
  return Math.min(taken,land.food(0,tick).value-1)
}
function visitor(w,local,p,f,land){
  const wild=f?.wild
  if(!wild?.end && !(wild?.sipUntil>w.tick) && !alone(w,local.sites,p.id))return
  return {...visitors[land.cover],...wild}
}

function start(w,n,a,path,f=host(w,n)) {
  wake(w,n,a,f)
  // This is a rotating work post. Only change the worker at the gate.
  if(n.family?.generation && n.family.generation!==a.cohort?.generation && n.family.generation!==a.keptFor){
    // Learned destinations survive succession. Personal experience does not.
    delete a.keptFor
    delete a.runs
    a.cohort={generation:n.family.generation,bias:n.family.bias,firstTrip:w.tick}
  }
  n.guard--
  a.away=true
  a.retreat=false
  a.returning=false
  a.steps=[]
  a.queue=path.slice(1)
  a.report='Following the taught trail.'
  walk(w,a,path[0],w.tick)
}

function home(w,a,retreat=false) {
  a.returning=true
  a.retreat=retreat
  a.queue=retreat?[gate(a)]:[...a.steps.slice(0,-1).reverse(),gate(a)]
  walk(w,a,a.queue.shift(),w.tick)
}

function candidate(i,owner,land) {
  return {...(land?habitat(land).gates:gates)[i],i,owner,away:false,auto:false,load:null,route:[],steps:[],queue:[],trips:0,earned:0,report:''}
}

const returningToDuty='Returning to guard duty.'
function recall(w,a) {
  if(!a.away||a.returning) return
  Object.assign(a,point(position(w,a,w.tick)))
  if(a.leg && !a.leg.wait) a.steps.push(point(a))
  home(w,a)
}

// Only react to expeditions that the owner can see. A recall retraces the
// actual outward journey. Even an automatic response may arrive too late.
function threatened(w,n) {
  return n.siegeUntil>w.tick || w.routes.some(r=>!r.outpost && r.to===n.id &&
    (r.type==='raid'||r.type==='claim') && r.owner!==n.owner &&
    !w.deals.some(d=>d.accepted && (d.from===n.owner&&d.to===r.owner || d.to===n.owner&&d.from===r.owner)))
}
function defend(w,n,a) {
  if(!a?.auto || !a.duty || a.owner!==n.owner || w.players[a.owner-1].policy!=='guard' || !threatened(w,n)) return false
  if(!a.returning) {
    recall(w,a)
    a.report=a.away?'Threat detected. Retracing the trail to defend.':'Guard duty. Waiting for danger to pass.'
    if(a.away) {
      a.recalled=true
      a.recalls=(a.recalls??0)+1
    }
  }
  return true
}
export function fieldWarning(w,n) {
  defend(w,n,worker(w,n))
}
// Taught endpoints are normally exact crop coordinates. Preserve the
// existing one-unit tolerance for older paths with fractional positions.
function sourceAt(a,end){
  const options=plants(a)
  for(let i=0;i<options.length;i++){
    const c=options[i]
    if(c.x===end.x&&c.y===end.y)return i
    if(Math.abs(c.x-end.x)<1&&dist(c,end)<1)return i
  }
  return -1
}
const sourceOf=(a,path)=>sourceAt(a,path[path.length-1])

// Save the last proven, hand-guided path. The current leg may have failed
// or been switched to a spare. Never archive an unproven approach.
export function lostTrail(w,n,p,topic){
  const a=worker(w,n)
  if(!Array.isArray(a?.route)||!a.route.at(-1)||a.route.length>13)return
  preserveTrail(n,p,topic,a,gate(a),sourceOf(a,a.route))
}

// The region planner executes this closure immediately after validation.
// A redirect can cross a pickup between polls. Reject it before installing
// even the worker's location, so neighbors need no rollback and replay.
export function fieldOrder(w,n,c,check) {
  const entry=ordinary(n)?spot(w,n):null
  const local=entry?.local,i=entry?.i??index(n), coast=port(n)>=0
  const f=host(w,n)??empty()
  const a=f.workers[i]??candidate(i,n.owner,local?.code)
  if(local){
    check(c.ground===local.id,'Choose the active ground for this nest.')
    check(c.action!=='reserveFig'&&c.action!=='eatFig','Only Fair Oaks figs can be reserved.')
  }
  if(c.action==='move'){
    check(Number.isInteger(c.x)&&c.x>=0&&c.x<=900&&Number.isInteger(c.y)&&c.y>=0&&c.y<=410,'Choose a point on the ground.')
    check(!a.returning,'Let the worker finish returning.')
    check(a.away || n.guard>1,'Leave one guard at home.')
    check(a.steps.length<12,'Return home before extending the trail.')
  }
  // Commit one ordinary pickup after the current manual waypoint.
  // The server identifies the live turn and supplies the destination.
  // No pickup priority, backdating, change of pace or reserved food.
  if(c.action==='after'){
    const leg=a.leg,food=(c.source===0||c.source===i%2+1)&&plants(a)[c.source]
    check(local&&a.owner===n.owner&&a.away&&!a.returning&&!a.auto&&!a.load&&
      leg&&!leg.blocked&&!leg.wait&&leg.end>w.tick&&leg.end===c.turnEnd&&
      leg.to.x===c.x&&leg.to.y===c.y&&sourceAt(a,leg.to)<0,'That turn has passed. Check the worker before choosing again.')
    check(!a.queue.length&&a.steps.length<=10,'Finish or replace this turn before choosing again.')
    check(food,'Choose a food on this ground.')
    return ()=>{
      a.last=w.tick
      a.queue=[point(food)]
      a.report='Taking the turn, then heading for '+food.name.toLowerCase()+'.'
    }
  }
  // Change the work post's next automatic destination. Do not touch
  // steps, queue, load, cohort or the return already in progress. The
  // fee buys the change even if this cargo is lost before she gets home.
  if(c.action==='switch'){
    const p=w.players[n.owner-1],spare=a.paths?.[1]
    check(local&&a.auto&&a.returning&&a.load&&Number.isInteger(a.picked)&&a.picked===c.picked,'Choose the loaded worker on this trip.')
    check(a.route?.length&&sourceOf(a,a.route)===a.load-1&&spare?.length&&sourceOf(a,spare)===c.source,'Choose the other taught food.')
    check(c.source>=0&&c.source!==a.load-1,'Choose a different crop.')
    check(c.plan==='home'||c.source===0&&(c.plan==='crop'||c.plan==='recall'&&p.policy==='guard'),'Review the next pickup plan.')
    check(p.stock>=1,'Spend one stock to change the next trail.')
    return ()=>{
      p.stock--
      a.last=w.tick
      a.paths=[spare,a.route]
      a.route=spare
      if(c.plan==='home')delete a.wait
      else a.wait=true
      a.duty=c.plan==='recall'
      a.report='Next trail changed for 1 stock. Finishing this return.'
    }
  }
  return ()=>performFieldOrder(w,n,c,check,local,i,coast,f,a)
}

function performFieldOrder(w,n,c,check,local,i,coast,f,a) {
  if(local){
    a.land=local.code
    a.site=n.id
  }
  if(coast&&!a.coast) Object.assign(a,{coast:true,site:n.id})
  if(c.action==='retain'){
    const family=n.family,brood=family?.brood
    check(brood && c.generation===brood.generation && c.occupation===(n.occupation??0),'Review the current daughter before assigning this worker.')
    check((a.cohort?.generation??0)===family.generation && a.runs>0,'Let this worker finish a taught delivery first.')
    check(typeof c.enabled==='boolean','Choose the next forager.')
    if(c.enabled)a.keptFor=brood.generation
    else delete a.keptFor
    return
  }
  if(c.action==='scatter'){
    check(typeof c.enabled==='boolean' && (n.ground || !c.enabled),'Choose damaged ground first.')
    a.scatter=c.enabled
    a.report=a.scatter?'Seeds will be scattered on damaged ground.':'Seeds go to the pantry.'
  } else if(c.action==='reserveFig') {
    check(!coast && !a.figUntil && typeof c.enabled==='boolean','Choose a fig trail with an empty cargo slot.')
    a.reserveFig=c.enabled
    a.report=a.reserveFig?'Saving the next fig for a sponsor.':'The next fig feeds this nest.'
  } else if(c.action==='eatFig') {
    check(!coast && a.figUntil>w.tick,'No fresh fig here.')
    const p=w.players[n.owner-1]
    check(capacity(p)-p.stock>=4,'Make room for four stock first.')
    p.stock+=4
    a.earned+=4
    delete a.figUntil
    a.report='Stored fig eaten · +4 stock.'
  } else if(c.action==='pack') {
    check(coast&&!a.berryUntil&&typeof c.enabled==='boolean','Choose a port with an empty cargo slot.')
    a.pack=c.enabled
    a.report=a.pack?'Saving the next ripe salmonberry for a trade voyage.':'The next fruit feeds this colony.'
  } else if(c.action==='eat') {
    check(coast&&a.berryUntil>w.tick,'No ripe salmonberry stored here.')
    check(capacity(w.players[n.owner-1])-w.players[n.owner-1].stock>=6,'Make room for six stock first.')
    w.players[n.owner-1].stock+=6
    a.earned+=6
    delete a.berryUntil
    a.report='Stored salmonberry eaten · +6 stock.'
  } else if(c.action==='move') {
    const target=plants(a).find(p=>dist(p,c)<25)??c
    if(a.away) {
      Object.assign(a,point(position(w,a,w.tick)))
      if(a.leg && dist(a,a.steps.at(-1)??gate(a))>1) a.steps.push(point(a))
      a.queue=[]
      walk(w,a,target,w.tick)
    } else start(w,n,a,[target],f)
    a.auto=false
    a.duty=false
    a.report='Following your direction.'
  } else if(c.action==='home') {
    check(a.away || a.auto,'Already on guard duty.')
    a.auto=false
    a.duty=false
    recall(w,a)
    a.report=a.away?returningToDuty:'At the gate.'
  } else if(c.action==='wait') {
    check(a.auto && sourceOf(a,a.route)===0 && typeof c.enabled==='boolean','Teach a trail to the main crop first.')
    if(c.enabled)a.wait=true
    else {
      delete a.wait
      if(a.leg?.wait){
        recall(w,a)
        a.report='Leaving the crop. The taught trail stays active.'
      }
    }
  } else if(c.action==='duty') {
    check(a.auto && typeof c.enabled==='boolean','Teach this worker a trail before setting standing orders.')
    a.duty=c.enabled
    if(a.away) a.report=a.duty?'Following colony policy.':'Following only the taught trail.'
  } else {
    check(c.action==='teach' && !a.away && a.route.length && !a.auto,'Bring food back before teaching this trail.')
    // A combined teaching order uses only the trail the server saw her
    // deliver. Resolve recall before the first automatic departure.
    if(c.plan!==undefined){
      check(c.plan==='crop'||c.plan==='recall','Choose how to wait for this crop.')
      check(sourceOf(a,a.route)===0,'Wait only at the main crop.')
      check(c.plan!=='recall'||w.players[n.owner-1].policy==='guard','Switch to Guard first.')
      a.wait=true
      a.duty=c.plan==='recall'
    }
    // A spare path must have been walked home with a real load and taught.
    // Retain at most two distinct destinations per occupation.
    a.paths=[a.route,...(a.paths??[]).filter(path=>sourceOf(a,path)!==sourceOf(a,a.route))].slice(0,2)
    a.auto=true
    a.report='Trail taught. Watching the patch.'
  }
  // Replacing a personally taught path also ends its reserve shift.
  if(c.action==='home' || c.action==='move'){
    delete a.wait
    const p=w.players[n.owner-1]
    if(p.skill?.roads?.from===n.id)delete p.skill.roads
    if(p.job?.job==='roads' && p.job.from===n.id)delete p.job
  }
  if(local){
    a.last=w.tick
    w.grounds??={}
    w.grounds[local.id]=f
  }else if(coast) {
    f.ids??=ids(w,true)
    w.shore=f
  } else w.field=f
  f.workers[i]=a
  delegate(w,a,f)
}

function delegate(w,a,f) {
  if(!a.auto) return
  const n=w.nodes[(a.site??a.i+5)-1], p=w.players[n.owner-1]
  if(defend(w,n,a)||a.away) return
  const source=sourceOf(a,a.route)
  const spare=a.duty && p.policy==='harvest' && a.paths?.[1]
  const planting=a.scatter && source>0 && n.ground && !n.ground.sown
  if(p.job?.job==='roads' && p.job.from===n.id && p.job.until>w.tick && p.stock>=24 && !planting && !(source===0 && (a.pack || a.reserveFig))) {
    a.report='Holding the entrance until stores fall below 24.'
    return
  }
  if(p.stock>=capacity(p)&&!planting&&!(needsTeam(w,n)&&!threatened(w,n))&&!(source===0 && (a.reserveFig || (a.pack && wet(w.tick,true))))) a.report='Pantry full. Waiting at the nest.'
  else if(n.guard<=guardReserve || n.siegeUntil>w.tick) a.report='Defending the nest. Five guards must stay.'
  else if(w.tick<a.retry){
    // Keep the actual flood or stump report visible until this retry.
    if(!riverSite(n))a.report='Waiting for the hollows to drain.'
  }
  else if(a.wait && ready(f,source,w.tick)>w.tick) {
    start(w,n,a,a.route,f)
    a.report='Heading out early to wait beside the crop.'
  }
  else if(ready(f,source,w.tick)>w.tick) {
    if(spare && ready(f,sourceOf(a,spare),w.tick)<=w.tick) {
      start(w,n,a,spare,f)
      a.report='Main source empty. Following the spare trail.'
      a.diversions=(a.diversions??0)+1
    } else a.report='Waiting for fresh food.'
  }
  else start(w,n,a,a.route,f)
}

// A bare patch may still be renewing from this worker's own delivery.
// Only credit another worker when every possible pickup was during the
// committed leg. Two seasons can produce the same ripe time.
function missedCrop(a,f,i,tick,start) {
  const ripe=f.ready[i]
  if(i===0&&f.wild?.took===ripe)return 'The beetle got the seeds.'
  const food=atCrop(a,i,tick),periods=[food.renew]
  if(i===0){
    const left=a.land?habitat(a.land).change(tick):change(tick,a.coast)
    const next=atCrop(a,i,tick+left).renew
    if(next!==food.renew)periods.push(next)
  }
  const picks=periods.map(period=>ripe-period).filter((at,j)=>
    at>=0&&at<=tick&&atCrop(a,i,at).renew===periods[j])
  if(picks.length&&picks.every(at=>at>start))return 'Another worker got there first.'
  return 'No '+food.name.toLowerCase()+' ready on arrival.'
}

function arrive(w,f,a,log,remember) {
  const n=w.nodes[(a.site??a.i+5)-1],p=w.players[a.owner-1]
  const {to,blocked,wait,start:began}=a.leg
  a.x=to.x
  a.y=to.y
  a.leg=null
  if(blocked) {
    // A saved leg already contains its exact collision and deadline. A
    // root hit keeps its own report, even where a bank meets the stump.
    const swept=a.load&&a.land&&riverSite(n)&&habitat(a.land).pools.every(p=>dist(a,p)>p.r+1e-6)
    // A takeover removes the work post. Preserve the owner's last real
    // planting attempt in the private seed record until a later success.
    const grant=p.returnSite
    if(swept&&a.load>1&&!a.ration&&a.scatter&&n.ground&&!n.ground.sown&&
       grant?.site===n.id&&!grant.seeded&&grant.until>w.tick){
      const number=(a.cohort?.generation??0)+1
      const path=a.auto?'the taught trail':a.steps.length===1?'the straight crossing':'the return trip'
      remember(w,p,'seed',n.name+' · Worker '+number+' lost a planting seed to the Sunrise flood on '+path+
        '. The truce with '+grant.partner+' had '+(grant.until-w.tick)+'s left.',n)
    }
    a.load=null
    delete a.ration
    delete a.picked
    delete a.sipped
    if(swept){
      const land=habitat(a.land)
      a.retry=land.moist(w.tick)?w.tick+land.change(w.tick):w.tick
      a.report='Sunrise flood took the load. Return over the gold ledge or cross at low water.'
    }else if(a.land){
      const land=habitat(a.land)
      a.retry=land.blocked(w.tick)?w.tick+land.change(w.tick):w.tick
      a.report=land.cover==='roots'?'Roots block this trail. Lead her around the stump.':land.cover==='scrub'?'Sun-baked soil turned her back. Skirt the hot patch.':'The marsh flooded. Try a higher path.'
    }else{
      a.retry=wet(w.tick,a.coast)?w.tick+change(w.tick,a.coast):w.tick
      a.report='Water broke the trail. Try steering above or below the hollow.'
    }
    return home(w,a,true)
  }
  if(!a.returning&&!wait) a.steps.push(point(a))
  if(a.queue.length){
    if(a.land&&!a.auto&&!a.returning)a.report='Turn complete. Racing for the next pickup.'
    return walk(w,a,a.queue.shift(),w.tick)
  }
  if(a.returning) {
    a.returning=false
    a.away=false
    n.guard=Math.min(fieldLimit(w,n),n.guard+1)
    if(n.guard===12) n.mustered=true
    if(a.recalled) {
      a.report='Returned to defend. The taught route is saved.'
      delete a.recalled
    }else if(a.report===returningToDuty)a.report='Back at the gate.'
    if(a.load) {
      const food=a.ration?ration:atCrop(a,a.load-1,a.picked)
      const ripe=a.coast && a.load===1 && food.value===6
      const spoiled=ripe && a.picked+240<=w.tick
      const packed=a.pack && ripe && !spoiled
      if(packed) {
        a.berryUntil=a.picked+240
        a.pack=false
      }
      delete a.picked
      const reserved=!a.coast && a.reserveFig && a.load===1
      if(reserved) {
        a.figUntil=w.tick+90
        a.reserveFig=false
      }
      const planted=!a.ration && a.scatter && a.load>1 && sow(w,n)
      delete a.ration
      if(planted)remember(w,p,'seed',n.name+' · A worker left a viable seed. Visit the site to see who benefits at germination.',n)
      const grant=p.returnSite
      if(planted&&grant?.site===n.id&&!grant.seeded&&grant.until>w.tick){
        grant.seeded=w.tick
        grant.until=p.returnAfter
        const text=p.name+' planted for '+grant.partner+' at '+n.name+'. Recovery truce lasts 24 hours from founding.'
        remember(w,p,'lease',text,n)
        log(w,text,[p.id,grant.host],n.region)
      }
      const available=reserved||packed||spoiled||planted?0:food.value-(a.sipped??0)
      const share=available&&a.auto&&w.harvests?.length&&!threatened(w,n)?fundTeam(w,n,{log,remember}):0
      const amount=Math.min(available-share,capacity(p)-p.stock)
      delete a.sipped
      p.stock+=amount
      a.trips++
      if(a.auto&&!p.ai)a.runs=(a.runs??0)+1
      a.earned+=amount
      if(!p.ai && a.auto && amount>0)(p.skill??={}).roads={from:n.id,origin:n.occupation??0,at:w.tick}
      if(!a.auto) a.route=a.steps
      delete a.retry
      a.load=null
      a.report=planted?'Viable seed scattered. Waiting for water.':reserved?'Fresh fig packed for 90 seconds. Choose a sponsor or eat it.':spoiled?'The salmonberry spoiled on the way home.':packed?'Ripe salmonberry packed. Ship it before it spoils.':food.name+' delivered · +'+amount+' stock.'
      if(share)a.report='Harvest watch · One food sent with two guards. '+amount+' stock stored.'
      if(planted || !a.auto || a.trips===2) log(w,p.name+' at '+n.name+' · '+a.report,[p.id],n.region)
    }
    a.steps=[]
    return
  }
  const source=sourceAt(a,a)
  if(source<0) {
    if((a.coast||a.land) && p.ai) {
      return fieldOrder(w,n,{action:'move',ground:a.land&&spot(w,n).local.id,...plants(a)[0]},ok=>{if(!ok)throw Error('Invalid AI turn')})()
    }
    a.idle=w.tick
    a.report='Choose the next turn or a food source.'
    return
  }
  // Waiting occupies a real guard. A worker who loses a tie goes home
  // empty instead of keeping her place ahead of the next arrivals.
  if(source===0 && a.wait && !wait && f.ready[0]>w.tick){
    a.leg={start:w.tick,end:f.ready[0],to:point(a),wait:true}
    a.report='Waiting here leaves one fewer guard at home.'
    return
  }
  if(ready(f,source,w.tick)>w.tick)a.report=missedCrop(a,f,source,w.tick,began)
  else {
    if(spilled(f,source,w.tick)){
      a.ration=true
      delete f.spill
    }
    a.load=source+1
    if(source===0&&a.land&&f.wild?.sipUntil){
      a.sipped=sip(f,habitat(a.land),w.tick)
      delete f.wild.sipUntil
    }
    if(a.coast||a.land)a.picked=w.tick
    f.ready[source]=w.tick+atCrop(a,source,w.tick).renew
    a.report='Carrying '+(a.ration?ration:plants(a)[source]).name.toLowerCase()+' home.'+
      (a.sipped?' A '+visitors[habitat(a.land).cover].name.toLowerCase()+' took '+a.sipped+' stock.':'')
  }
  home(w,a)
}

// A temporary index covers only moving workers, rebuilt at harvest and
// on replay. During each interval, only an arrival can create another leg.
// A conquest can invalidate a pending movement. arrivals checks its owner.
export function groundClock(w){
  if(!w.grounds)return
  const clock={next:Infinity,due:new Map()}
  for(const id in w.grounds)schedule(clock,id,w.grounds[id])
  return clock
}
function schedule(clock,id,f){
  let at=f.wild?.end??Infinity
  for(const a of f.workers)if(a?.leg&&a.leg.end<at)at=a.leg.end
  if(at===Infinity)return
  if(!clock.due.has(at))clock.due.set(at,[])
  clock.due.get(at).push(id)
  if(at<clock.next)clock.next=at
}
export function nextField(w,clock) {
  let next=Infinity
  for(const f of [w.field,w.shore]) if(f)
    for(const a of f.workers) if(a) next=Math.min(next,a.leg?.end??Infinity,a.berryUntil??Infinity,a.figUntil??Infinity)
  return Math.min(next,clock?.next??Infinity)
}

export function advanceField(w,log,remember,clock) {
  if(w.field) arrivals(w,w.field,log,remember)
  if(w.shore) arrivals(w,w.shore,log,remember)
  if(clock?.next!==w.tick)return
  const ids=clock.due.get(w.tick)
  clock.due.delete(w.tick)
  clock.next=Infinity
  for(const at of clock.due.keys())if(at<clock.next)clock.next=at
  // Arrival order is independent of how many clients requested snapshots.
  for(const id of ids.sort((a,b)=>a-b)){
    const f=w.grounds[id]
    const {local}=spot(w,w.nodes[id-1])
    arrivals(w,f,log,remember,local.sites.length)
    if(f.wild?.end===w.tick)feed(f,habitat(local.code),w.tick)
    schedule(clock,id,f)
  }
}

function arrivals(w,f,log,remember,slots=2) {
  // Longest wait wins. Simultaneous arrivals still use rotating priority.
  // Resolve just these pickups first. No crop can be picked twice.
  let waiting
  for(const a of f.workers)if(a?.leg?.wait&&a.leg.end===w.tick)(waiting??=[]).push(a)
  const first=(Math.floor(w.tick/40)+w.seed)%slots
  if(waiting) {
    const rank=a=>(a.i-first+slots)%slots
    waiting.sort((a,b)=>a.leg.start-b.leg.start||rank(a)-rank(b))
    for(const a of waiting)arrive(w,f,a,log,remember)
  }
  for(let j=0;j<slots;j++) {
    const i=(first+j)%slots
    const a=f.workers[i]
    if(a?.figUntil<=w.tick) {
      delete a.figUntil
      a.report='The stored fig spoiled.'
      log(w,w.nodes[i+4].name+' · '+a.report,[a.owner],0)
    }
    if(a?.berryUntil<=w.tick) {
      delete a.berryUntil
      a.report='The stored salmonberry spoiled.'
      const n=w.nodes[a.site-1]
      log(w,n.name+' · '+a.report,[n.owner],n.region)
    }
    if(a?.leg?.end===w.tick) arrive(w,f,a,log,remember)
  }
}

// A human resident can see either a worker on the same crop or a guard
// missing from the next gate. Keep both observable contests alive, including
// during absence. Unobserved AI-only borders stay on the regional economy.
function inContact(w,n,sites,exclude){
  const resident=id=>{
    if(id===exclude)return false
    const owner=w.nodes[id-1].owner
    return owner&&!w.players[owner-1].ai
  }
  return sites.some(resident)||n.links.some(resident)
}
// Bring in food up to a three-rally reserve. Never test for a human click,
// a standing instruction, or whether a player has opened the field.
const reserve=36
export function contest(w,landing,quiet){
  let positions
  for(let j=0;j<w.nodes.length;j++){
    if(quiet?.[j])continue
    const n=w.nodes[j]
    if(!n.owner||n.guard<=guardReserve||n.siegeUntil>w.tick)continue
    const p=w.players[n.owner-1]
    if(!p.ai||p.stock>=reserve)continue
    const {local,i}=(positions??=layout(w))[n.id]??{i:index(n)}
    const coast=!local&&n.region===4
    const sites=local?.sites??ids(w,coast)
    // A new founder can wake an unobserved gate between harvests. Never
    // replay a missed trip, or trigger a second roll for an existing border.
    if(landing){
      if(!sites.includes(landing.id)&&!n.links.includes(landing.id))continue
      if(inContact(w,n,sites,landing.id))continue
    }else if(!inContact(w,n,sites)){
      if(quiet)quiet[j]=1
      continue
    }
    const f=local?w.grounds?.[local.id]:coast?w.shore:w.field
    const a=f?.workers[i]
    if(a?.away||f?.ready[0]>w.tick||threatened(w,n))continue
    if(!local&&a?.route.length){
      a.auto=true
      a.duty=true
      if(landing)delegate(w,a,f)
      continue
    }
    let goal
    if(local){
      const land=habitat(local.code),turn=fruitSteps(n,land)[i]
      goal=turn&&(land.blocked(w.tick)||land.change(w.tick)<24)?turn:land.crops[0]
    }else{
      if(!coast&&w.tick%120>=40)continue
      goal=coast&&i===0&&wet(w.tick,true)?{x:240,y:60}:cropAt(0,w.tick,coast)
    }
    fieldOrder(w,n,{action:'move',ground:local?.id,...goal},ok=>{if(!ok)throw Error('Invalid AI forage order')})()
  }
}
export function fieldHarvest(w,contacts=true,quiet) {
  // Restored workers, spills and ordinary harvests still advance after
  // a final foothold falls. Only the new expedition search can be empty.
  if(contacts)contest(w,null,quiet?.length===w.nodes.length?quiet:null)
  const clock=w.grounds?{next:Infinity,due:new Map()}:undefined
  if(w.field) harvest(w,w.field,false)
  if(w.shore) harvest(w,w.shore,true)
  for(const id in w.grounds) {
    const f=w.grounds[id],local=spot(w,w.nodes[id-1]).local
    harvest(w,f,false,local)
    if(!f.spill&&!f.wild?.end&&!(f.wild?.until>w.tick)&&!f.workers.some(Boolean)&&f.ready.every(t=>t<=w.tick))delete w.grounds[id]
    else schedule(clock,id,f)
  }
  return clock
}
function harvest(w,f,coast,local) {
  if(f.spill?.until<=w.tick)delete f.spill
  const sites=local?.sites??f.ids
  for(let i=0;i<(sites?.length??2);i++) {
    const n=w.nodes[(sites?.[i]??5+i)-1],p=w.players[n.owner-1],a=f.workers[i]
    if(!p) continue
    if(a?.away && !a.leg && a.idle+60<=w.tick) {
      a.report='Idle scout returning home.'
      home(w,a)
    }
    if(p.ai && !a?.away) {
      if(local){f.workers[i]=null;continue}
      if(p.stock>=reserve||!a?.auto||!inContact(w,n,sites??ids(w,coast)))continue
    }
    if(a?.auto) delegate(w,a,f)
  }
}

// A neighboring colony sees the load in her jaws, never the taught route.
function visibleWorker(w,a,p){
  if(!a)return null
  const seen=a.owner===p.id?a:{owner:a.owner,leg:a.leg,away:a.away,load:a.load,...(a.ration?{ration:true}:{})}
  return {...seen,...position(w,a,w.tick)}
}
export function fieldView(w,p,coast=false) {
  const f=(coast?w.shore:w.field)??empty()
  const sites=ids(w,coast)
  return {gates,sites,names:sites.map(id=>w.nodes[id-1].name),coast,
    pools:coast?channels:pools,wet:wet(w.tick,coast),changeIn:change(w.tick,coast),
    crops:crops.map((_,i)=>cropView(f,i,w.tick,cropAt(i,w.tick,coast))),
    workers:f.workers.map(a=>visibleWorker(w,a,p))}

}

export function shoreView(w,p,nodes) {
  if(nodes.some(n=>n.owner===p.id&&port(n)>=0)) return fieldView(w,p,true)
}
export function shipFruit(w,n,arrival,check) {
  const a=worker(w,n)
  check(a?.berryUntil>arrival,'This voyage needs fresh fruit at arrival. Pack a new salmonberry.')
  const until=a.berryUntil
  delete a.berryUntil
  a.report='Salmonberry sent overseas. Hold both ports until delivery.'
  return until
}

// Only expose a shared field to residents in the requested region.
// A remote owner can see her own worker's status for defense alerts.
export function grounds(w,p,nodes,region){
  const shown=new Set(),views=[]
  for(const n of nodes){
    if(n.owner!==p.id||!ordinary(n))continue
    if(n.region!==region && region!==undefined){
      const a=worker(w,n)
      if(a)n.post={away:a.away,returning:a.returning}
      continue
    }
    const {local}=spot(w,n)
    if(shown.has(local.id))continue
    shown.add(local.id)
    const {sites,code}=local,land=habitat(code),f=w.grounds?.[local.id]
    views.push({id:local.id,sites,visitor:visitor(w,local,p,f,land),steps:fruitSteps(n,land).slice(0,sites.length),names:sites.map(id=>w.nodes[id-1].name),gates:land.gates.slice(0,sites.length),
      region:w.regions[n.region].name,cover:land.cover,pools:land.pools,blocked:land.blocked(w.tick),
      wet:land.moist(w.tick),changeIn:land.change(w.tick),
      crops:land.crops.map((_,i)=>{
        const food=land.food(i,w.tick)
        return cropView(f,i,w.tick,{...food,value:food.value-(i?0:sip(f,land,w.tick))})
      }),
      workers:sites.map((id,i)=>visibleWorker(w,f?.workers[i],p))})
  }
  return views.length?views:undefined
}
