import {drawRiver} from './locality.js'
import {drawSunrise} from './mechanics/sunrise.view.js'
import {retrace} from './old-trail.js'
import {preparePark} from './park.js'
import {prepareNatoma} from './natoma.js'
import {rememberShore} from './shoreline.js'
import {tripList} from './shipment.js'
// Sparse, serializable return journeys. A snapshot belongs to the site, even
// after abandonment, succession or refounding. No artist's route is invented.
import {terrain} from './terrain.js'
import {drawYard} from './yard.js'
import {drawBiome} from './biomes.js'
import {drawShaft} from './entrances.js'
import {drawFood,drawAnt} from './art.js'
import {drawSatellite} from './satellite.js'

const maxMemories=16
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const title=r=>'Model Gen '+r.generation+' · '+clock(r.start)+' · Worker '+r.worker+' · '+r.name+(r.fromCache?' relay':'')+' · '+r.fate
function addPoint(r,p){
  const path=r.path
  const last=path.at(-1)
  if(last&&Math.abs(last.x-p.x)<.05&&Math.abs(last.y-p.y)<.05&&dist(last,p)<.05)return
  // Straight walking produces many nearly collinear samples. Keep turns.
  if(path.length>1){
    const prev=path.at(-2)
    const dx=p.x-prev.x,dy=p.y-prev.y
    if((last.x-prev.x)*(p.x-last.x)+(last.y-prev.y)*(p.y-last.y)>0&&
       Math.abs((last.x-prev.x)*dy-(last.y-prev.y)*dx)<.025*Math.hypot(dx,dy))path.pop()
  }
  if(path.length>=160){
    r.sampled=true
    path.splice(1,158,...path.slice(1,159).filter((_,i)=>i%2===1))
  }
  path.push({x:p.x,y:p.y})
}

function finish(node,r,w,fate){
  const list=node.memories??=[]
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
  const replace=epoch.find(m=>m.fate===fate&&!m.first)
  if(replace)list.splice(list.indexOf(replace),1)
  r.first=!epoch.length
  list.push(r)
  if(list.length>maxMemories){
    const spare=list.findIndex((m,i)=>i>0&&!m.first&&i<list.length-1)
    list.splice(spare>0?spare:1,1)
  }
}

export function recordTrace(w,n){
  const s=n.sim
  if(!s||n.owner!=='us'&&n.owner!=='kin')return
  const runs=s.traceRuns??={}
  for(const a of s.ants){
    if(a.rival)continue
    let r=runs[a.id]
    if(!r){
      if(!a.load||a.inside)continue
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
    // x/y stop at the entrance. Tunnel travel uses independent ux/uy.
    addPoint(r,a)
    if(!a.load){
      finish(n,r,w,a.career?.delivered>r.prior?'Delivered':a.career?.relayed>r.priorDrops?'Cached':'Load lost')
      const p=s.pledge
      if(r.fate==='Delivered'&&p?.last?.id===a.id&&p.last.time===s.time){
        n.exportTrip={...r,destination:p.to,carrierKey:p.last.key}
      }
      delete runs[a.id]
    }
  }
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
export function traceHTML(w,id){
  const n=pick(w,id)
  const list=replayList(n)
  return '<section class="trace-book"><small>'+escape(n.name)+' · '+list.length+' saved</small>'+
    (!list.length?'<p>No return journeys recorded here yet. Bring a load home or let a carrier work while you explore.</p>':
    '<select aria-label="Saved journey">'+list.map((r,i)=>'<option value="'+i+'">'+escape((r.pass?'Rose Garden · '+r.pass.seconds+'s · ':'')+title(r))+'</option>').join('')+'</select>'+
    '<canvas width="840" height="512" aria-label="Return path from food to final recorded position"></canvas>'+
    '<input type="range" min="0" max="1000" value="0" aria-label="Distance along the trail">'+
    '<div class="trace-controls"><button data-trace="play">Pause</button><button data-trace="zoom">Follow worker</button><output></output></div>'+
    '<p class="trace-fate" aria-live="polite"></p>'+
    '<div class="trace-draft"><p></p><button hidden></button></div>'+
    '<p class="trace-note">Recorded surface path · replay speed varies with distance. The first trip stays here as newer memories replace repeated runs.</p>')+
    '<button data-act="site:'+escape(n.id)+'">Back to '+escape(n.name)+'</button></section>'
}

export function snapshot(r){
  const s={...terrain(r.groundSeed??r.seed),...r,ants:[],time:0,heat:0}
  if(r.mode==='natoma')prepareNatoma(s)
  if(r.mode==='park')preparePark(s)
  const image=document.createElement('canvas')
  image.width=3200;image.height=2200
  const c=image.getContext('2d')
  drawYard(c,s)
  drawBiome(c,s)
  if(r.rise!=null){
    drawRiver(c,s,r.rise)
    drawSunrise(c)
  }
  drawShaft(c,s)
  if(!r.fromCache)drawFood(c,{...r.source,name:r.name,amount:1,max:1,kind:r.cargo,id:0})
  if(r.fromCache||r.fate==='Cached')
    drawSatellite(c,{satellite:{cache:r.fromCache?r.source:r.path.at(-1),loads:[1]}},1)
  return image
}

// Render a replay without moving the live camera or ticking the simulation.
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
    ctx.beginPath();ctx.arc(x,y,Math.max(18/z,27),0,2*Math.PI)
    ctx.strokeStyle='#fff5cf';ctx.lineWidth=2.5/z;ctx.stroke()
    drawAnt(ctx,{id:-1,species:w.species,x,y,angle:Math.atan2(b.y-a.y,b.x-a.x),load:r.cargo,moving:walking},distance/70)
    slider.value=Math.round(ratio*1000)
    play.textContent=walking?'Pause':ratio===1?'Replay':'Play'
    zoom.textContent=close?'Full route':'Follow worker'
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
    const draft=retrace(n,r)
    root.querySelector('.trace-draft p').textContent=draft?.note||''
    const edit=root.querySelector('.trace-draft button')
    edit.hidden=!draft?.points
    edit.textContent=(n.id===w.active?'Review':'Visit '+n.name+' and review')+' Worker '+r.worker+'’s trail'
    edit.dataset.act='oldTrail:'+choose.value
    image=snapshot(r)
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
    root.querySelector('.trace-fate').textContent=(r.sampled?'Sampled · ':'')+r.name+' · '+r.cargo+' · '+outcome+' · '+clock(r.end)+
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
