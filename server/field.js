import { capacity } from './corridor.js'
// Two independent public patches. Movement uses absolute server times so visiting,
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
const host=(w,n)=>n.region===4?w.shore:w.field
const index=n=>n.id===5||n.id===6?n.id-5:port(n)
export const patchKind=n=>index(n)<0?null:n.region===4?'shore':'fig'
const worker=(w,n)=>host(w,n)?.workers[index(n)]
const ids=(w,coast)=>coast?w.shore?.ids??ports.map(name=>w.nodes.find(n=>n.region===4&&n.name===name).id):[5,6]
const plants=a=>a.coast?berries:crops
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const point=({x,y})=>({x,y})
const wet=(t,coast)=>coast?t%600<300:t%120>=60
const change=(t,coast)=>coast?300-t%300:60-t%60
const cropAt=(i,t,coast)=>!coast?crops[i]:i===0&&!wet(t,true)?{...berries[i],value:2,renew:120}:berries[i]
const empty=()=>({workers:[null,null],ready:[0,0,0]})
// A worker scatters viable seeds instead of bringing food into storage.
// Seeds germinate when the hollows flood or coastal runoff returns.
export function sow(w,n){
  const tick=w.tick
  if(!n.ground||n.ground.sown)return false
  const period=n.region<4?120:600
  const rain=n.region<4?60:w.regions[n.region].lat<0?300:0
  n.ground.until=Math.min(n.ground.pending?Infinity:n.ground.until,tick+period-((tick+period-rain)%period))
  n.ground.sown=true
  return true
}
export function loseField(w,n) {
  if(worker(w,n)) host(w,n).workers[index(n)]=null
  if(w.shore) for(const r of w.routes) if(r.berryUntil && (r.from===n.id||r.to===n.id)) r.broken=true
}
export function fieldLimit(w,n) {
  return (w.field||w.shore)&&worker(w,n)?.away?11:12
}

function position(a,tick) {
  if(!a.leg) return point(a)
  const {to,start,end}=a.leg
  const f=Math.min(1,(tick-start)/(end-start))
  return {x:a.x+(to.x-a.x)*f,y:a.y+(to.y-a.y)*f}
}

// Test the segment, not just its endpoints. Wet hollows break the trail.
// Workers that encounter water return empty along their own track.
function walk(a,to,tick) {
  // Pace is chosen at the start of each outward leg, including taught
  // paths. A returning worker's load and movement rules are unchanged.
  const fit=(wet(tick,a.coast)?-1:1)*(a.cohort?.bias??0)
  const pace=a.returning?1:1+Math.max(-.2,Math.min(.2,fit*.0068))
  const duration=Math.max(1,Math.ceil(dist(a,to)/((a.load?34:48)*pace)))
  let first=1
  const dx=to.x-a.x,dy=to.y-a.y
  for(const p of a.coast?channels:pools) {
    const len=dx*dx+dy*dy
    if(!len) continue
    const mid=((p.x-a.x)*dx+(p.y-a.y)*dy)/len
    const span=(p.r**2-(p.x-a.x-mid*dx)**2-(p.y-a.y-mid*dy)**2)/len
    if(span<=0) continue
    const entry=Math.max(0,mid-Math.sqrt(span))
    const exit=Math.min(1,mid+Math.sqrt(span))
    if(entry>=exit) continue
    const at=tick+duration*entry
    const flood=wet(at,a.coast)?at:at+change(at,a.coast)
    if(flood<tick+duration*exit) first=Math.min(first,(flood-tick)/duration)
  }
  if(first<1 && !a.retreat) {
    a.leg={start:tick,end:tick+Math.max(1,Math.ceil(duration*first)),to:{x:a.x+dx*first,y:a.y+dy*first},blocked:true}
  } else a.leg={start:tick,end:tick+duration,to:point(to)}
}

function start(w,n,a,path) {
  // This is a rotating work post. Only change the worker at the gate.
  if(n.family?.generation && n.family.generation!==a.cohort?.generation){
    a.cohort={generation:n.family.generation,bias:n.family.bias,firstTrip:w.tick}
  }
  n.guard--
  a.away=true
  a.retreat=false
  a.returning=false
  a.steps=[]
  a.queue=path.slice(1)
  a.report='Following the taught trail.'
  walk(a,path[0],w.tick)
}

function home(w,a,retreat=false) {
  a.returning=true
  a.retreat=retreat
  a.queue=retreat?[gates[a.i]]:[...a.steps.slice(0,-1).reverse(),gates[a.i]]
  walk(a,a.queue.shift(),w.tick)
}

function candidate(i,owner) {
  return {...gates[i],i,owner,away:false,auto:false,load:null,route:[],steps:[],queue:[],trips:0,earned:0,report:''}
}

function recall(w,a) {
  if(!a.away||a.returning) return
  Object.assign(a,position(a,w.tick))
  if(a.leg) a.steps.push(point(a))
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
const sourceOf=(a,path)=>plants(a).findIndex(c=>dist(c,path.at(-1))<1)

export function fieldOrder(w,n,c,check) {
  const i=index(n), coast=port(n)>=0
  check(i>=0,'Choose a shared foraging ground.')
  const f=host(w,n)??empty()
  const a=f.workers[i]??candidate(i,n.owner)
  if(coast&&!a.coast) Object.assign(a,{coast:true,site:n.id})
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
    check(Number.isInteger(c.x)&&c.x>=0&&c.x<=900&&Number.isInteger(c.y)&&c.y>=0&&c.y<=410,'Choose a point on the ground.')
    check(!a.returning,'Let the worker finish returning.')
    check(a.away || n.guard>1,'Leave one guard at home.')
    check(a.steps.length<12,'Return home before extending the trail.')
    const target=plants(a).find(p=>dist(p,c)<25)??c
    if(a.away) {
      Object.assign(a,position(a,w.tick))
      if(a.leg && dist(a,a.steps.at(-1)??gates[i])>1) a.steps.push(point(a))
      a.queue=[]
      walk(a,target,w.tick)
    } else start(w,n,a,[target])
    a.auto=false
    a.duty=false
    a.report='Following your direction.'
  } else if(c.action==='home') {
    check(a.away || a.auto,'Already on guard duty.')
    a.auto=false
    a.duty=false
    recall(w,a)
    a.report='Returning to guard duty.'
  } else if(c.action==='duty') {
    check(a.auto && typeof c.enabled==='boolean','Teach this worker a trail before setting standing orders.')
    a.duty=c.enabled
    if(a.away) a.report=a.duty?'Following colony policy.':'Following only the taught trail.'
  } else {
    check(c.action==='teach' && !a.away && a.route.length && !a.auto,'Bring food back before teaching this trail.')
    // A spare path must have been walked home with a real load and taught.
    // Retain at most two distinct destinations per occupation.
    a.paths=[a.route,...(a.paths??[]).filter(path=>sourceOf(a,path)!==sourceOf(a,a.route))].slice(0,2)
    a.auto=true
    a.report='Trail taught. Watching the patch.'
  }
  // Replacing a personally taught path also ends its reserve shift.
  if(c.action==='home' || c.action==='move'){
    const p=w.players[n.owner-1]
    if(p.skill?.roads?.from===n.id)delete p.skill.roads
    if(p.job?.job==='roads' && p.job.from===n.id)delete p.job
  }
  if(coast) {
    f.ids??=ids(w,true)
    w.shore=f
  } else w.field=f
  f.workers[i]=a
  delegate(w,a)
}

function delegate(w,a) {
  if(!a.auto) return
  const n=w.nodes[(a.site??a.i+5)-1], p=w.players[n.owner-1]
  if(defend(w,n,a)||a.away) return
  const source=sourceOf(a,a.route)
  const spare=a.duty && p.policy==='harvest' && a.paths?.[1]
  const f=host(w,n)
  const planting=a.scatter && source>0 && n.ground && !n.ground.sown
  if(p.job?.job==='roads' && p.job.from===n.id && p.job.until>w.tick && p.stock>=24 && !planting && !(source===0 && (a.pack || a.reserveFig))) {
    a.report='Holding the entrance until stores fall below 24.'
    return
  }
  if(p.stock>=capacity(p)&&!planting&&!(source===0 && (a.reserveFig || (a.pack && wet(w.tick,true))))) a.report='Pantry full. Waiting at the nest.'
  else if(n.guard<=5 || n.siegeUntil>w.tick) a.report='Defending the nest. Five guards must stay.'
  else if(w.tick<a.retry) a.report='Waiting for the hollows to drain.'
  else if(f.ready[source]>w.tick) {
    if(spare && f.ready[sourceOf(a,spare)]<=w.tick) {
      start(w,n,a,spare)
      a.report='Main source empty. Following the spare trail.'
      a.diversions=(a.diversions??0)+1
    } else a.report='Waiting for fresh food.'
  }
  else start(w,n,a,a.route)
}

function arrive(w,f,a,log,remember) {
  const n=w.nodes[(a.site??a.i+5)-1],p=w.players[a.owner-1]
  const {to,blocked}=a.leg
  Object.assign(a,to)
  a.leg=null
  if(blocked) {
    a.load=null
    delete a.picked
    a.retry=wet(w.tick,a.coast)?w.tick+change(w.tick,a.coast):w.tick
    a.report='Water broke the trail. Try steering above or below the hollow.'
    return home(w,a,true)
  }
  if(!a.returning) a.steps.push(point(a))
  if(a.queue.length) return walk(a,a.queue.shift(),w.tick)
  if(a.returning) {
    a.returning=false
    a.away=false
    n.guard=Math.min(12,n.guard+1)
    if(n.guard===12) n.mustered=true
    if(a.recalled) {
      a.report='Returned to defend. The taught route is saved.'
      delete a.recalled
    }
    if(a.load) {
      const food=cropAt(a.load-1,a.picked,a.coast)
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
      const planted=a.scatter && a.load>1 && sow(w,n)
      if(planted)remember(w,p,'seed',n.name+' · A worker left a viable seed. Visit the site to see who benefits at germination.',n)
      const amount=reserved||packed||spoiled||planted?0:Math.min(food.value,capacity(p)-p.stock)
      p.stock+=amount
      a.trips++
      a.earned+=amount
      if(!p.ai && a.auto && amount>0)(p.skill??={}).roads={from:n.id,origin:n.occupation??0,at:w.tick}
      if(!a.auto) a.route=a.steps
      delete a.retry
      a.load=null
      a.report=planted?'Viable seed scattered. Waiting for water.':reserved?'Fresh fig packed for 90 seconds. Choose a sponsor or eat it.':spoiled?'The salmonberry spoiled on the way home.':packed?'Ripe salmonberry packed. Ship it before it spoils.':food.name+' delivered · +'+amount+' stock.'
      if(planted || !a.auto || a.trips===2) log(w,p.name+' at '+n.name+' · '+a.report,[p.id],n.region)
    }
    a.steps=[]
    return
  }
  const source=plants(a).findIndex(c=>dist(c,a)<1)
  if(source<0) {
    if(a.coast && p.ai) {
      return fieldOrder(w,n,{action:'move',...berries[0]},ok=>{if(!ok)throw Error('Invalid AI turn')})
    }
    a.idle=w.tick
    a.report='Choose the next turn or a food source.'
    return
  }
  if(f.ready[source]>w.tick) a.report='Another worker got there first.'
  else {
    a.load=source+1
    if(a.coast)a.picked=w.tick
    f.ready[source]=w.tick+cropAt(source,w.tick,a.coast).renew
    a.report='Carrying '+plants(a)[source].name.toLowerCase()+' home.'
  }
  home(w,a)
}

export function nextField(w) {
  let next=Infinity
  for(const f of [w.field,w.shore]) if(f)
    for(const a of f.workers) if(a) next=Math.min(next,a.leg?.end??Infinity,a.berryUntil??Infinity,a.figUntil??Infinity)
  return next
}

export function advanceField(w,log,remember) {
  if(w.field) arrivals(w,w.field,log,remember)
  if(w.shore) arrivals(w,w.shore,log,remember)
}

function arrivals(w,f,log,remember) {
  // Alternate tie priority by the fig's refresh cycle, independently of HTTP order.
  const first=(Math.floor(w.tick/40)+w.seed)%2
  for(const i of [first,1-first]) {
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

export function fieldHarvest(w) {
  if(w.field) harvest(w,w.field,false)
  if(w.shore) harvest(w,w.shore,true)
}
function harvest(w,f,coast) {
  for(let i=0;i<2;i++) {
    const n=w.nodes[(f.ids?.[i]??5+i)-1],p=w.players[n.owner-1],a=f.workers[i]
    if(!p) continue
    if(a?.away && !a.leg && a.idle+60<=w.tick) {
      a.report='Idle scout returning home.'
      home(w,a)
    }
    if(p.ai && !a?.away) {
      // Compete only once the adjacent human has started working this patch.
      const rival=f.workers[1-i]
      if(!rival || w.players[rival.owner-1].ai || n.guard<=5 || n.siegeUntil>w.tick || p.stock===capacity(p)) continue
      if(a?.route.length) {a.auto=true;a.duty=true}
      else if(f.ready[0]<=w.tick && (coast||w.tick%120<40)) {
        const goal=coast&&i===0&&wet(w.tick,true)?{x:240,y:60}:cropAt(0,w.tick,coast)
        fieldOrder(w,n,{action:'move',...goal},ok=>{if(!ok)throw Error('Invalid AI forage order')})
        continue
      }
    }
    if(a) delegate(w,a)
  }
}

export function fieldView(w,p,coast=false) {
  const f=(coast?w.shore:w.field)??empty()
  const sites=ids(w,coast)
  return {gates,sites,names:sites.map(id=>w.nodes[id-1].name),coast,
    pools:coast?channels:pools,wet:wet(w.tick,coast),changeIn:change(w.tick,coast),
    crops:crops.map((_,i)=>({...cropAt(i,w.tick,coast),ready:f.ready[i]})),
    workers:f.workers.map(a=>{
      if(!a) return null
      const visible=a.owner===p.id?a:{owner:a.owner,leg:a.leg,away:a.away,load:a.load}
      return {...visible,...position(a,w.tick)}
    })}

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
