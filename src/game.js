import { createGame, command, step } from './sim.js'
import { drawYard } from './yard.js'
import { drawMap } from './map.js'
import { drawFood, drawAnt } from './art.js'
import { drawAir, drawScents } from './atmosphere.js'
import { drawNest, nestClick } from './nest.js'
import { sound } from './sound.js'
import { icon } from './icons.js'
import { dist } from './terrain.js'

const $ = id => document.getElementById(id)
const canvas=$('game'), ctx=canvas.getContext('2d',{alpha:false})
const cream='#fff5dd', gold='#ffd581', coral='#ffa58d'
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
const cap=str=>str.charAt(0).toUpperCase()+str.slice(1)
const storeKey='ants-of-earth.1'
let s, paused=false, speed=1, modal='', follow=true, survey=false, scents=true, muted=false
let w,h,dpr,zoom,cam,view,hover={x:-1,y:-1},toastEnd=0,lastEvent,inside,mark,labels=[],pendingFood=null
const keys=new Set()
const player=()=>s.ants.find(a=>a.id===s.player)
const sisters=()=>s.ants.filter(a=>!a.rival)
const visible=f=>f.seen||(!player()?.inside&&player()&&dist(f,player())<530)
function size(){
  w=innerWidth; h=innerHeight; dpr=Math.min(devicePixelRatio,2)
  canvas.width=w*dpr;canvas.height=h*dpr
}
function save(){
  if(!s || s.over) return
  try{localStorage.setItem(storeKey,JSON.stringify({s,muted,scents}))}catch{}
}
function start(seed=42,restore=false){
  let loaded
  if(restore) try{loaded=JSON.parse(localStorage.getItem(storeKey))}catch{}
  s=loaded?.s||createGame(seed)
  muted=loaded?.muted??muted; scents=loaded?.scents??scents
  if(muted)sound('mute')
  lastEvent=s.events.at(-1);pendingFood=null
  inside=!!player()?.inside; sound(inside?'nest':'surface')
  speed=1;paused=false;follow=true;survey=false;modal='';mark=null
  $('shade').hidden=true;keys.clear()
  zoom=clamp(Math.min(w/940,h/570),.65,2)
  cam={x:player()?.x??s.home.x,y:player()?.y??s.home.y}
  if(loaded) {paused=true;toast('Colony restored · Space to continue')}
  else {toast('');save()}
}
function toast(t){$('toast').textContent=t; toastEnd=performance.now()+3400}
function send(type,opts={}){
  if(type!=='drive')sound('order')
  command(s,{type,...opts})
}
function act(type,opts={}){
  pendingFood=null
  send(type,opts)
  if(!['help','assign'].includes(type)){follow=true;survey=false}
}
function selectFood(id){
  const f=s.foods.find(f=>f.id===id)
  if(!f)return
  if(f.seen){act('food',{id});return}
  act('move',{x:f.x,y:f.y});pendingFood=id
  toast('Following the '+(f.kind==='sugar'?'sweet':'savory')+' scent…')
}
function tick(){
  const a=player()
  if(!a||s.over)return
  const axis=(x,y)=>Number(keys.has(x))-Number(keys.has(y))
  const dx=axis('d','a'),dy=axis('s','w')
  if(!inside&&!survey&&(dx||dy))act('drive',{dx,dy})
  if(pendingFood!=null&&s.foods.find(f=>f.id===pendingFood)?.seen)act('food',{id:pendingFood})
  step(s,1/30)
  const event=s.events.at(-1)
  if(event&&lastEvent!==event){
    lastEvent=event
    sound(event.kind);toast(event.text)
  }
  if(s.over){openPanel('end');return}
  if(inside!==player()?.inside){
    inside=!!player()?.inside
    sound(inside?'nest':'surface')
    follow=true;survey=false;mark=null
    if(inside)keys.clear()
  }
}
function camera(dt){
  const p=player()||s.home
  if(survey){
    cam.x+=(Number(keys.has('d'))-Number(keys.has('a')))*dt*500/zoom
    cam.y+=(Number(keys.has('s'))-Number(keys.has('w')))*dt*500/zoom
  }
  if(follow){
    const k=1-Math.exp(-dt*8)
    cam.x+=(p.x-cam.x)*k
    cam.y+=(p.y-cam.y)*k
  }
  zoom=Math.max(zoom,w/3200,h/2200)
  const vw=w/zoom,vh=h/zoom
  cam.x=clamp(cam.x,vw/2,3200-vw/2)
  cam.y=clamp(cam.y,vh/2,2200-vh/2)
  view={x:cam.x-vw/2,y:cam.y-vh/2,w:vw,h:vh}
}
const screen=p=>({x:(p.x-view.x)*zoom,y:(p.y-view.y)*zoom})
const world=p=>({x:view.x+p.x/zoom,y:view.y+p.y/zoom})
function circle(p,r,color,width=1,fill=false){
  ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2)
  if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
}
function badge(p,offset,text,color,cmd){
  const {x,y}=screen(p), Y=y+offset
  ctx.font='bold 13px Arial'
  const width=ctx.measureText(text).width+26
  const isOver=Math.abs(hover.x-x)<width/2&&Math.abs(hover.y-Y)<16
  ctx.fillStyle=isOver?'#253525':'#141d17eb';ctx.strokeStyle=color+(isOver?'ff':'85')
  ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x-width/2,Y-14,width,28,14);ctx.fill();ctx.stroke()
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color
  ctx.fillText(text,x,Y+1)
  labels.push({x,y:Y,width,cmd})
}
function surface(){
  const a=player(), time=s.time
  labels=[]
  ctx.save()
  ctx.scale(zoom,zoom);ctx.translate(-view.x,-view.y)
  drawYard(ctx,s)
  if(scents){
    for(const t of s.trails){
      ctx.globalAlpha=clamp(t.strength,0,1)*.75
      circle(t,3,'#afffce',1,true)
    }
    ctx.globalAlpha=1
    drawScents(ctx,s,time)
  }
  for(const f of s.foods)if(f.seen)drawFood(ctx,f,time)
  if(a?.target && !a.auto){
    ctx.beginPath();ctx.moveTo(a.x,a.y)
    for(const p of a.path||[])ctx.lineTo(p.x,p.y)
    ctx.lineTo(a.target.x,a.target.y)
    ctx.setLineDash([4,7]);ctx.lineDashOffset=-time*16
    ctx.strokeStyle='#fff1b2cd';ctx.lineWidth=2/zoom;ctx.stroke();ctx.setLineDash([])
    circle(a.target,9,gold,2/zoom)
  }
  if(mark&&time-mark.t<1)circle(mark,10+(time-mark.t)*22,gold,1.5/zoom)
  for(const ant of s.ants){
    if(ant.inside||(ant.rival&&!ant.visible))continue
    if(ant===a){
      circle(ant,28,'#29190dab',3/zoom)
      circle(ant,28,gold,1.6/zoom)
    }else circle(ant,24,ant.rival?'#ff7254':'#e5f5c2ad',1.5/zoom)
    drawAnt(ctx,ant,time)
  }
  drawAir(ctx,s,time)
  ctx.restore()
  const grad=ctx.createRadialGradient(w*.5,h*.5,Math.min(w,h)*.26,w*.5,h*.5,Math.hypot(w,h)*.55)
  grad.addColorStop(0,'#13150c00');grad.addColorStop(1,'#12190ed0')
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
  badge(s.home,Math.max(44,54*zoom),'Nest',cream,{type:'home'})
  if(s.rival.seen)badge(s.rival,-54*zoom,'Rival nest',coral,{type:'move',...s.rival})
  for(const f of s.foods){
    if(!visible(f)||!f.amount)continue
    const sweet=f.kind==='sugar'
    if(!f.seen&&!scents)continue
    if(!f.seen&&zoom<.8&&dist(f,a)>370)continue
    const text=f.seen?f.name+' · '+f.amount+(f.heavy?' · Pair':''):(sweet?'Sweet scent':'Savory scent')
    badge(f,f.seen?-Math.max(42,60*zoom):0,text,sweet?gold:coral,{type:'food',id:f.id})
  }
  drawMap($('map'),s,view)
}
function hit(p){
  if(inside)return nestClick(s,p.x,p.y,w,h)
  const label=labels.find(l=>Math.abs(p.x-l.x)<l.width/2&&Math.abs(p.y-l.y)<16)
  if(label)return label.cmd
  const q=world(p)
  const ant=s.ants.find(a=>!a.inside&&!a.rival&&dist(q,a)<Math.max(20,14/zoom))
  if(ant)return {type:'inspect',id:ant.id}
  const food=s.foods.find(f=>f.seen&&f.amount&&dist(f,q)<50)
  if(food)return {type:'food',id:food.id}
  if(dist(q,s.home)<40)return {type:'home'}
  return null
}
canvas.onpointermove=e=>{hover={x:e.clientX,y:e.clientY}}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
  if(modal)return
  hover={x:e.clientX,y:e.clientY}
  const c=hit(hover)
  if(c?.type==='inspect'&&!e.button){inspectId=c.id;openPanel('inspect');return}
  if(c?.type==='food')selectFood(c.id)
  else if(c&&c.type!=='inspect')act(c.type,c)
  else if(!inside){
    const q=world(hover)
    act('move',q);mark={...q,t:s.time}
  }
}
function magnify(factor){zoom=clamp(zoom*factor,Math.max(w/3200,h/2200),3.5)}
canvas.onwheel=e=>{if(!inside)magnify(Math.exp(-e.deltaY*.0012))}
$('map').onpointerdown=e=>{
  const box=$('map').getBoundingClientRect()
  cam.x=(e.clientX-box.left)/box.width*3200;cam.y=(e.clientY-box.top)/box.height*2200
  follow=false;survey=true
}

const html=(id,val)=>{
  if($(id)._html===val)return
  $(id)._html=val;$(id).innerHTML=val
}
const button=(action,label,glyph,cls='',key='')=>`<button class="${cls}" data-act="${action}">${glyph?icon(glyph):''}${label}${key?'<kbd>'+key+'</kbd>':''}</button>`
const statusName=a=>'Worker '+String(a.id+1).padStart(2,'0')
function objective(a){
  if(a.task==='waiting')return ['A heavy find','Call a free sister to help lift the beetle, or leave it for later.']
  if(a.load)return ['Carry it home','Follow your load to the pantry. Use Nest to return if you get sidetracked.']
  if(!s.stats.delivered)return ['Find the first meal','Click a scent to investigate, or walk with WASD. Sweet food fuels the workers.']
  if(s.contact&&!s.rival.seen)return ['Where do they live?','Shadow a rival east or pull back. A lone carrier is vulnerable.']
  if(s.sugar<=1)return ['Running on empty','Find a sweet scent or redirect free workers to fruit under Orders.']
  if(!s.stats.fed&&s.protein)return ['Tend the brood','Feed a larva in the nursery. The older pupa needs time alone.']
  if(!s.stats.fed)return ['A different appetite','Follow a savory scent for protein. Look northwest for a small meal one ant can carry.']
  if(s.brood.length+sisters().length>=s.capacity&&s.rooms<4)return ['Make room','Excavate a chamber beneath the nest to raise three more ants.']
  if(sisters().length<2)return ['The first sister','A pupa is developing. Scout new food or start digging while you wait.']
  if(!s.contact)return ['Beyond the stones','Your sisters can keep a trail working. Explore the eastern slab or call help at a beetle.']
  if(s.rooms<4)return ['A foothold','Expand the nursery and defend access to food. Try a different trail if a rival interferes.']
  return ['Under the oak','Can this colony feed itself? Give your workers autonomy and watch the trails change.']
}
function hud(){
  const a=player()
  if(!a)return
  html('time',clock(s.time))
  html('pause',icon(paused?'play':'pause'))
  html('speed',speed+'×')
  $('pauseLabel').hidden=!paused||!!modal
  $('goal').hidden=$('radar').hidden=inside
  $('mapTools').children[1].classList.toggle('active',follow)
  html('stores',[
    ['sugar',s.sugar,gold],['protein',s.protein,coral],['brood',s.brood.length,cream],['workers',sisters().length,'#b8df99']
  ].map(([name,n,color])=>button(name==='workers'?'workers':'stores',`<span style="color:${color}">${icon(name)}</span><span>${n}<small>${name.toUpperCase()}</small></span>`)).join(''))
  const [title,hint]=objective(a)
  html('goal','<small>FIELD JOURNAL '+icon('journal')+'</small><b>'+title+'</b><span>'+hint+'</span>')
  html('status',icon('ant')+'<div><small>'+(a.auto?'AUTONOMOUS':survey?'SURVEY MODE':'IN CONTROL')+'</small><b>'+statusName(a)+'</b><span class="detail">'+cap(a.task)+(a.load?' · '+a.load:'')+(a.progress>0?' · '+Math.round(a.progress*100)+'%':'')+'</span></div>')
  const pick=inside?['exit','Surface','exit','E']:['home','Nest','home','H']
  const actions=[pick,...(inside?[['feed','Feed','feed','N'],['dig','Dig','dig','D']]:[['survey',survey?'Drive':'Survey','map','V'],['scents','Scents','scent','Q']]),['orders','Orders','order','O'],['auto',a.auto?'Take over':'Auto','auto','A'],inside?['visit','Queen','eye','G']:['help','Call','help','C'],['cancel','Stop','cancel','Z']]
  html('dock',actions.map(([action,title,glyph,key],i)=>button(action,title,glyph,i===0?'primary':((action==='scents'&&scents)||(action==='auto'&&a.auto)||(action==='survey'&&survey))?'active':'',action==='auto'?'T':key)).join(''))
  if(performance.now()>toastEnd)htmlToastClear()
}
function htmlToastClear(){if($('toast').textContent)$('toast').textContent=''}
let inspectId
const row=(text,action)=>'<div class="list"><span>'+text+'</span>'+action+'</div>'
function openPanel(name){
  keys.clear()
  modal=name
  const a=s.ants.find(a=>a.id===inspectId)||player()
  let title,body
  const btn=button
  switch(name){
    case 'journal':
      title='Field journal'
      body='<p>'+objective(player()).join('. ')+'</p><h2>Along the trail</h2>'+s.events.slice(-12).reverse().map(e=>row(e.text,clock(e.time))).join('')
      break
    case 'orders':
      title='Foraging orders'
      body='<p>Free workers can balance supplies or focus on one source. A full pantry buys time to explore.</p>'+row('Balance sugar and protein',btn('focus:-1',s.focus===-1?'Selected':'Balance','auto',s.focus===-1?'active':''))+
        s.foods.filter(f=>f.seen&&f.amount).map(f=>row('<b>'+f.name+'</b> · '+f.amount+' '+f.kind+(f.heavy?' · Pair':''),btn('go:'+f.id,'Go')+btn('focus:'+f.id,s.focus===f.id?'Selected':'Focus',null,s.focus===f.id?'active':''))).join('')+
        '<div class="row">'+btn('workers','Inspect workers','workers')+btn('retreat','Retreat home','retreat')+'</div>'
      break
    case 'stores':
      title='Inside the nest'
      body=row('Sugar · worker energy and excavation',s.sugar)+row('Protein · larval food',s.protein)+row('In transit',sisters().filter(a=>a.load).length+' loads')+row('Workers and brood',sisters().length+s.brood.length+' / '+s.capacity)+
        '<h2>Nursery</h2>'+s.brood.map(b=>row(cap(b.stage),b.stage==='larva'?'Needs protein':Math.round(b.progress*100)+'%')).join('')+
        '<p>Workers emerge from pupae. A pupa no longer eats. The larva beside her needs protein before she can pupate.</p>'+btn('home','Return to nest','home')
      break
    case 'workers':
      title='The colony'
      body=sisters().map(b=>row(statusName(b)+' · '+cap(b.task)+(b.load?' · '+b.load:''),btn('inspect:'+b.id,'Inspect','inspect'))).join('')
      break
    case 'inspect':
      title=statusName(a)
      body='<p>'+a.reason+'</p>'+row('Current job',cap(a.task))+row('Location',a.inside?'Underground':'Surface')+row('Carrying',a.load||'Nothing')+
        '<p>'+(a.auto?'She chooses work as stores and trails change. A direct order takes priority.':'She waits for your next order when this job ends. Release her to choose colony work.')+'</p>'+
        '<div class="row">'+btn('take:'+a.id,'Take control','ant','primary')+btn('workers','All workers','workers')+'</div>'
      break
    case 'end':case 'restart':
      title=name==='end'?'The last worker':'Begin again?'
      body='<p>This colony lasted '+clock(s.time)+'. Your workers delivered '+s.stats.delivered+' loads and fed '+s.stats.fed+' larvae.</p><p>Starting over replaces the local save.</p><div class="row">'+btn('retry','Same yard',null,'primary')+btn('new','New season')+'</div>'
      break
    default:
      title='Ants of Earth'
      body='<p>Fair Oaks, California · Beneath the oak</p><div class="row">'+btn('close','Resume','play','primary')+btn('journal','Journal','journal')+btn('sound',muted?'Enable audio':'Mute','sound')+'</div>'+
        '<h2>Walk the trail</h2><p>Click to move. Click a scent or a food source to collect and return. Hold WASD to steer. In Survey mode WASD pans the map. Click a worker to inspect her.</p>'+
        '<p>Gold scents lead to sugar. Coral scents lead to protein. A beetle takes two workers. Call a free sister when you reach it. A red ring marks a rival.</p>'+
        '<h2>At the nest</h2><p>Loads go into storage automatically. Click a chamber to visit, feed or dig. Watch the nursery for new workers. Use Orders to prioritize a trail.</p>'+
        '<p><strong>Space</strong> pause · <strong>X</strong> speed · <strong>F</strong> follow · <strong>V</strong> survey · <strong>H</strong> nest · <strong>E</strong> exit · <strong>R</strong> retreat · <strong>Esc</strong> menu</p>'+
        '<footer>'+btn('save','Save here')+btn('restart','Restart…')+'</footer><p class="detail">Auto-saves locally when browser storage is available. Seed '+s.seed+'</p>'
  }
  $('panel').innerHTML=(name==='end'?'':btn('close','','close','close'))+'<small>FAIR OAKS · '+clock(s.time)+'</small><h1>'+title+'</h1>'+body
  $('shade').hidden=false;$('panel').scrollTop=0
}
function closePanel(){
  if(s.over)return
  modal='';$('shade').hidden=true
}
function action(key){
  const [type,arg]=key.split(':'),id=Number(arg)
  if(type==='inspect')inspectId=arg==null?s.player:id
  if(['inspect','journal','orders','workers','stores','menu','restart'].includes(type)){openPanel(type);return}
  if(type==='sound'){muted=!muted;sound(muted?'mute':'unmute');openPanel('menu');return}
  closePanel()
  switch(type){
    case 'close':return
    case 'retry':return start(s.seed)
    case 'new':return start(Math.floor(Math.random()*100000))
    case 'save':save();toast('Saved on this device');return
    case 'plus':return magnify(1.25)
    case 'minus':return magnify(.8)
    case 'scents':scents=!scents;return
    case 'survey':survey=!survey;follow=!survey;return
    case 'follow':follow=true;survey=false;return
    case 'pause':paused=!paused;keys.clear();return
    case 'speed':speed=speed===1?2:speed===2?4:1;return
    case 'go':return selectFood(id)
    case 'focus':return act('assign',{id})
    case 'take':return act('switch',{id})
    case 'auto':return player()?.auto?act('switch',{id:s.player}):act('auto')
    default:return act(type)
  }
}
window.addEventListener('pointerdown',()=>sound('unlock'),{capture:true,once:true})
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(b)action(b.dataset.act)
  else if(e.target===$('shade'))closePanel()
})
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
  const k=e.key.toLowerCase()
  sound('unlock')
  if(k==='escape'){modal?closePanel():openPanel('menu');return}
  if(modal)return
  if(k===' ')e.preventDefault()
  keys.add(k)
  const key={' ':'pause',x:'speed',t:'auto',h:'home',q:'scents',o:'orders',e:'exit',n:'feed',g:'visit',c:'help',r:'retreat',v:'survey',f:'follow',z:'cancel',j:'journal',i:'inspect','+':'plus','-':'minus'}[k]
  if(key)action(key)
  if(inside&&k==='d')action('dig')
})
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>keys.clear())
window.addEventListener('resize',size)
window.addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();paused=true;keys.clear()}})
let prev,acc=0,autosave=0
function frame(now){
  const dt=Math.min(.2,(now-(prev??now))/1000);prev=now
  if(!modal&&!paused){
    acc+=dt*speed
    while(acc>=1/30&&!s.over){tick();acc-=1/30}
  }
  if(now-autosave>10000){save();autosave=now}
  camera(dt)
  ctx.setTransform(dpr,0,0,dpr,0,0)
  if(inside)drawNest(ctx,s,w,h,s.time,hover)
  else surface()
  canvas.style.cursor=hit(hover)?'pointer':'crosshair'
  hud()
  requestAnimationFrame(frame)
}
size()
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
start(42,true)
window.debugGame=()=>s
window.worldToScreen=screen
requestAnimationFrame(frame)
