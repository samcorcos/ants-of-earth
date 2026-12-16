import {carrierPanel,liveRoad} from './frontier-carrier.js'
// A scout advances by one server-confirmed landmark at a time. The walk
// between markers is an illustration of that move, never a client-side order.
import {drawAnt} from './art.js'

const W=940,H=480
const scale=p=>({x:p.x*W/100,y:p.y*H/100})
const heading=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const last=detour=>detour.taught?0:detour.path.at(-1)
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches

function line(c,points,width,color,dash=[]){
  c.lineWidth=width
  c.strokeStyle=color
  c.setLineDash(dash)
  c.beginPath()
  for(const {x,y} of points)c.lineTo(x,y)
  c.stroke()
  c.setLineDash([])
}

function oval(c,x,y,a,b,angle,fill){
  c.fillStyle=fill
  c.beginPath()
  c.ellipse(x,y,a,b,angle,0,Math.PI*2)
  c.fill()
}

// Ground relief is local illustration. The server supplies the graph and
// remains the only source for viable connections and prices.
function soil(canvas,id,points){
  const c=canvas.getContext('2d')
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
  let state=id+71
  const rand=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296
  c.lineCap=c.lineJoin='round'
  const bed=c.createRadialGradient(470,203,24,470,280,560)
  bed.addColorStop(0,'#c08d54')
  bed.addColorStop(.72,'#8b603c')
  bed.addColorStop(1,'#503921')
  c.fillStyle=bed;c.fillRect(0,0,W,H)
  for(let i=0;i<6200;i++){
    const size=.25+rand()**6*7
    oval(c,rand()*W,rand()*H,size,size*.65,rand()*3,i%2?'#ffe8a527':'#341b1530')
  }
  function stone(x,y,r){
    oval(c,x+5,y+7,r*1.2,r*.85,0,'#24131066')
    const shade=c.createLinearGradient(x-r*.55,y-r*.8,x+r*.7,y+r*.55)
    shade.addColorStop(0,'#e2cca6');shade.addColorStop(.35,'#a18f7a')
    shade.addColorStop(.84,'#625645');shade.addColorStop(1,'#382c24')
    oval(c,x,y,r,r*.86,rand(),shade)
    for(let i=0;i<14;i++)oval(c,x+(rand()-.5)*r,y+(rand()-.5)*r,rand()*2,1,0,'#f3dbb852')
  }
  for(let i=0;i<52;i++)stone(rand()*W,rand()*H,2+rand()*5)
  for(let i=0;i<8;i++)stone(235+rand()*137,398+rand()*79,9+rand()*19)
  for(let i=0;i<270;i++){
    const x=365+rand()*307,y=rand()*113-35
    oval(c,x+3,y+5,13,13,0,'#24190442')
    const r=6+rand()*14
    oval(c,x,y,r,r*.86,0,['#6a782c','#546220','#839338'][i%3])
    oval(c,x-3,y-4,r*.5,r*.32,-.3,'#b8c95853')
  }
  function leaf(x,y,angle,size){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
    for(let i=0;i<9;i++)for(const side of [-1,1]){
      const y=i*15,span=1-i*.067
      c.save();c.translate(0,-y);c.scale(side*span,span);c.rotate(-.5-i*.035)
      oval(c,41,5,43,12,0,'#25180854')
      oval(c,40,0,41,11,0,side<0?'#537225':'#6c8a2c')
      oval(c,39,-3,37,5,0,'#a2b74361')
      line(c,[{x:0,y:0},{x:72,y:0}],1.7,'#c6d3468e')
      c.restore()
    }
    line(c,[{x:0,y:14},{x:0,y:-141}],3,'#b7c34d')
    c.restore()
  }
  leaf(68,-28,2.4,1.54);leaf(5,52,1.83,1.36)
  leaf(75,509,.29,1.18);leaf(971,403,-1.6,1.18)
  c.save()
  c.translate(809,10);c.rotate(.22)
  for(let j=0;j<13;j++){
    const x=j*17-115,y=rand()*41
    line(c,[{x,y:y-105},{x:x-3,y:y+87}],21,'#40200c')
    for(let i=0;i<13;i++){
      const dx=x+rand()*16-8
      line(c,[{x:dx,y:y-105},{x:dx-3,y:y+rand()*72}],rand()*3+1,i%2?'#ad6335':'#834426')
    }
  }
  c.restore()
  for(let k=0;k<4;k++){
    const branch=[]
    for(let i=0;i<50;i++)branch.push({x:394+i*10,y:495-i*1.8+9*Math.sin(i*.19)+k*14*Math.sin(i*.08)})
    for(const [width,color] of [[23,'#342115'],[19,'#674025'],[13,'#945f31'],[6,'#bd8950']])line(c,branch,width,color)
  }
  const crack=[{x:385,y:166},{x:451,y:190},{x:431,y:207},{x:507,y:235},{x:466,y:268},{x:507,y:298},{x:532,y:321}]
  for(const [w,color] of [[57,'#e5ac6566'],[41,'#482713'],[25,'#251813']])line(c,crack,w,color)
  for(let i=0;i<19;i++)stone(349+rand()*243,193+rand()*90,5+rand()**2*22)
  const home=points[0],stores=points[6]
  for(let i=0;i<360;i++){
    const radius=20+rand()**2*37
    oval(c,home.x+radius*Math.cos(i),home.y+.78*radius*Math.sin(i),rand()*4+1,rand()*3+1,rand(),i%2?'#dc9b4e':'#5b331c')
  }
  oval(c,home.x,home.y,26,21,0,'#241613')
  for(let i=0;i<32;i++){
    const x=stores.x+rand()*63-29,y=stores.y+rand()*60-28
    oval(c,x+2,y+4,12,11,0,'#58361b')
    oval(c,x,y,10,11,0,i%2?'#efaa33':'#ffce65')
    oval(c,x-2,y-4,5,2,-.6,'#fff2b7')
  }
}

function pointOn(path,t){
  let d=0
  const lengths=path.map((p,i)=>i?d+=distance(p,path[i-1]):0)
  const at=Math.max(0,Math.min(t,1))*d
  let i=1
  while(i<path.length-1&&at>lengths[i])i++
  const a=path[i-1],b=path[i]??a
  const f=(at-lengths[i-1])/(lengths[i]-lengths[i-1]||1)
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,angle:heading(a,b)}
}

// Retain the canvas across polling refreshes and interrupted network requests.
function paint(view,now){
  const {c,points,d,stage,from,to,started,duration}=view
  const dt=now-started
  c.clearRect(0,0,W,H)
  const direct=[points[0],points[6]]
  line(c,direct,8,'#4319097a')
  line(c,direct,2,'#fcb38d',[7,11])
  for(const p of d.points)for(const k of p.links)if(k>p.id){
    const path=[points[k],points[p.id]]
    line(c,path,14,'#43220e52')
    line(c,path,3,'#ffe5b696',[3,9])
  }
  const path=(view.live?liveRoad(d):d.path).map(i=>points[i])
  if(path.length>1){
    line(c,path,12,'#2c210ccd')
    line(c,path,5,d.taught?'#bcf88f':'#ffcf60')
    line(c,path,2,'#fff3b8',[2,12])
  }
  if(d.rootClosedUntil){
    line(c,[points[4],points[5]],7,'#5b2519')
    line(c,[points[4],points[5]],3,'#ffad8a',[12,8])
    const spot=pointOn([points[4],points[5]],.5)
    drawAnt(c,{...spot,id:-42,rival:true},now*.001)
  }
  if(view.siege)for(let i=0;i<4;i++)drawAnt(c,{x:352+i*84,y:214+48*(i%2),angle:2*i+1,id:-12-i,rival:true},now*.001)
  if(view.replay&&now-view.replay>=5000)view.replay=0
  const r=view.live&&d.freight?.run
  const time=view.tick+(now-view.anchor)/1000
  const pose=r&&r.from!==r.to?
    pointOn([points[r.from],points[r.to]],(time-r.start)/(r.end-r.start)):
    view.live?{...points[r?.from??0],angle:0}:view.replay?pointOn(view.roundTrip,(now-view.replay)/5000):pointOn(view.walk,dt/duration)
  const walking=view.live?r&&r.from!==r.to&&time<r.end:!!view.replay||(dt<duration&&from!==to)
  if(!walking&&!view.live)pose.angle=view.facing
  oval(c,pose.x,pose.y,26,26,0,'#ffdd702c')
  c.beginPath();c.arc(pose.x,pose.y,26,0,Math.PI*2)
  c.strokeStyle='#fff8bd';c.lineWidth=2;c.stroke()
  drawAnt(c,{...pose,id:-20,moving:walking,load:r?.load&&!r.drop?'sugar':null},now*.0025)
  if(!view.live&&view.relief&&d.taught){
    const carriers=path.slice().reverse()
    for(let i=0;i<d.guards;i++){
      const t=(now-view.relief-170*i)/2300
      if(t>=0&&t<1)drawAnt(c,{...pointOn(carriers,t),id:-30-i,moving:true,load:'sugar'},now*.004)
    }
    if(now-view.relief>=3300)view.relief=0
  }
  if((walking||view.relief)&&stage.isConnected)view.frame=requestAnimationFrame(time=>paint(view,time))
}

export function fieldKey(d,key){
  if(!d||d.taught)return
  const axis={w:[0,-1],arrowup:[0,-1],a:[-1,0],arrowleft:[-1,0],s:[0,1],arrowdown:[0,1],d:[1,0],arrowright:[1,0]}[key.toLowerCase()]
  if(!axis)return
  const p=d.points[last(d)]
  let best=.05,choice
  for(const id of p.links){
    if(p.id===6&&id!==d.path.at(-2))continue
    const q=d.points[id]
    const score=((q.x-p.x)*axis[0]+(q.y-p.y)*axis[1])/distance(p,q)
    if(score>best){best=score;choice=id}
  }
  return choice
}

function startField(content,n,esc){
  const d=n.detour,points=d.points.map(scale)
  content.innerHTML=`<article class="ff-field">
    <div class="f-split"><div><small>WORKER VIEW · SUPPLY TRAIL</small><h2>${esc(n.name)}</h2></div>
      <button data-front="fieldBack">Return to region</button></div>
    <div class="ff-layout"><div>
      <div class="ff-stage">
        <canvas width="1410" height="720" aria-hidden="true"></canvas>
        <canvas width="1410" height="720" aria-label="The direct trail is blocked. Scout a detour above or below the obstruction."></canvas>
        <span class="ff-block">Trail blocked</span>
        ${d.points.map(p=>`<button data-front="scout:${p.id}" style="left:${p.x}%;top:${p.y}%"><span>${esc(p.name)}</span></button>`).join('')}
      </div>
      <div class="ff-instructions">Select a lit stop or use WASD or arrow keys. Return to the previous stop to backtrack.</div>
    </div>
    <aside><div class="ff-live" aria-live="polite" hidden></div><div class="ff-quick"><div class="ff-status" aria-live="polite"></div>
      <div class="ff-buttons"><button class="f-primary" data-front="teach">Teach the detour</button><button class="f-primary" data-replay hidden>Replay scout</button>
      <button data-front="recall">Recall scout</button></div>
      <div class="ff-body"></div></div>
      <button class="ff-switch" data-front="switchTrip">Lead a supply run</button>
      <div class="ff-body ff-tend" hidden></div></aside></div>
    </article>`
  const stage=content.querySelector('.ff-stage')
  const [ground,camera]=stage.querySelectorAll('canvas')
  soil(ground,n.id,points)
  const c=camera.getContext('2d')
  c.setTransform(1.5,0,0,1.5,0,0)
  c.lineCap=c.lineJoin='round'
  return {c,stage,points,from:last(d),to:last(d),walk:[points[last(d)]],started:0,duration:1,facing:0}
}

// Show only local, damaged links in the snapshot. The pact lets a worker
// cross. Committing the worker is always a separate, paid decision.
export function neighbors(s,n){
  if(!n?.ground || n.ground.pending || n.bed || n.owner!==s.me.id)return []
  return n.links.map(id=>s.nodes.find(o=>o.id===id)).filter(o=>o?.ground &&
    o.region===n.region && !o.ground.pending && !o.bed && o.owner && o.owner!==n.owner &&
    s.players.some(p=>p.id===o.owner && !p.ai)).map(peer=>{
      const pact=s.deals.find(d=>d.from===peer.owner||d.to===peer.owner)
      const bid=pact?.tending
      if(bid && !(bid.to===n.id && bid.from===peer.id || bid.from===n.id && bid.to===peer.id))return null
      const rank=bid?.to===n.id?3:bid?.from===n.id?2:pact?.accepted?1:0
      return {peer,pact,bid,rank}
    }).filter(Boolean).sort((a,b)=>b.rank-a.rank)
}

export function bedReport(s,n,esc){
  if(!n?.bed)return ''
  const other=s.nodes.find(o=>o.id===n.bed.peer)
  const time=Math.ceil((n.bed.until-s.tick)/60)
  return '<p>Shared aphids'+(other?' · '+esc(other.name):'')+' · '+time+' min left. Honeydew feeds one guard pair per nest below 24 stock. Both must hold.</p>'
}
export function tendOptions(s,n,esc,travel){
  if(n.bed)return bedReport(s,n,esc)
  const path=n.detour.path
  const options=neighbors(s,n).filter(o=>o.pact?.accepted)
  const active=options.find(o=>o.bid?.from===n.id || o.bid?.to===n.id && o.bid.back)
  if(active){
    const {peer,bid,pact}=active
    return '<p>'+esc(peer.name)+' · '+(bid.back?'Both workers sent. Last arrival in '+(bid.back-s.tick)+'s.':
      bid.material+' sent. Waiting for a partner. Pact ends in '+(pact.expires-s.tick)+'s.')+'</p>'
  }
  const road=n.detour.freight?.auto?.back
  const via=road?(road==='moss'?'Moss':'Root'):path.at(-1)===6?(path[2]===2?'Moss':'Root'):null
  const closed=via==='Root'&&n.detour.rootClosedUntil>s.tick
  const menu=options.map(({peer,bid,pact})=>{
    const want=bid?.material==='Moss'?'Root':'Moss'
    const eta=travel(n,peer)
    const time=pact.expires-s.tick-eta
    const label=time<=0?'Pact too short':!via?'Reach Stores':
      bid&&via!==want?(road?'Stop repeats for ':'Retrace via ')+want:closed?'Root blocked':'Send '+via+' worker'
    const blocked=time<=0||!via||bid&&via!==want||closed||n.guard<2||s.me.stock<5
    // Partners can see approaching groups. A watch already in place
    // is private to its target, so do not infer a partner's access.
    const sap=via==='Root'?n:!bid&&via==='Moss'?peer:null
    let warning=''
    if(time>0&&(!bid||via===want)&&sap){
      const scout=s.routes.filter(r=>r.type==='watch'&&!r.cut&&r.to===sap.id).sort((a,b)=>a.arrival-b.arrival)[0]
      if(closed)warning=n.detour.rootClosedUntil-s.tick>=time?
        'Root reopens too late. Clear the scout in the region.':'Clear the scout in the region or wait for access.'
      else if(scout)warning='Scout due at '+esc(sap.name)+' in '+(scout.arrival-s.tick)+'s. '+
        (sap===n?'A hostile watch would block sap.':'Consider sending Root from here instead.')
    }
    return (warning?'<p>'+warning+'</p>':'')+'<p>'+esc(peer.name)+(bid?' sent '+bid.material+'. Bring '+want+'.':'')+
      ' · '+eta+'s walk · send in under '+Math.max(0,time)+'s</p>'+
      '<button class="f-primary" data-front="tend:'+peer.id+':'+peer.owner+'" '+(blocked?'disabled':'')+'>'+label+' · 1 guard + 5 stock</button>'
  }).join('')
  if(!menu)return ''
  return '<p><b>Tend aphids together</b> · Bring shelter via Moss or find sap via Root. Your partner must send the other. Both must arrive before the pact ends or the trip is lost.</p>'+
    (road?'<p>Another worker can follow your carriers home via '+via+'.</p>':'')+
    (closed?'<p>Root sap blocked for '+(n.detour.rootClosedUntil-s.tick)+'s.</p>':'')+
    '<p>Below 24 stock, honeydew feeds one guard pair per nest for 12 hours or until either site falls.</p>'+menu
}

export function fieldView(content,s,n,view,esc,travel){
  if(!n?.detour||n.owner!==s.me.id){
    content.innerHTML='<article class="f-intro"><small>SUPPLY TRAIL</small><h2>Trail cut</h2><p>This nest is no longer yours. Your sanctuary is safe.</p><button data-front="fieldBack">Return to region</button></article>'
    return null
  }
  if(!view?.stage.isConnected)view=startField(content,n,esc)
  const d=n.detour
  const previous=view.d
  const forced=d.freight?.run||d.freight?.auto
  if(forced||view.live===undefined)view.live=!!d.freight
  content.querySelector('.ff-live').hidden=!view.live
  content.querySelector('.ff-quick').hidden=!!view.live
  const toggle=content.querySelector('.ff-switch')
  toggle.hidden=!!forced
  toggle.textContent=view.live?'Back to quick trail':'Lead a supply run · up to 8 guards'
  const tend=content.querySelector('.ff-tend')
  const returnRoad=d.freight?.last?.back
  if(view.live&&!d.freight?.auto){
    const route=returnRoad==='moss'?'Moss':'Root'
    const pair=returnRoad&&!d.freight.run&&neighbors(s,n).find(({pact,bid})=>
      pact?.accepted&&(!bid||bid.to===n.id&&!bid.back&&bid.material!==route))
    tend.innerHTML=pair?'<p>Teach the '+route+' return to send another worker to tend aphids with '+esc(pair.peer.name)+'.</p>':''
  }else tend.innerHTML=tendOptions(s,n,esc,travel)
  tend.hidden=!tend.innerHTML
  if(view.live){
    if(view.tick!==s.tick){view.tick=s.tick;view.anchor=performance.now()}
    view.replay=view.relief=0
    view.d=d
    view.siege=n.siegeUntil>s.tick
    carrierPanel(content,s,n,view,esc)
    cancelAnimationFrame(view.frame)
    paint(view,performance.now())
    return view
  }
  const siege=Math.max(0,(n.siegeUntil||0)-s.tick)
  const cooldown=Math.max(0,(d.readyAt||0)-s.tick)
  const needs=n.guard<5&&siege>0
  const dest=last(d),current=d.points[dest]
  const incoming=s.routes.filter(r=>!r.outpost&&r.to===n.id&&['raid','claim'].includes(r.type)).sort((a,b)=>a.arrival-b.arrival)[0]
  const stage=view.stage
  for(const p of d.points){
    const btn=stage.querySelector('[data-front="scout:'+p.id+'"]')
    btn.disabled=d.taught||!current.links.includes(p.id)||(dest===6&&p.id!==d.path.at(-2))
    btn.classList.toggle('ff-visited',d.path.includes(p.id))
    btn.classList.toggle('ff-here',p.id===dest)
    btn.setAttribute('aria-current',String(p.id===dest))
  }
  const teaching=content.querySelector('[data-front="teach"]')
  teaching.hidden=d.taught
  teaching.disabled=dest!==6
  const replay=content.querySelector('[data-replay]')
  replay.hidden=!d.taught
  replay.onclick=()=>{
    view.replay=performance.now()
    view.roundTrip=d.path.concat(d.path.slice(0,-1).reverse()).map(id=>view.points[id])
    cancelAnimationFrame(view.frame)
    paint(view,view.replay)
  }
  const closed=d.rootClosedUntil>s.tick
  const stopped=closed&&d.path[1]===4
  content.querySelector('.ff-instructions').textContent=stopped?
    'The scout can still walk this route. Carriers wait for the rival to leave.':
    d.taught?
    'The colony can now follow this trail on its own. Replay shows the scout’s path without spending stock.':
    'Select a lit stop or use WASD or arrow keys. Return to the previous stop to backtrack.'
  const recall=content.querySelector('[data-front="recall"]')
  recall.disabled=d.path.length===1
  recall.textContent=d.taught?'Forget detour':'Recall scout'
  const call=dest===6?'Stores reached. Teach the colony to follow your marks.':
    dest===0?'Guide your worker from the nest to the stores. Start by choosing Fern or Pebbles.':
    'At '+esc(current.name)+'. Follow the lit trail toward the stores or retrace your steps.'
  const later=closed&&cooldown&&d.rootClosedUntil<=d.readyAt
  const aid=later&&stopped?'The scout leaves before your next relief. Keep Root ready for five guards.':
    stopped?'Forget this trail and walk via Fern to Moss, or clear the scout in the region.':
    d.taught&&cooldown?'Ready again in '+cooldown+'s.':
    d.taught&&s.me.stock<d.cost?'Need '+(d.cost-s.me.stock)+' more stock.':
    d.taught?'Ready to send relief, even while you are away.':''
  const trail=d.path.map(i=>esc(d.points[i].name)).join(' → ')
  const summary=stopped&&d.taught?'Root blocked':d.taught?'Trail taught':dest===6?'Mark the route':'Scout a detour'
  const choices=[2,5].map(i=>{
    const p=d.points[i]
    return `<div class="${d.path.includes(i)||d.path.includes(i===2?1:4)?'ff-chosen':''}"><b>${esc(p.name)}</b><span>+${p.guards} guards · ${p.cost} stock</span></div>`
  }).join('')
  content.querySelector('.ff-status').innerHTML=`
    <div class="ff-totals"><b>${n.guard} guard${n.guard===1?'':'s'}</b><b>${s.me.stock} stock</b></div>
    ${incoming?'<p class="f-caution">Incoming '+esc(incoming.type)+' · '+Math.max(0,incoming.arrival-s.tick)+'s</p>':''}
    ${siege?'<p class="f-caution">Under siege · '+siege+'s'+(needs?' · Need '+(5-n.guard)+' more to repel a claim':'')+'</p>':''}
    <h2>${summary}</h2>
    ${closed?'<p class="f-caution">Scout on Root for up to '+(d.rootClosedUntil-s.tick)+'s. Moss stays open.</p>':''}
    <p>${d.taught?aid:call}</p>
    ${later&&d.taught&&needs&&n.guard<2&&!stopped?'<p>Moss alone leaves fewer than five guards. Root opens by the next relief. Teach it now for five guards.</p>':''}
    <div class="ff-choices">${choices}</div>
    ${d.path.length>1?'<p class="ff-path">'+trail+'</p>':''}
    ${d.uses?'<p class="ff-saved">Relief trips · '+d.uses+'</p>':''}`
  content.querySelector('.ff-quick .ff-body').innerHTML='<p>A rival scout can block Root deliveries. Moss stays under cover. During a siege, a taught trail spends stock to bring help when fewer than five guards remain. Relief needs 75s to recover.</p><p>Five guards can repel one claim. A full Guard rally takes priority over a detour.</p>'
  const now=performance.now()
  if(view.to!==dest){
    view.from=view.to
    view.to=dest
    view.walk=(dest===0&&previous?previous.path.slice().reverse():[view.from,dest]).map(i=>view.points[i])
    view.duration=reduced()?1:(view.walk.length>2?1450:540)
    view.started=now
    view.facing=heading(view.walk.at(-2),view.walk.at(-1))
  }
  if(previous&&d.uses>previous.uses&&!reduced())view.relief=now
  if(!d.taught)view.relief=view.replay=0
  view.d=d
  view.siege=!!siege
  cancelAnimationFrame(view.frame)
  paint(view,now)
  return view
}
