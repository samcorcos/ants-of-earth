import {watchHTML,cacheOrder} from './cache-watch.js'
import {cacheCount,cacheSeen} from './cache-news.js'
// One temporary relay on a taught fruit trail. The stack contains physical
// loads, never pantry units. Only a trip all the way underground earns credit.
import {dist,point,route} from './terrain.js'
import {planRoute,relayCircuit} from './trail.js'
import {webRisk} from './webs.js'

const crew=(s,id)=>s.ants.find(a=>!a.rival&&a.id===id)
const active=(s,a)=>a&&a.auto&&!a.haul&&!a.errand&&['general','carrier'].includes(a.role)&&
  a.task!=='flee'&&a.cooldown<=s.time&&!s.group?.members.some(m=>m.id===a.id)&&
  !(s.opening?.active&&s.opening.id===a.id)
const eligible=(s,a)=>active(s,a)&&!a.visiting&&!a.grip&&!a.inspecting&&!a.nextJob&&
  !a.afterDrop&&!a.resumeWork&&!a.rival&&a.id!==s.player&&a.health>=.8&&!a.load&&
  ['idle','scout','forage'].includes(a.task)&&!(a.task==='forage'&&s.foods[a.source]?.heavy)
const taught=f=>f?.seen&&f.taught&&f.kind==='sugar'&&f.amount>0
const number=a=>'#'+String(a.number).padStart(2,'0')

// Match outer and inner circuit times. A pantry round trip and unload
// take about 5.6s, equivalent to roughly 170 units of two-way walking.
function split(path){
  const lengths=path.slice(1).map((p,i)=>dist(p,path[i]))
  const total=lengths.reduce((a,b)=>a+b,0)
  let left=Math.max(total*.28,(total-170)/2)
  for(let i=0;i<lengths.length;i++){
    if(left<=lengths[i]){
      const a=path[i],b=path[i+1],k=left/lengths[i]
      const cache={x:a.x+k*(b.x-a.x),y:a.y+k*(b.y-a.y)}
      return {cache,innerPath:[...path.slice(0,i+1),cache],outerPath:[cache,...path.slice(i+1)]}
    }
    left-=lengths[i]
  }
}

// planRoute puts the *reachable*, snapped waypoint objects in path. A
// stone avoidance point is not a player's mark, even at a similar bearing.
function divide(plan,mark){
  if(!mark)return split(plan.path)
  const cache=plan.waypoints[mark-1]
  const i=plan.path.indexOf(cache)
  if(i<1||i===plan.path.length-1||dist(cache,plan.path[0])<1||dist(cache,plan.path.at(-1))<1)return
  return {cache,innerPath:plan.path.slice(0,i+1),outerPath:plan.path.slice(i)}
}

const crewFor=(s,f)=>s.ants.filter(a=>eligible(s,a)).sort((a,b)=>dist(a,f)-dist(b,f)).slice(0,2)

const reach=40

// Project up to three seconds of visible movement at ordinary walking
// speed. An empty worker can stop at the fruit. Don't project her through
// it to a farther turn or read her actual destination.
function headingToCache(a,cache,fruit){
  const x=Math.cos(a.angle),y=Math.sin(a.angle)
  const ahead=p=>(p.x-a.x)*x+(p.y-a.y)*y
  const offset=p=>Math.abs((p.x-a.x)*y-(p.y-a.y)*x)
  const turn=ahead(cache)
  if(!(turn>0&&offset(cache)<reach))return false
  const meal=ahead(fruit)
  return !(meal>0&&meal<turn&&offset(fruit)<reach&&dist(cache,fruit)>=reach)
}

export function redNearCache(s,cache,fruit){
  let distance=Infinity,approaching=false
  for(const a of s.ants)if(a.rival&&a.visible&&!a.inside&&!a.visiting){
    const d=dist(a,cache)
    distance=Math.min(distance,d)
    if(a.moving&&!a.load&&d<=3*70)approaching ||= headingToCache(a,cache,fruit)
  }
  return {distance,approaching}
}

function forecast(s,plan,mark){
  const legs=divide(plan,mark)
  if(!legs)return
  const {innerPath,outerPath,cache}=legs
  const inner=relayCircuit(s,innerPath,true),outer=relayCircuit(s,outerPath,false)
  const {distance,approaching}=redNearCache(s,cache,outerPath.at(-1))
  // The outer limit is the local support radius in an encounter. A
  // visible worker in that range can matter without intending to steal.
  const weather=inner.hot||outer.hot?'Hot crossing':inner.mud||outer.mud?'Muddy crossing':''
  const warning=distance<reach?'Red at cache':webRisk(s,[cache])?'Web at cache':
    webRisk(s,outerPath)?'Picker crosses web':webRisk(s,innerPath)?'Porter crosses web':
    distance<110?'Red near cache':approaching?'Red heading toward cache'+(weather?' · '+weather:''):
    inner.risk||outer.risk?'Red near route':weather
  return {mark,cache,pick:outer.seconds,haul:inner.seconds,warning}
}

export function relayOffer(s,f){
  if(!taught(f)||s.satellite||s.over||s.searchNest)return
  const [picker,porter]=crewFor(s,f)
  if(!porter)return
  const plan=planRoute(s,f,f.planned?.points)
  const sites=[]
  for(let i=0;i<=plan.waypoints.length;i++){
    const row=forecast(s,plan,i)
    if(row)sites.push(row)
  }
  if(sites.length)return {picker,porter,sites}
}

const interrupted='Relay interrupted · crew unavailable'

// A local retreat by Red doesn’t tell us whether our relay survived.
// Use only the crew’s last account, even if a thief took more unseen.
export function relayHint(s){
  const p=s.lastRelay
  if(s.satellite||p?.text!==interrupted||s.time-p.at>=12||!p.stolen&&!p.lost)return
  if(![p.source,p.stolen,p.lost].every(Number.isSafeInteger))return
  const count=[p.stolen&&p.stolen+' missing',p.lost&&p.lost+' uncollected'].filter(Boolean).join(' · ')
  const next=p.stolen?'Guard the approach or try another turn.':'Let the porter finish before reassigning the crew.'
  return ['Relay interrupted','Patch '+(p.source+1)+' · '+count+'. '+next,'reviewRelay']
}

function end(s,text){
  const r=s.satellite
  // A dropped load is never a delivery. A sister still carrying a load
  // continues physically home via the ordinary return code.
  // If the crew leaves before checking, the uncollected count is all
  // they can report. Never recover or pay for a missing load here.
  const lost=cacheCount(r)
  s.lastRelay={at:s.time,source:r.source,passed:r.passed,stolen:r.stolen-(r.unseen||0),lost,text}
  delete s.satellite
  return text+(lost?' · '+lost+' uncollected':'')
}

export function satelliteOrder(s,key){
  if(s.searchNest)return 'Finish the nest search first'
  if(/^(guard|release)-/.test(key))return cacheOrder(s,key)
  const r=s.satellite
  if(r){
    if(key!=='stop')return 'One relay at a time'
    if(!cacheCount(r))return end(s,'Relay stopped')
    r.closing='Relay stopped'
    return 'Finishing the cached loads'
  }
  const selected=/^(0|[1-9]\d*)(?:-at-([1-8]))?$/.exec(key)
  const f=selected&&s.foods[Number(selected[1])]
  if(s.over||!taught(f))return 'Bring home fruit to teach an active trail'
  const pair=crewFor(s,f)
  if(pair.length<2)return 'Need two free automatic haulers'
  const [picker,porter]=pair
  const plan=planRoute(s,f,f.planned?.points)
  const legs=divide(plan,Number(selected[2]||0))
  if(!legs)return selected[2]?'That turn is no longer on the trail':'No path to the fruit'
  for(const a of [picker,porter]){
    Object.assign(a,{task:'idle',wait:0,path:[],target:null,source:-1,reason:'Joining the fruit relay'})
  }
  s.satellite={...legs,source:f.id,start:s.time,ends:s.time+180,outer:picker.id,inner:porter.id,
    picker:picker.role,porter:porter.role,loads:[],passed:0,stolen:0}
  return number(picker)+' picks fruit · '+number(porter)+' hauls to the pantry'
}

function wait(a,reason){
  a.wait=.2
  a.reason=reason
  return true
}

// Called for an idle ant only. The normal tunnel worker still has to
// walk the full way out to the main gate before starting the surface leg.
export function shuttle(s,a,surface){
  const r=s.satellite
  const outer=a.id===r.outer
  if(!outer&&a.id!==r.inner)return false
  const f=s.foods[r.source]
  if(outer&&r.closing)return false
  const here=!a.inside&&dist(a,r.cache)<1
  const approach=here?[]:a.inside||dist(a,s.home)<1?r.innerPath.slice(1):route(s,a,r.cache)
  a.source=r.source
  if(outer){
    if(cacheCount(r)>=2)return wait(a,'Relay full · waiting for the porter')
    a.markedTrip=true
    surface(s,a,f,'forage','Picking fruit for the relay',approach.concat(r.outerPath.slice(1)))
  }else if(!here){
    surface(s,a,r.cache,'relay','Collecting from the relay',approach)
  }else{
    if(!r.loads.length)return wait(a,'Waiting at the fruit relay')
    const load=r.loads.shift()
    if(load.roseDrop)a.roseDrop=true
    if(load.crossed)a.crossed=load.crossed
    else delete a.crossed
    a.load='sugar'
    a.searchSample=load.sample||null
    // A picker can pass on her last report here. No update reaches the
    // nest until a real ant brings it within range of a gate.
    if(load.note&&s.recruit){
      const notes=s.recruit.memory[a.id]??={}
      if(!(notes[f.id]?.time>=load.note.time))notes[f.id]=load.note
    }
    surface(s,a,s.home,'home','Delivering relay fruit',r.innerPath.slice(0,-1).reverse())
    a.job='deposit'
    r.passed++
  }
  return true
}

export function shuttlePickup(s,a,f,surface){
  const r=s.satellite
  if(a.id!==r.outer||f.id!==r.source||r.closing)return false
  surface(s,a,r.cache,'home','Carrying fruit to the relay',r.outerPath.slice(0,-1).reverse())
  a.job='deposit'
  if(!f.amount)r.last=true
  return true
}

export function cacheDrop(s,a,reset){
  const r=s.satellite
  if(a.id!==r.outer||!a.load||a.source!==r.source||dist(a,r.cache)>=1||r.loads.length>=2)return false
  r.loads.push({crossed:a.crossed,sample:a.searchSample||null,note:s.recruit?.memory[a.id]?.[a.source]||null})
  if(a.roseDrop){r.loads.at(-1).roseDrop=true;delete a.roseDrop}
  a.load=null
  a.searchSample=null
  delete a.crossed
  a.source=-1
  a.crumbs=[point(a)]
  a.career??={born:0}
  a.career.relayed=(a.career.relayed||0)+1
  reset(a,'idle','Left one fruit load at the relay')
  if(r.last)r.closing='Last fruit collected'
  return true
}

export function advanceSatellite(s,nest,notify){
  const r=s.satellite,outer=crew(s,r.outer),inner=crew(s,r.inner)
  let news=''
  if(r.unseen&&cacheSeen(s,r)){
    news='Relay checked · '+r.unseen+' missing'
    delete r.unseen
  }
  if(!active(s,inner)||inner.role!==r.porter||
    (!r.closing&&(!active(s,outer)||outer.role!==r.picker))){
    return notify(s,end(s,interrupted),'alarm')
  }
  if(s.time>=r.ends)r.closing??='Relay shift ended'
  if(r.closing&&!cacheCount(r))return notify(s,end(s,r.closing)+(news?' · '+news:''))
  if(news)notify(s,news,'alarm')
  if(!r.loads.length||s.tick%6)return
  const thief=s.ants.find(a=>a.rival&&!a.visiting&&!a.inside&&a.auto&&!a.load&&
    ['idle','forage','scout'].includes(a.task)&&dist(a,r.cache)<reach)
  if(!thief)return
  r.loads.shift()
  r.stolen++
  thief.load='sugar'
  thief.source=-1
  nest(s,thief)
  if(!cacheSeen(s,r))r.unseen=(r.unseen||0)+1
  else if(thief.visible&&cacheSeen(s,r,thief))
    notify(s,'Red took a load at the fruit relay · guard the cache','alarm')
  else notify(s,'A load went missing from the fruit relay','alarm')
}

export function satelliteHTML(s,button){
  const r=s.satellite
  if(r){
    const a=crew(s,r.outer),b=crew(s,r.inner)
    if(!b||!r.closing&&!a)return ''
    const picker=r.closing?'':number(a)+' picks · '
    const count=cacheCount(r),last=count&&!cacheSeen(s,r)?'Last seen · ':''
    return '<div class="list"><span><b>Fruit relay · '+s.foods[r.source].name+' '+(r.source+1)+'</b> · '+
      (r.closing?'Finishing':Math.ceil(r.ends-s.time)+'s')+
      '<span class="detail">'+picker+number(b)+' hauls · '+last+count+'/2 cached · '+
      r.passed+' collected · '+(r.stolen-(r.unseen||0))+' missing</span><span class="detail">The cache stays put if you change the trail.</span></span>'+(r.closing?'':button('satellite:stop','Stop'))+'</div>'+
      '<div class="choices">'+(r.closing?'':button('watch:'+a.id,'Watch picker '+number(a)))+
      button('watch:'+b.id,'Watch porter '+number(b))+'</div>'+watchHTML(s,button)
  }
  const choices=s.foods.filter(taught)
  const p=s.lastRelay
  const report=p&&s.time-p.at<120?'<p id="relayReport">'+p.text.replaceAll('<','&lt;')+' · '+p.passed+' collected · '+p.stolen+' missing · '+p.lost+' uncollected</p>':''
  if(!choices.length)return report
  if(s.searchNest||s.ants.filter(a=>eligible(s,a)).length<2)return report
  const leaves=a=>a.task==='forage'&&s.foods[a.source]?.seen?
    ' (leaves '+s.foods[a.source].name+' '+(a.source+1)+')':a.task==='scout'?' (leaves scouting)':''
  const rows=choices.map(f=>{
    const offer=relayOffer(s,f)
    if(!offer)return ''
    const {picker,porter,sites}=offer
    return '<div class="relayPlan"><b>'+f.name+' '+(f.id+1)+'</b> · '+number(picker)+' picks'+leaves(picker)+' · '+number(porter)+' hauls'+leaves(porter)+
      '<div class="policyChoices">'+sites.map(({mark,pick,haul,warning})=>{
        const action='satellite:'+f.id+(mark?'-at-'+mark:'')
        return button(action,(mark?'Turn '+mark:'Auto cache')+
          '<span class="detail">Pick ~'+pick+'s · Haul ~'+haul+'s</span>'+
          (warning?'<span class="relayRisk">'+warning+'</span>':''))
      }).join('')+'</div></div>'
  }).join('')
  if(!rows)return report
  return report+'<details><summary>Fruit relay · two workers for 3 min</summary>'+
    '<p>Mark a turn on the trail to put the cache there. Close to fruit, the picker can beat Red to the last portions. Only two loads fit. The slower trip sets the pace.</p>'+
    rows+'<p>Keep a sister by the cache to deter Red scouts. Passing rivals can still steal. Moving a trail won’t move the cache. Reassigning a worker leaves the fruit behind.</p></details>'
}

export function drawSatellite(ctx,s,zoom){
  const r=s.satellite
  if(!r)return
  ctx.save()
  if(s.ants&&!cacheSeen(s,r))ctx.globalAlpha*=.65
  ctx.translate(r.cache.x,r.cache.y)
  ctx.scale(1/zoom,1/zoom)
  ctx.fillStyle='#302715ee'
  ctx.strokeStyle='#ffdb80'
  ctx.lineWidth=1.5
  ctx.beginPath()
  ctx.ellipse(0,0,19,12,0,0,Math.PI*2)
  ctx.fill()
  ctx.stroke()
  for(let i=0;i<2;i++){
    ctx.beginPath()
    ctx.arc(i*12-6,0,4,0,Math.PI*2)
    if(cacheCount(r)>i){ctx.fillStyle='#ffc857';ctx.fill()}
    else ctx.stroke()
  }
  ctx.restore()
}
