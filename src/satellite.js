// One temporary relay on a taught fruit trail. The stack contains physical
// loads, never pantry units. Only a trip all the way underground earns credit.
import {dist,point,route} from './terrain.js'
import {planRoute} from './trail.js'

const crew=(s,id)=>s.ants.find(a=>!a.rival&&a.id===id)
const active=(s,a)=>a&&a.auto&&!a.haul&&!a.errand&&['general','carrier'].includes(a.role)&&
  a.task!=='flee'&&a.cooldown<=s.time&&!s.group?.members.some(m=>m.id===a.id)&&
  !(s.opening?.active&&s.opening.id===a.id)
const eligible=(s,a)=>active(s,a)&&!a.rival&&a.id!==s.player&&a.health>=.8&&!a.load&&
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

function end(s,text){
  const r=s.satellite
  // A dropped load is never a delivery. A sister still carrying a load
  // continues physically home via the ordinary return code.
  s.lastRelay={at:s.time,source:r.source,passed:r.passed,stolen:r.stolen,
    lost:r.loads.length,text}
  delete s.satellite
  return text+(r.loads.length?' · '+r.loads.length+' cached loads lost':'')
}

export function satelliteOrder(s,key){
  if(s.searchNest)return 'Finish the nest search first'
  const r=s.satellite
  if(r){
    if(key!=='stop')return 'One relay at a time'
    if(!r.loads.length)return end(s,'Relay stopped')
    r.closing='Relay stopped'
    return 'Finishing the cached loads'
  }
  const f=s.foods[Number(key)]
  if(s.over||!taught(f))return 'Bring home fruit to teach an active trail'
  const pair=s.ants.filter(a=>eligible(s,a)).sort((a,b)=>dist(a,f)-dist(b,f))
  if(pair.length<2)return 'Need two free automatic haulers'
  const [picker,porter]=pair
  const path=planRoute(s,f,f.planned?.points).path
  const legs=split(path)
  if(!legs)return 'No path to the fruit'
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
    if(r.loads.length>=2)return wait(a,'Relay full · waiting for the porter')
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
  if(!active(s,inner)||inner.role!==r.porter||
    (!r.closing&&(!active(s,outer)||outer.role!==r.picker))){
    return notify(s,end(s,'Relay interrupted · crew unavailable'),'alarm')
  }
  if(s.time>=r.ends)r.closing??='Relay shift ended'
  if(r.closing&&!r.loads.length)return notify(s,end(s,r.closing))
  if(!r.loads.length||s.tick%6)return
  const thief=s.ants.find(a=>a.rival&&!a.visiting&&!a.inside&&a.auto&&!a.load&&
    ['idle','forage','scout'].includes(a.task)&&dist(a,r.cache)<40)
  if(!thief)return
  r.loads.shift()
  r.stolen++
  thief.load='sugar'
  thief.source=-1
  nest(s,thief)
  if(thief.visible)notify(s,'Red took a load at the fruit relay · guard the cache','alarm')
}

export function satelliteHTML(s,button){
  const r=s.satellite
  if(r){
    const a=crew(s,r.outer),b=crew(s,r.inner)
    if(!a||!b)return ''
    return '<div class="list"><span><b>Fruit relay · '+s.foods[r.source].name+' '+(r.source+1)+'</b> · '+
      (r.closing?'Finishing':Math.ceil(r.ends-s.time)+'s')+
      '<span class="detail">'+number(a)+' picks · '+number(b)+' hauls · '+r.loads.length+'/2 cached · '+
      r.passed+' collected · '+r.stolen+' stolen</span></span>'+(r.closing?'':button('satellite:stop','Stop'))+'</div>'+
      '<div class="choices">'+(r.closing?'':button('watch:'+a.id,'Watch picker '+number(a)))+
      button('watch:'+b.id,'Watch porter '+number(b))+'</div>'
  }
  const choices=s.foods.filter(taught)
  const p=s.lastRelay
  const report=p&&s.time-p.at<120?'<p>'+p.text.replaceAll('<','&lt;')+' · '+p.passed+' collected · '+p.stolen+' stolen · '+p.lost+' left behind</p>':''
  if(!choices.length)return report
  const count=s.ants.filter(a=>eligible(s,a)).length
  if(count<2&&s.ants.filter(a=>!a.rival).length<3)return report
  return report+'<details><summary>Fruit relay · '+(count<2?'need two free haulers':'two workers for 3 min')+'</summary>'+
    '<p>One sister picks, one hauls from a cache. Red can steal it. A long trail keeps the picker close to fruit. Reassigning either sister abandons the cache.</p>'+
    (count>=2?'<div class="choices">'+choices.map(f=>button('satellite:'+f.id,f.name+' '+(f.id+1))).join('')+'</div>':
      '<p>Release two healthy sisters on Auto as carriers or generalists. The selected worker stays free.</p>')+'</details>'
}

export function drawSatellite(ctx,s,zoom){
  const r=s.satellite
  if(!r)return
  ctx.save()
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
    if(r.loads.length>i){ctx.fillStyle='#ffc857';ctx.fill()}
    else ctx.stroke()
  }
  ctx.restore()
}
