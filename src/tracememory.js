import {stageRoadReturn,roadLabel,roadMoment} from './road-memory.js'
import {drawPiece} from './drag.js'
import {drawRiver} from './locality.js'
import {drawSunrise} from './mechanics/sunrise.view.js'
import {retrace} from './old-trail.js'
import {preparePark} from './park.js'
import {prepareNatoma} from './natoma.js'
import {rememberShore} from './shoreline.js'
import {tripList} from './shipment.js'
import {nurseryStop,keepMeal,raisedWorker,nurseJourney} from './meal-trace.js'
import {addPoint,loss} from './return-path.js'
// Sparse, serializable return journeys. A snapshot belongs to the site, even
// after abandonment, succession or refounding. No artist's route is invented.
import {terrain} from './terrain.js'
import {yardLayer} from './yard.js'
import {drawBiome} from './biomes.js'
import {drawShaft} from './entrances.js'
import {drawFood,drawAnt} from './art.js'
import {drawSatellite} from './satellite.js'

const maxMemories=16
const clock=t=>{
  const sec=Math.floor(t+1e-8)
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
}
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
export const carriers=r=>r.partner?'Workers '+r.worker+' & '+r.partner:'Worker '+r.worker
const title=r=>r.roadReturn?'Living road · '+carriers(r)+' · '+r.name+' · '+roadLabel(r)+' · Model Gen '+r.generation+' · '+clock(r.start):
  'Model Gen '+r.generation+' · '+clock(r.start)+' · '+carriers(r)+' · '+r.name+(r.fromCache?' relay':'')+' · '+r.fate
const losses=new Map([
  [loss.silk,'Silk caught this load. Check for fresh silk before bending the trail or posting a guard.'],
  [loss.flood,'Floodwater took this load. Cross on the Sunrise ledge or wait for low water.'],
  [loss.tied,'Both sides scattered. One more escort could tip a close encounter.'],
  [loss.gate,'Red had two extra defenders near the entrance. Try a wider route.'],
  [loss.outnumbered,'Red outnumbered the carrier’s group. Travel with an escort or try a different route.'],
  [loss.fallen,'A worker died in a clash with Red. Let injured workers recover before returning.']
])

function finish(node,r,w,fate){
  const list=node.memories??=[]
  // Only the player's own return can identify the cause. Keep old saves,
  // unrelated losses and missing workers with no witness generic.
  if(node.owner==='us'&&losses.has(r.fate)&&
     fate===(r.fate===loss.fallen?'Carrier lost':'Load lost'))fate=r.fate
  r.fate=fate
  r.end=w.time
  delete r.prior
  delete r.priorDrops
  delete r.lastSeen
  r.path=r.path.map(p=>({x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10}))
  // Keep the founding trip, the first trip of each new generation and first
  // losses preferentially. Repeated deliveries only replace the latest.
  rememberShore(node,r)
  const epoch=list.filter(m=>m.generation===r.generation&&m.seed===r.seed)
  const replace=epoch.find(m=>m.fate===fate&&!m.first&&!m.roadReturn&&(!node.sim?.road||!w.finale?.roadBook||m.end!==r.end)&&!keepMeal(w,node.sim,m))
  if(replace)list.splice(list.indexOf(replace),1)
  r.first=!epoch.length
  list.push(r)
  if(list.length>maxMemories){
    const spare=list.findIndex((m,i)=>i>0&&!m.first&&!m.roadReturn&&i<list.length-1&&!keepMeal(w,node.sim,m))
    const fallback=spare>0?spare:list.findIndex((m,i)=>i>0&&i<list.length-1&&!m.roadReturn)
    list.splice(fallback>0?fallback:1,1)
  }
}

// The surface journey ends at the cut. The portions still have to travel
// underground, so reaching the gate is never counted as a delivery.
function recordPair(w,n,runs){
  const s=n.sim,h=s.drag
  let r=runs.team
  if(r&&(!h||h.start!==r.pullStart||h.step==='meet')){
    if(s.fragment)r.recoverUntil=s.fragment.until
    delete r.pullStart
    finish(n,r,w,s.scrap?'Cut at gate':'Grip lost')
    delete runs.team
    r=null
  }
  if(!h||h.step==='meet')return
  if(!r){
    const [a,b]=h.ids.map(id=>s.ants.find(a=>!a.rival&&a.id===id))
    const f=s.foods[h.source]
    if(!a||!b||!f)return
    r=runs.team={
      seed:s.seed,groundSeed:s.groundSeed,habitat:n.id,generation:s.lineage?.generation??0,
      rooms:s.rooms,shaft:s.shaft&&{...s.shaft},start:w.time,pullStart:h.start,
      worker:a.number,partner:b.number,name:f.name,cargo:'protein',source:{x:f.x,y:f.y},
      leg:h.recover?'Recovered piece':dist(f,h)>2?'Already moving':'Shared pull',path:[]
    }
    if(s.relocated){r.home={...s.home};r.relocated=true}
  }
  addPoint(r,h)
  r.lastSeen=w.tick
}

// Only this recorder adds or removes entries. Worker IDs grow throughout
// a campaign, so enumerating the sparse object every tick is expensive.
// Reloads naturally start with a full check.
const activeRuns=new WeakMap()
export function recordTrace(w,n){
  const s=n.sim
  if(!s||n.owner!=='us'&&n.owner!=='kin')return
  const runs=s.traceRuns??={}
  // recordPair owns the team entry separately. Count only solo trips.
  let continuing=0,active=0
  if(s.drag||runs.team)recordPair(w,n,runs)
  for(const a of s.ants){
    if(a.rival)continue
    let r=runs[a.id]
    if(r)continuing++
    else{
      if(!a.load||a.inside)continue
      if(a.pairedAt!=null&&s.lastDrag?.source===a.source&&dist(a,s.home)<35)continue
      const f=s.foods[a.source]
      if(!f)continue
      r=runs[a.id]={
        seed:s.seed,groundSeed:s.groundSeed,habitat:n.id,generation:s.lineage?.generation??0,
        rooms:s.rooms,shaft:s.shaft&&{...s.shaft},start:w.time,
        worker:a.number??a.id+1,prior:a.career?.delivered??0,
        name:f.name,cargo:a.load,source:{x:f.x,y:f.y},path:[]
      }
      if(s.relocated){r.home={...s.home};r.relocated=true}
      if(s.mode==='natoma'||s.mode==='park')r.mode=s.mode
      const relay=s.satellite
      if(relay?.source===a.source){
        if(relay.outer===a.id)r.priorDrops=a.career?.relayed||0
        if(relay.inner===a.id&&dist(a,relay.cache)<1){
          r.source={...relay.cache}
          r.fromCache=true
        }
      }
    }
    if(s.sunrise)r.rise=Math.min(1,Math.max(0,(s.ecology.age%150-65)/35))
    r.lastSeen=w.tick
    // Floodwater can take a load after this tick's recording pass. Keep
    // the contact point instead of the empty worker's following stride.
    if(a.load||!losses.has(r.fate))addPoint(r,a)
    if(!a.load){
      finish(n,r,w,a.career?.delivered>r.prior?'Delivered':a.career?.relayed>r.priorDrops?'Cached':'Load lost')
      if(r.fate==='Delivered'&&w.finale?.roadBook&&s.road)stageRoadReturn(n,a.tripRecord,r)
      const p=s.pledge
      if(r.fate==='Delivered'&&p?.last?.id===a.id&&p.last.time===s.time){
        n.exportTrip={...r,destination:p.to,carrierKey:p.last.key}
      }else nurseryStop(a,r)
      delete runs[a.id]
    }else active++
  }
  // A missing carrier can coincide with a new trip on the same tick.
  // Compare surviving previous journeys, not the total number now active.
  const previous=activeRuns.get(runs)
  if(previous!==active)activeRuns.set(runs,active)
  if(previous===continuing)return
  for(const id in runs)if(runs[id].lastSeen!==w.tick){
    finish(n,runs[id],w,'Carrier lost')
    delete runs[id]
  }
}

function pick(w,id){
  return w.nodes.find(n=>n.id===id)??w.nodes.find(n=>n.id===w.active)
}
export function replayList(n){
  const list=tripList(n),pass=n.sim?.shoreCrossing
  if(!pass)return list
  const r=pass.trace
  return [{...r,pass},...list.filter(t=>t.end!==r.end||t.worker!==r.worker||t.seed!==r.seed)]
}

export const mealMemory=(w,a)=>nurseJourney(w,a,replayList)
export function mealButton(w,a){
  const link=mealMemory(w,a)
  return link?'<button data-act="mealMemory:'+a.id+'">Replay Worker '+String(link.nurse).padStart(2,'0')+
    '’s '+escape(link.name.toLowerCase())+' trip before feeding her</button>':''
}

// A failed return is evidence of a past hazard. Its partial track never
// becomes a new route. Only offer the present colony's own active plan.
export function reviewLoss(n,r,active){
  const why=losses.get(r?.fate)
  if(!why)return
  const note='The cross marks the loss. '+why
  const s=n.sim
  if(n.owner!=='us'||!s||s.over||s.seed!==r.seed||r.habitat!==n.id||r.fromCache||
     (s.groundSeed??s.seed)!==(r.groundSeed??r.seed))return {note}
  const f=s.foods.find(f=>f.seen&&f.amount&&f.kind===r.cargo&&f.name===r.name&&dist(f,r.source)<1)
  if(!f)return {note}
  const plan=f.planned
  const points=plan?.points&&plan.placed>=(f.fell||0)?plan.points.map(p=>({...p})):[]
  // An alarm normally stops new recruitment. Focus overrides it. The
  // active colony can release that order without losing the drawn route.
  if(n.id===active&&s.focus===f.id&&f.alarm>s.time)
    return {note:note+' Focus still sends gatherers here despite the alarm.',id:f.id,points,balance:true}
  return {note,id:f.id,points}
}

function drawLoss(c,p,z){
  c.save()
  c.translate(p.x,p.y)
  c.scale(1/z,1/z)
  c.beginPath()
  c.arc(0,0,17,0,2*Math.PI)
  c.moveTo(-6,-6);c.lineTo(6,6)
  c.moveTo(6,-6);c.lineTo(-6,6)
  c.strokeStyle='#25140f';c.lineWidth=8;c.stroke()
  c.strokeStyle='#ff9278';c.lineWidth=4;c.stroke()
  c.restore()
}
export function traceHTML(w,id,inspected){
  const n=pick(w,id)
  const list=replayList(n)
  return '<section class="trace-book"><small>'+escape(n.name)+' · '+list.length+' saved</small>'+
    (!list.length?'<p>No return journeys recorded here yet. Bring a load home or let a carrier work while you explore.</p>':
    '<select aria-label="Saved journey">'+list.map((r,i)=>'<option value="'+i+'">'+escape((r.pass?'Rose Garden · '+r.pass.seconds+'s · ':'')+title(r))+'</option>').join('')+'</select>'+
    '<canvas width="840" height="512" aria-label="Return path from food to final recorded position"></canvas>'+
    '<input type="range" min="0" max="1000" value="0" aria-label="Distance along the trail">'+
    '<div class="trace-controls"><button data-trace="play">Pause</button><button data-trace="zoom">Follow worker</button><output></output></div>'+
    '<p class="trace-fate" aria-live="polite"></p>'+
    '<div class="trace-care" hidden></div>'+
    '<div class="trace-draft"><p></p><button hidden></button></div>'+
    '<p class="trace-note">Recorded surface path · replay speed varies with distance. The first trip stays here as newer memories replace repeated runs.</p>')+
    (pick(w,w.active)?.sim?.over?'<button data-act="close">Back to the last worker</button>':
    (list.some(r=>r.roadReturn)?'<button data-act="missions">Back to the final chapter</button>':'')+
    (Number.isInteger(inspected)?'<button data-act="inspect:'+inspected+'">Back to worker</button>':
      '<button data-act="site:'+escape(n.id)+'">Back to '+escape(n.name)+'</button>'))+'</section>'
}

export function snapshot(r,changed){
  const s={...terrain(r.groundSeed??r.seed),...r,ants:[],time:0,heat:0}
  if(r.mode==='natoma')prepareNatoma(s)
  if(r.mode==='park')preparePark(s)
  return yardLayer(s,c=>{
    drawBiome(c,s)
    if(r.rise!=null){
      drawRiver(c,s,r.rise)
      drawSunrise(c)
    }
    drawShaft(c,s)
    if(!r.fromCache)drawFood(c,{...r.source,name:r.name,amount:1,max:1,kind:r.cargo,id:0})
    if(r.fromCache||r.fate==='Cached')
      drawSatellite(c,{satellite:{cache:r.fromCache?r.source:r.path.at(-1),loads:[1]}},1)
  },changed)
}

// Render a replay without moving the live camera or ticking the simulation.
export function drawCarriers(c,r,species,x,y,angle,moving,time,z){
  if(!r.partner)return drawAnt(c,{id:-1,species,x,y,angle,load:r.cargo,moving},time)
  drawPiece(c,{drag:{step:'pull',x,y,angle}},z)
  for(const side of [-1,1]){
    drawAnt(c,{id:side,species,x:x-29*side*Math.sin(angle),y:y+29*side*Math.cos(angle),
      angle:angle-side*Math.PI/2,moving},time)
  }
}
export function mountTrace(panel,w,id,interruption=false){
  const n=pick(w,id)
  const root=panel.querySelector('.trace-book')
  const list=replayList(n)
  if(!root||!list.length)return
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d')
  const slider=root.querySelector('input'),choose=root.querySelector('select')
  const output=root.querySelector('output')
  const play=root.querySelector('[data-trace="play"]')
  const zoom=root.querySelector('[data-trace="zoom"]')
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let r,image,total,steps,scale,cx,cy,ratio,walking,close,last,request
  const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
  function draw(now){
    if(!root.isConnected)return
    const dt=last?clamp((now-last)/1000,0,.1):0
    last=now
    if(walking)ratio=Math.min(1,ratio+dt/clamp(total/80,6,14))
    if(ratio>=1)walking=false
    const distance=total*ratio
    let i=1
    while(i<steps.length-1&&steps[i]<distance)i++
    const a=r.path[i-1], b=r.path[i]??a
    const k=(distance-steps[i-1])/(steps[i]-steps[i-1]||1)
    const x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k
    const z=close?3.2:scale
    const px=clamp(close?x:cx,420/z,3200-420/z),py=clamp(close?y:cy,256/z,2200-256/z)
    ctx.setTransform(z,0,0,z,420-px*z,256-py*z)
    ctx.drawImage(image,0,0)
    ctx.lineCap='round';ctx.lineJoin='round'
    ctx.beginPath()
    for(const p of r.path)ctx.lineTo(p.x,p.y)
    ctx.lineWidth=8/z;ctx.strokeStyle='#221a1890';ctx.stroke()
    ctx.setLineDash([9/z,9/z]);ctx.lineWidth=3/z;ctx.strokeStyle='#fff6ce';ctx.stroke();ctx.setLineDash([])
    ctx.beginPath()
    for(let j=0;j<i;j++)ctx.lineTo(r.path[j].x,r.path[j].y)
    ctx.lineTo(x,y)
    ctx.strokeStyle=r.cargo==='sugar'?'#ffda72':'#ff9676';ctx.lineWidth=5/z;ctx.stroke()
    ctx.beginPath();ctx.arc(x,y,Math.max(18/z,r.partner?52:27),0,2*Math.PI)
    ctx.strokeStyle='#fff5cf';ctx.lineWidth=2.5/z;ctx.stroke()
    const marked=losses.has(r.fate),dropped=marked&&ratio===1
    if(!dropped||r.fate!==loss.fallen)
      drawCarriers(ctx,dropped?{...r,cargo:null}:r,w.species,x,y,Math.atan2(b.y-a.y,b.x-a.x),walking,distance/70,z)
    if(marked)drawLoss(ctx,r.path.at(-1),z)
    slider.value=Math.round(ratio*1000)
    play.textContent=walking?'Pause':ratio===1?'Replay':'Play'
    zoom.textContent=close?'Full route':r.partner?'Follow pair':'Follow worker'
    output.textContent=Math.round(ratio*100)+'%'
    if(walking)request=requestAnimationFrame(draw)
  }
  function redraw(){
    cancelAnimationFrame(request)
    last=0
    draw(performance.now())
  }
  function load(){
    r=list[Number(choose.value)]
    const care=root.querySelector('.trace-care')
    const ended=pick(w,w.active)?.sim?.over
    const child=!ended&&raisedWorker(w,r)
    root.querySelector('.trace-draft').hidden=!!ended
    care.hidden=!child
    care.replaceChildren()
    if(child){
      const {nest,a}=child
      const follow=document.createElement('button')
      follow.dataset.act=nest.id===w.active?'watch:'+a.id:'packer:'+nest.id+':'+a.id
      follow.textContent='Follow Worker '+String(a.number).padStart(2,'0')+' at '+nest.name
      care.append(carriers(r)+' returned, then fed this sister as a larva. ',follow)
    }
    const incident=reviewLoss(n,r,w.active)
    const draft=incident??retrace(n,r)
    root.querySelector('.trace-draft p').textContent=draft?.note||''
    const edit=root.querySelector('.trace-draft button')
    edit.hidden=!draft?.points
    edit.textContent=(n.id===w.active?'Review':'Visit '+n.name+' and review')+
      (incident?' today’s '+r.name.toLowerCase()+' trail':' Worker '+r.worker+'’s trail')
    edit.dataset.act='oldTrail:'+choose.value
    root.querySelector('.trace-draft .crossing, .trace-draft .balance')?.remove()
    if(incident?.balance){
      const release=document.createElement('button')
      release.className='balance primary'
      release.textContent=incident.points.length?'Restore balance · keep this trail':'Restore balance · let workers choose food'
      release.dataset.act='balance'
      edit.after(release)
    }else if(n.id===w.active&&draft?.water?.worker){
      const gather=document.createElement('button')
      gather.className='crossing primary'
      gather.textContent='Plan a trip with Worker '+draft.water.worker
      gather.dataset.act='oldTrail:'+choose.value+':gather'
      edit.after(gather)
    }
    const s=n.sim
    if(r.fate==='Grip lost'&&n.id===w.active&&s?.seed===r.seed&&!s.over&&!s.drag&&
       s.fragment?.until>s.time&&dist(s.fragment,r.path.at(-1))<.2&&r.recoverUntil===s.fragment.until){
      root.querySelector('.trace-draft p').textContent='The piece is still here. Both workers need to reach it in '+Math.ceil(s.fragment.until-s.time)+'s.'
      edit.hidden=false
      edit.textContent='Send two to recover it'
      edit.dataset.act='drag:rescue'
    }
    image=snapshot(r,layer=>{
      if(image===layer&&!walking&&root.isConnected)redraw()
    })
    total=0;steps=[0]
    const xx=r.path.map(p=>p.x),yy=r.path.map(p=>p.y)
    for(let i=1;i<r.path.length;i++){
      total+=dist(r.path[i-1],r.path[i])
      steps.push(total)
    }
    const left=Math.min(...xx),right=Math.max(...xx),top=Math.min(...yy),bottom=Math.max(...yy)
    cx=(left+right)/2;cy=(top+bottom)/2
    scale=Math.max(840/3200,Math.min(2.1,840/(right-left+176),512/(bottom-top+164)))
    const gate=r.shaft&&dist(r.path.at(-1),r.shaft)<70?'east shaft':'nest'
    const outcome=r.fate==='Delivered'?'Delivered via the '+gate:r.fate
    root.querySelector('.trace-fate').textContent=(r.roadReturn?roadMoment(w.finale,r)+' · ':'')+(r.sampled?'Sampled · ':'')+(r.leg?r.leg+' · ':'')+r.name+' · '+r.cargo+' · '+outcome+' · '+clock(r.end)+
      (r.pass?' · Rose Garden via '+r.pass.via+' · '+r.pass.seconds+'s':'')+
      (r.destination?' · Packed for '+pick(w,r.destination).name:'')+
      (n.sim?.seed===r.seed&&!n.sim.over?' · Current model generation '+(n.sim.lineage?.generation??0):' · Earlier settlement')
    ratio=0;close=false;walking=!reduced
    redraw()
  }
  play.onclick=()=>{if(ratio===1)ratio=0;walking=!walking;redraw()}
  zoom.onclick=()=>{close=!close;redraw()}
  slider.oninput=()=>{walking=false;ratio=Number(slider.value)/1000;redraw()}
  if(Number.isInteger(interruption?.journey)&&list[interruption.journey])choose.value=String(interruption.journey)
  else if(interruption&&n.lineBreak?.prior)choose.value=String(list.findIndex(r=>r.end===n.lineBreak.prior.end&&r.worker===n.lineBreak.prior.worker))
  choose.onchange=load
  load()
}
