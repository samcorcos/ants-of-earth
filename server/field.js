import { capacity } from './corridor.js'
// One public Fair Oaks patch. Movement uses absolute server times so visiting,
// leaving and restoring a save mid-trip cannot change an arrival or harvest.
const gates=[{x:80,y:205},{x:820,y:205}]
const pools=[{x:265,y:205,r:66},{x:635,y:205,r:66}]
const crops=[
  {x:450,y:205,name:'Split fig',value:4,renew:40},
  {x:140,y:85,name:'Seed',value:1,renew:30},
  {x:760,y:85,name:'Seed',value:1,renew:30}
]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const point=({x,y})=>({x,y})
const wet=t=>t%120>=60
const empty=()=>({workers:[null,null],ready:[0,0,0]})
const site=i=>i+5
export const fieldSite=id=>id===5||id===6
export function loseField(w,n) {
  if(w.field && fieldSite(n.id)) w.field.workers[n.id-5]=null
}
export function fieldLimit(w,n) {
  return w.field?.workers[n.id-5]?.away?11:12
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
  const duration=Math.max(1,Math.ceil(dist(a,to)/(a.load?34:48)))
  let first=1
  const dx=to.x-a.x,dy=to.y-a.y
  for(const p of pools) {
    const len=dx*dx+dy*dy
    if(!len) continue
    const mid=((p.x-a.x)*dx+(p.y-a.y)*dy)/len
    const span=(p.r**2-(p.x-a.x-mid*dx)**2-(p.y-a.y-mid*dy)**2)/len
    if(span<=0) continue
    const entry=Math.max(0,mid-Math.sqrt(span))
    const exit=Math.min(1,mid+Math.sqrt(span))
    if(entry>=exit) continue
    const at=tick+duration*entry
    const flood=wet(at)?at:at+60-at%120
    if(flood<tick+duration*exit) first=Math.min(first,(flood-tick)/duration)
  }
  if(first<1 && !a.retreat) {
    a.leg={start:tick,end:tick+Math.max(1,Math.ceil(duration*first)),to:{x:a.x+dx*first,y:a.y+dy*first},blocked:true}
  } else a.leg={start:tick,end:tick+duration,to:point(to)}
}

function start(w,n,a,path) {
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
  if(fieldSite(n.id)) defend(w,n,w.field?.workers[n.id-5])
}
const sourceOf=path=>crops.findIndex(c=>dist(c,path.at(-1))<1)

export function fieldOrder(w,n,c,check) {
  check(fieldSite(n.id),'Choose Dry creek or Fallen peach.')
  const i=n.id-5
  const f=w.field??empty()
  const a=f.workers[i]??candidate(i,n.owner)
  if(c.action==='move') {
    check(Number.isInteger(c.x)&&c.x>=0&&c.x<=900&&Number.isInteger(c.y)&&c.y>=0&&c.y<=410,'Choose a point on the ground.')
    check(!a.returning,'Let the worker finish returning.')
    check(a.away || n.guard>1,'Leave one guard at home.')
    check(a.steps.length<12,'Return home before extending the trail.')
    const target=crops.find(p=>dist(p,c)<25)??c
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
    a.paths=[a.route,...(a.paths??[]).filter(path=>sourceOf(path)!==sourceOf(a.route))].slice(0,2)
    a.auto=true
    a.report='Trail taught. Watching the patch.'
  }
  w.field=f
  f.workers[i]=a
  delegate(w,a)
}

function delegate(w,a) {
  if(!a.auto) return
  const n=w.nodes[site(a.i)-1], p=w.players[n.owner-1]
  if(defend(w,n,a)||a.away) return
  const source=sourceOf(a.route)
  const spare=a.duty && p.policy==='harvest' && a.paths?.[1]
  if(p.stock>=capacity(p)) a.report='Pantry full. Waiting at the nest.'
  else if(n.guard<=5 || n.siegeUntil>w.tick) a.report='Defending the nest. Five guards must stay.'
  else if(w.tick<a.retry) a.report='Waiting for the hollows to drain.'
  else if(w.field.ready[source]>w.tick) {
    if(spare && w.field.ready[sourceOf(spare)]<=w.tick) {
      start(w,n,a,spare)
      a.report='Main source empty. Following the spare trail.'
      a.diversions=(a.diversions??0)+1
    } else a.report='Waiting for fresh food.'
  }
  else start(w,n,a,a.route)
}

function arrive(w,f,a,log) {
  const n=w.nodes[site(a.i)-1],p=w.players[a.owner-1]
  const {to,blocked}=a.leg
  Object.assign(a,to)
  a.leg=null
  if(blocked) {
    a.load=null
    a.retry=w.tick+120-w.tick%120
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
      const food=crops[a.load-1]
      const amount=Math.min(food.value,capacity(p)-p.stock)
      p.stock+=amount
      a.trips++
      a.earned+=amount
      if(!a.auto) a.route=a.steps
      a.load=null
      a.report=food.name+' delivered · +'+amount+' stock.'
      if(!a.auto || a.trips===2) log(w,p.name+' at '+n.name+' · '+a.report,[p.id],n.region)
    }
    a.steps=[]
    return
  }
  const source=crops.findIndex(c=>dist(c,a)<1)
  if(source<0) {
    a.idle=w.tick
    a.report='Choose the next turn or a food source.'
    return
  }
  if(f.ready[source]>w.tick) a.report='Another worker got there first.'
  else {
    a.load=source+1
    f.ready[source]=w.tick+crops[source].renew
    a.report='Carrying '+crops[source].name.toLowerCase()+' home.'
  }
  home(w,a)
}

export function nextField(w) {
  const workers=w.field.workers
  return Math.min(workers[0]?.leg?.end??Infinity,workers[1]?.leg?.end??Infinity)
}

export function advanceField(w,log) {
  const f=w.field
  // Alternate tie priority by the fig's refresh cycle, independently of HTTP order.
  const first=(Math.floor(w.tick/40)+w.seed)%2
  for(const i of [first,1-first]) {
    const a=f.workers[i]
    if(a?.leg?.end===w.tick) arrive(w,f,a,log)
  }
}

export function fieldHarvest(w) {
  const f=w.field
  for(let i=0;i<2;i++) {
    const n=w.nodes[site(i)-1],p=w.players[n.owner-1],a=f.workers[i]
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
      else if(f.ready[0]<=w.tick && w.tick%120<40) {
        fieldOrder(w,n,{action:'move',...crops[0]},ok=>{if(!ok)throw Error('Invalid AI forage order')})
        continue
      }
    }
    if(a) delegate(w,a)
  }
}

export function fieldView(w,p) {
  const f=w.field??empty()
  return {gates,pools,wet:wet(w.tick),changeIn:60-w.tick%60,
    crops:crops.map((c,i)=>({...c,ready:f.ready[i]})),
    workers:f.workers.map(a=>{
      if(!a) return null
      const visible=a.owner===p.id?a:{owner:a.owner,leg:a.leg,away:a.away,load:a.load}
      return {...visible,...position(a,w.tick)}
    })}

}
