import {firstDigRun} from './haul.js'
import {canSeek} from './nursery-seek.js'
import {clearNestCards} from './clearance.js'
import {diggingChamber} from './unlocks.js'
import {canTeachTrip,tripNotice} from './first-trip.js'
import {fungalMeals} from './tips.js'
import {young, observe} from './metamorphosis.js'
import {eggWindow} from './brood.js'
import {fungusPocket,bedLabel,drawFungus} from './fungus.js'
// A cutaway in fixed simulation coordinates, with text and hit areas in CSS pixels.
import {drawAnt} from './art.js'
import {digTime, workTime, entrance, pantryPath, queenPath, nursePath, digPaths, shaftPath} from './tunnels.js'
import {shaftCost} from './entrances.js'

const PI = Math.PI, tau = 2*PI
const last = path => path[path.length-1]
const pantry = last(pantryPath), nursery = last(nursePath), queen = last(queenPath)
function view(w,h) {
  const k = Math.max(.1, Math.min((w-12)/1100,(h-200)/470))
  const y = 100+(h-200-470*k)*.5
  return {k, x:w/2-550*k, y:w<570 && h>=580 ? y-42 : y}
}
function rng(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function oval(c,x,y,rx,ry,color,a=0) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,a,0,tau)
  c.fillStyle=color
  c.fill()
}
function stroke(c,p,color,width) {
  c.lineWidth=width
  c.strokeStyle=color
  c.stroke(p)
}
function radial(c,x,y,r,start,end='#0000') {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,start)
  g.addColorStop(1,end)
  return g
}
function chamber({x,y},rx,ry,n=1) {
  const p=new Path2D()
  for(let i=0;i<96;i++){
    const a=tau*i/96
    const f=1+.057*Math.sin(a*4+n)+.03*Math.sin(7*a+n)+.012*Math.sin(15*a+n)
    p.lineTo(x+rx*f*Math.cos(a),y-6+ry*f*Math.sin(a))
  }
  p.closePath()
  return p
}
function pathFrom(points) {
  const path=new Path2D()
  for (const {x,y} of points) path.lineTo(x,y)
  return path
}
// Painted once when the viewport or excavated geometry changes.
let bg
function crossSection(w,h,s,layout) {
  const key=[w,h,s.seed,s.rooms,!!s.shaft,s.lineage?.species==='fungus'].join('/')
  if(bg?.key===key) return bg.image
  const image=document.createElement('canvas')
  image.width=w
  image.height=h
  const c=image.getContext('2d'), rand=rng(s.seed+7104)
  const {x,y,k}=layout
  c.translate(x,y)
  c.scale(k,k)
  c.lineJoin=c.lineCap='round'
  const l=-x/k-2,r=l+w/k+4,t=-y/k-2,b=t+h/k+4
  const ground=c.createLinearGradient(0,t,0,b)
  for(const [u,v] of [[0,'#273322'],[.13,'#675836'],[.22,'#8d5230'],[.57,'#633822'],[1,'#21120f']]) ground.addColorStop(u,v)
  c.fillStyle=ground
  c.fillRect(l,t,r-l,b-t)
  for(let i=0;i<48;i++) {
    const band=new Path2D(), yy=(b+100)*rand()-48
    let a=rand()*4
    for(let xx=l;xx<=r+10;xx+=10) {
      band.lineTo(xx,yy+23*Math.sin(xx/137+yy*.004)+9*Math.cos(xx/93+a)+rand()*3)
    }
    stroke(c,band,rand()<.5?'#ffac5310':'#250d0c18',rand()*25+1)
  }
  // Corky taproots with thinner forked tips.
  function root(px,py,angle,len,width) {
    for(let i=0;i<17;i++){
      const branch=new Path2D()
      branch.moveTo(px,py)
      angle+=(rand()-.48)*.49
      px+=len*Math.cos(angle)/17
      py+=len*Math.sin(angle)/17
      branch.lineTo(px,py)
      stroke(c,branch,'#2c130d91',width+1)
      stroke(c,branch,'#b5774373',width)
      if (width>1.4 && rand()<.15) root(px,py,angle+rand()*2-1,len*.45,width*.42)
      width*=.9
    }
  }
  for (let i=0;i<50;i++) root(l+rand()*(r-l),-10,PI*(.22+rand()*.56),40+rand()*470,1+rand()*11)
  for(let i=0;i<32500;i++) {
    const x=l+rand()*(r-l),y=rand()*(b+30)-30,size=.3+rand()**9*4
    const a=rand()*3
    if(size>3) oval(c,x,y+1,size*1.3,size*.77,'#16090861',a)
    oval(c,x,y,size*1.3,size*.73,rand()<.48?'#ffc17938':'#1b090a47',a)
  }
  for(let i=0;i<105;i++) {
    const x=l+rand()*(r-l),y=rand()*(b+20),d=rand()*18+3
    const p=chamber({x,y},d,d*(.45+.4*rand()),i)
    c.fillStyle=radial(c,x,y-17,d*2,'#c687577a','#1e0f0c85')
    c.fill(p)
    stroke(c,p,'#31170c66',1)
  }
  for(let i=0;i<610;i++){
    const x=l+rand()*(r-l)
    if(Math.abs(x-530)<20)continue
    const y=-4+Math.sin(x/54)*6+rand()*7
    c.save()
    c.translate(x,y)
    c.rotate(rand()-.5)
    const width=2+rand()*7, height=18+rand()*124
    c.beginPath()
    c.moveTo(-width,0)
    c.quadraticCurveTo(-width,-height*.65,10,-height)
    c.quadraticCurveTo(width,-height*.55,width,0)
    c.fillStyle=['#303914','#4e5420','#7f752e','#324423'][i%4]
    c.fill()
    c.restore()
    oval(c,x,y,8+rand()*14,rand()*9,'#412512')
  }

  const rooms=[[queen,120,60],[nursery,126,62],[pantry,100,51],
    ...digPaths.slice(0,s.rooms).map(path=>[last(path),89,47])]
  const tunnels=[queenPath,nursePath,...digPaths.slice(0,s.rooms)].map(pathFrom)
  if(s.lineage?.species==='fungus'){
    rooms.push([fungusPocket,69,43])
    tunnels.push(pathFrom([{x:680,y:148},{x:697,y:193},fungusPocket]))
  }
  if(s.shaft)tunnels.push(pathFrom(shaftPath.slice(pantryPath.length-1)))
  const shapes=rooms.map(([pos,rx,ry],i)=>chamber(pos,rx,ry,i))
  // Layer both outlines before filling the joined chambers and routes.
  for(const [color,size] of [['#210f0c51',20],['#3d1a12',12],['#b27543',6],['#ecac63',3]]) {
    for(const p of tunnels) stroke(c,p,color,size+36)
    for(const p of shapes) stroke(c,p,color,size)
  }
  for(const [color,size] of [['#25130e',36],['#452314',30],['#66381b',23],['#784625',15]]) {
    for(const p of tunnels) stroke(c,p,color,size)
  }
  for(let i=0;i<rooms.length;i++) {
    const [{x,y},rx,ry]=rooms[i],p=shapes[i]
    c.fillStyle='#20110e'
    c.fill(p)
    c.save()
    c.clip(p)
    c.translate(x,y)
    c.scale(rx/ry,1)
    c.fillStyle=radial(c,-6,13,ry*1.24,'#f1b96b','#35190e')
    c.fillRect(-ry*1.4,-ry*1.4,ry*2.8,ry*2.8)
    for(let j=0;j<410;j++) {
      const xx=rand()*ry*2-ry, yy=(.22+rand()*.72)*ry
      oval(c,xx,yy,rand()*3,.7+rand()*1.5,rand()<.5?'#32170d55':'#eab77748')
    }
    c.restore()
  }
  c.fillStyle=radial(c,530,-15,145,'#ffdf9ace')
  c.fillRect(350,-180,360,360)
  if(s.shaft){
    c.fillStyle=radial(c,last(shaftPath).x,-15,116,'#ffdf9ace')
    c.fillRect(600,-160,280,280)
  }
  c.fillStyle=radial(c,550,198,Math.max(670,(r-l)*.58),'#0d050400','#0d0504b8')
  c.fillRect(l,t,r-l,b-t)
  bg={key,image}
  return image
}

function broodItem(c,x,y,item,time,clean,guard) {
  const p=item.progress, larva=item.stage==='larva'||item.stage==='growing', pupa=item.stage==='pupa'
  c.save()
  c.translate(x,y)
  c.rotate(Math.sin(x)*.55)
  if(item.extra&&!clean){
    c.beginPath()
    c.arc(0,0,15,0,tau)
    c.strokeStyle='#a2e4a3'
    c.lineWidth=2
    c.stroke()
  }
  const scale=pupa?(item.major?1.26:1.13):larva?.91+.26*p:1
  c.scale(scale,scale)
  oval(c,0,2,13,7,'#381409a3')
  young(c,item,time,guard)
  c.restore()
  if(clean||larva)return
  c.beginPath()
  c.arc(x,y,16,0,tau)
  c.strokeStyle='#46241080'
  c.lineWidth=1.5
  c.stroke()
  c.beginPath()
  c.arc(x,y,16,-PI/2,-PI/2+tau*p)
  c.strokeStyle='#ffecaa'
  c.lineWidth=1.5
  c.stroke()
}
function granary(c,s) {
  for(const protein of [false,true]){
    const n=Math.min(16,Math.ceil(protein?s.protein:s.sugar))
    for(let i=0;i<n;i++){
      const x=pantry.x+(protein?1:-1)*(24+12*(i%5))+Math.sin(i)*5
      const y=pantry.y+21-Math.floor(i/5)*10+Math.cos(i)*3
      oval(c,x,y+3,8,6,'#412312ad')
      oval(c,x,y,7,6,radial(c,x-2,y-2,9,protein?'#ffcea2':'#fff79d',protein?'#a33426':'#e07b0a'),i)
      oval(c,x-2,y-2,2,1,'#fff8dfcc',-.6)
    }
  }
}

export function nestTargets(s,w,h,areas) {
  const {k,x,y}=view(w,h)
  const targets=[]
  function add(type,point,tx,ty,title,detail,r=95) {
    targets.push({type,x:tx*k+x,y:ty*k+y,cx:point.x*k+x,cy:point.y*k+y,r:r*k,title,detail})
  }
  const workers=s.ants.filter(a=>!a.rival)
  const egg=eggWindow(s)
  const digger=workers.find(a=>a.task==='dig')
  const sitter=workers.find(a=>a.task==='feed')
  const player=workers.find(a=>a.id===s.player)
  const compact=k<.85
  const growing=s.brood.find(b=>b.stage==='growing')
  const incoming=player?.load==='protein'&&s.larvae>0
  const needProtein=s.larvae>0&&!s.protein&&!incoming
  const digging=diggingChamber(player)
  const hint=digging?'Cancels digging':!s.sugar?'Find a sweet scent':needProtein?'Scout for protein':'Explore the yard'
  add('exit',entrance,396,12,'↑  Surface  ·  E',hint,40)
  // The selection halo only identifies the controlled worker. Her current
  // job gets one labeled bar at the workplace, even in a crowded chamber.
  const unloading=player?.task==='deposit'?player:
    !player?.load&&workers.find(a=>a.inside&&a.task==='deposit'&&a.load)
  const delivery=unloading?'Unloading '+unloading.load+' · '+left(unloading):
    player?.load?player.job==='deposit'?'To pantry · '+player.load:'Deliver '+player.load:'Pantry'
  add(player?.load?'drop':'home',pantry,546,221,delivery,
    Math.floor(s.sugar)+' sugar  ·  '+Math.floor(s.protein)+' protein',84)
  function left(a){
    return Math.max(1,Math.ceil((1-a.progress)*workTime(s,a.task)-1e-7))+'s'
  }
  function progress(a){
    if(a)targets.at(-1).progress=a.progress
  }
  progress(unloading)
  const away=s.searchNest?.step==='escort'
  if(away)add('orders',queen,224,113,'Queen on the move',s.searchNest.goal.name)
  else add('visit',queen,224,113,'Visit queen',egg.label)
  const count=(n,one,many)=>n+' '+(n===1?one:many)
  const nurseryDetail=growing?'Large larva · '+Math.ceil((1-growing.progress)*45)+'s to pupate':
    count(s.brood.filter(b=>b.stage==='egg').length,'egg','eggs')+'  ·  '+
    count(s.larvae,'larva','larvae')+'  ·  '+count(s.pupae,'pupa','pupae')
  if(away)add('orders',nursery,855,86,'Nursery empty','Escorts outside')
  else add('feed',nursery,855,86,sitter?'Feeding '+Math.floor(sitter.progress*100)+'%':
       s.larvae&&!fungalMeals(s)?'Grow a fungus crop':incoming?player.haul?.feedOnce?'Skip nursery stop':player.haul?'Feed once, then repeat':player.afterDrop?.type==='feed'?'Feed queued':'Feed after delivery':needProtein?(digging?'Needs protein':'Surface for protein'):!s.larvae?'Nursery':'Feed brood  ·  1 protein',nurseryDetail)
  if(!away)progress(sitter)
  if (s.rooms<4) {
    const pos=last(digPaths[s.rooms])
    const occupied=digger||workers.some(a=>a.inside&&Math.hypot(a.ux-pos.x,a.uy-pos.y)<45)
    add('dig',pos,pos.x,pos.y+(occupied?65:0),digger?'Digging '+Math.floor(digger.progress*100)+'%':
        compact?'Dig  ·  1 sugar':'Dig chamber  ·  1 sugar',egg.dig||egg.caution||'+3 spaces  ·  '+digTime(s)+' sec',70)
    if(player?.haul?.digOnce&&!digger)targets.at(-1).title='Skip dig · save 1 sugar'
    else if(firstDigRun(s,player)&&!digger)targets.at(-1).detail='After delivery · +3 spaces'
    progress(digger)
  }
  if(s.rooms){
    const builder=workers.find(a=>a.task==='shaft')
    add(s.shaft?'east':'shaft',last(shaftPath),665,5,
      s.shaft?'↑  East entrance':builder?'Excavating '+Math.floor(builder.progress*100)+'%':'East shaft · '+shaftCost+' sugar',
      s.shaft?'Shortcut to fruit':builder?'Opening a shortcut':'36 sec · raids cost 2 defense',38)
    progress(builder)
  }
  if(s.lineage?.species==='fungus'){
    add('lineages',fungusPocket,678,290,...bedLabel(s),62)
  }
  if(player?.inside&&!player.auto){
    const job=player.task==='tunnel'?player.job:player.task
    const meal=targets.find(t=>t.type==='feed')
    if(job==='feed'){
      if(!sitter)meal.title='To nursery · feeding'
      const dig=targets.find(t=>t.type==='dig')
      if(dig&&!digger&&s.sugar)dig.title=player.nextJob==='dig'?'Dig queued · 1 sugar':'Queue dig · 1 sugar'
    }else if(job==='dig'&&s.protein&&s.larvae&&!sitter&&fungalMeals(s)){
      meal.title=player.nextJob==='feed'?'Feed after digging':'Queue feed · 1 protein'
    }
  }
  const pupa=workers.length===1 && s.brood.find(b=>b.stage==='pupa')
  if(pupa) {
    const seconds=Math.ceil((1-pupa.progress)*240)
    const target=targets.find(t=>t.type==='feed')
    if(s.stats.fed&&!s.larvae&&canTeachTrip(s)){
      target.labelAction='stores'
      target.title=tripNotice(s)?'Change first trip':s.firstTrip?'First trip · '+s.firstTrip.name:'Pick first meal'
    }
    target.detail='First sister · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' left'
  }
  if(needProtein&&!sitter&&!digging){
    const meal=targets.find(t=>t.type==='feed')
    if(canSeek(s,player)){
      meal.title='Seek NW scent · 1 trip'
      meal.labelAction='seekMeal'
    }else if(player?.outbound||player?.haul){
      meal.title='Needs protein'
      meal.labelAction='stores'
    }else meal.labelAction='exit'
  }
  const narrow=w<600
  for(const p of targets) {
    // Clear the bottom left inspector on tablet, and the surface toast on desktop.
    if(p.type==='exit'&&w>1100) p.x=w/2-Math.max(287,210*k)
    // Keep the full queen label and click target beside the Brood card.
    if(p.type==='visit'&&w>900&&p.y<282)p.x=Math.max(p.x,262+94*labelScale(w,h))
    if(p.type==='feed'&&w>900){
      // Keep the label and its hit area clear of the regional alert stack.
      const alerts=globalThis.document?.getElementById('distress')?.hidden===false
      if(alerts||p.y<188)p.x=Math.min(p.x,w-(alerts?390:332))
    }
    if(p.type==='dig'&&w<=900&&s.rooms===3&&p.y>h-210) {
      p.x=Math.max(200,p.x)
      p.y=Math.min(h-123,p.y)
    }
    if(s.lineage?.species==='fungus'&&k<.7&&!(narrow&&h>=580)){
      const scale=labelScale(w,h)
      if(p.type==='home'||p.type==='drop')p.x=Math.min(p.x,x+fungusPocket.x*k-112*scale)
      if(p.type==='lineages'){
        p.x=Math.min(w-84,p.cx+112*scale)
        p.y=p.cy+24*k
      }
    }
    // In portrait the labels need to sit further outside the cutaway.
    if(narrow&&h>=580){
      if(p.type==='lineages'){p.x=w*.78;p.y=y+300*k}
      if(p.type==='visit'){p.x=w*.23;p.y=y-39}
      if(p.type==='feed'){p.x=w*.74;p.y=y-39}
      if(p.type==='exit'){p.x=w/2;p.y=y-94}
      if(p.type==='shaft'||p.type==='east'){p.x=w*.72;p.y=y+5}
      if(p.type==='home'||p.type==='drop'){p.x=w/2;p.y=y+470*k+67}
      if(p.type==='dig'){p.x=Math.max(68,Math.min(w-68,p.cx));p.y=y+470*k+19}
    }
  }
  clearNestCards(targets,w,h,labelScale(w,h),areas)
  return targets
}
function near(point,pointer,k) {
  if(!pointer) return false
  const dx=pointer.x-point.x, dy=pointer.y-point.y
  return (Math.abs(dx)<(point.type==='exit'?74:94)*k && Math.abs(dy)<(point.progress!=null?31:point.detail?28:18)*k)
    || Math.hypot(pointer.x-point.cx,(pointer.y-point.cy)*1.65)<point.r
}
function labelScale(w,h) {
  return Math.max(.78,Math.min(1.25,.6+.4*view(w,h).k))
}
export function nestClick(s,x,y,width,height,areas) {
  const scale=labelScale(width,height)
  const layout=view(width,height)
  const ant=s.ants.find(a=>a.inside&&!a.rival&&Math.hypot(x-(layout.x+a.ux*layout.k),y-(layout.y+a.uy*layout.k))<17*layout.k)
  if(ant)return {type:'inspect',id:ant.id}
  const target=nestTargets(s,width,height,areas).find(p=>near(p,{x,y},scale))
  if(!target)return null
  if(target.labelAction&&Math.abs(x-target.x)<94*scale&&Math.abs(y-target.y)<28*scale)
    return {type:target.labelAction}
  return {type:target.type}
}
function label(c,p,hover,k) {
  c.save()
  c.translate(p.x,p.y)
  c.scale(k,k)
  const highlight=near(p,hover,k)
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='bold 13px system-ui'
  const fw=c.measureText(p.title).width
  c.font='12px system-ui'
  const active=p.progress!=null
  const halfW=Math.max(fw,c.measureText(p.detail).width)/2+15,halfH=active?30:p.detail?24:16
  c.beginPath()
  c.roundRect(-halfW,-halfH,2*halfW,2*halfH,halfH*.6)
  c.fillStyle=highlight?'#ffdd92':'#171912e8'
  c.fill()
  c.strokeStyle=highlight?'#fff0b3':'#ebce807d'
  c.lineWidth=1
  c.stroke()
  c.fillStyle=highlight?'#26180a':'#e6d8ba'
  if (p.detail) c.fillText(p.detail,0,active?3:9)
  c.font='bold 13px system-ui'
  c.fillStyle=highlight?'#26180a':'#ffe4a5'
  c.fillText(p.title,0,active?-14:p.detail?-8:0)
  if(active){
    const x=halfW-15
    c.lineWidth=5
    c.lineCap='round'
    c.beginPath()
    c.moveTo(-x,17)
    c.lineTo(x,17)
    c.strokeStyle=highlight?'#ac783f':'#726449'
    c.stroke()
    if(p.progress>0){
      c.beginPath()
      c.moveTo(-x,17)
      c.lineTo(x*(2*p.progress-1),17)
      c.strokeStyle=highlight?'#342315':'#ffe09e'
      c.stroke()
    }
  }
  c.restore()
}
function construction(c,s,time,clean) {
  if(s.rooms&&!s.shaft){
    const builder=s.ants.find(a=>!a.rival&&a.task==='shaft')
    const path=pathFrom(shaftPath.slice(pantryPath.length-1))
    if(!clean){
      c.setLineDash([5,7])
      stroke(c,path,'#ffdfab91',2)
      c.setLineDash([])
    }
    if(builder){
      c.setLineDash([Math.max(.1,builder.progress*251),300])
      stroke(c,path,'#d99659',34)
      stroke(c,path,'#492310',29)
      c.setLineDash([])
    }
  }
  const path=digPaths[s.rooms]
  if(!path)return
  const pos=last(path)
  const digger=s.ants.find(a=>!a.rival&&a.task==='dig')
  // Workers can cancel and walk back along a pilot shaft before it opens.
  const usingShaft=s.ants.some(a=>!a.rival&&a.inside&&(
    (a.task==='tunnel'&&a.job==='dig')||
    path.slice(-4).some(p=>Math.hypot(p.x-a.ux,p.y-a.uy)<50)))
  if (digger || usingShaft) {
    const p=digger?.progress||0
    const tunnel=pathFrom(path.slice(-5))
    stroke(c,tunnel,'#d99659',36)
    stroke(c,tunnel,'#492310',31)
    const cave=chamber(pos,28+61*p,19+28*p)
    c.fillStyle=radial(c,pos.x,pos.y,63,'#cf8b45','#472314')
    c.fill(cave)
    stroke(c,cave,'#d99659',2)
    for(let i=0;i<13;i++){
      const f=(time*1.6+i*.16)%1
      oval(c,pos.x+f*31*Math.sin(i),pos.y-15*Math.sin(f*PI)+f*9,3,2,'#d0924b')
    }
  } else if(!clean) {
    c.setLineDash([6,7])
    stroke(c,pathFrom(path.slice(-5)),'#ffe4ad91',2)
    stroke(c,chamber(pos,89,47),'#ffe4ad91',2)
    c.setLineDash([])
  }
}

function motes(c,time) {
  // An intermittent drift of dust in the light coming down the shaft.
  for(let i=1;i<=31;i++){
    const t=(time*.115+i*.37)%1
    const r=.4+(i%6)*.29
    const x=530+Math.sin(i*73+t*7)*(28+38*t)+19*t
    const y=138*t-20
    c.globalAlpha=.49*Math.sin(t*PI)
    oval(c,x,y,r,r,'#fff2b4')
  }
  c.globalAlpha=1
}
function contextTip(c,s,p,w,h,inspectHint) {
  if(!p||w<650||h<510)return
  const target=nestClick(s,p.x,p.y,w,h)
  if(!target)return
  let tip
  const earliest=s.brood.filter(b=>b.stage==='pupa').reduce((m,b)=>Math.max(m,b.progress),-1)
  switch(target.type){
    case 'inspect': tip=inspectHint||'Inspect worker '+String(s.ants.find(a=>a.id===target.id)?.number??target.id+1).padStart(2,'0'); break
    case 'visit':
      tip=eggWindow(s).tip
      break
    case 'feed':
      tip=!s.larvae?'Pupae develop without eating.':!s.protein?'Larvae need protein. Look for savory scents.':'Feed a larva to start pupation.'
      if(s.lineage?.species==='fungus'&&s.larvae)tip=!fungalMeals(s)?'Bring fruit and staff the fungus garden.':fungalMeals(s)+' fungal servings · each meal also uses one protein.'
      if(earliest>=0) tip+='   ·   Next worker '+Math.floor(earliest*100)+'%'
      break
    case 'lineages': tip='Manage the fungus garden in Lineage.'; break
    case 'dig': tip=eggWindow(s).dig||'One worker digs for '+digTime(s)+' seconds.'; break
    case 'shaft': tip='Shorten east trips. Repelling a raid will require two defense.'; break
    case 'east': tip='Emerge closer to the sunny slab. Marked trails use the main entrance.'; break
    case 'drop': case 'home': tip='Workers eat sugar. Larvae eat protein.'; break
    case 'exit':
      tip=diggingChamber(s.ants.find(a=>a.id===s.player))?'Leaving now cancels the dig.':
        s.larvae&&!s.protein?'Return to the surface to find protein for the larvae.':'Go outside to forage or follow a trail.'
      break
    default:return
  }
  c.save()
  c.font='13px system-ui'
  const half=c.measureText(tip).width/2+12
  const x=Math.max(half+10,Math.min(w-half-10,p.x))
  const notice=globalThis.document?.getElementById('birth')?.hidden===false
  const y=p.y>h-(notice?265:165)?p.y-50:p.y+50
  c.fillStyle='#141a16f5'
  c.beginPath()
  c.roundRect(x-half,y-15,half*2,30,10)
  c.fill()
  c.fillStyle='#fff2db'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText(tip,x,y)
  c.restore()
}
export function drawNest(c,s,w,h,time,hover,clean=false,inspectHint) {
  const layout=view(w,h)
  c.save()
  c.drawImage(crossSection(w,h,s,layout),0,0,w,h)
  c.save()
  c.translate(layout.x,layout.y)
  c.scale(layout.k,layout.k)
  c.lineJoin=c.lineCap='round'
  motes(c,time)
  construction(c,s,time,clean)
  granary(c,s)
  drawFungus(c,s,time)
  const moving=s.searchNest?.step==='escort'
  if(!moving)drawAnt(c,{id:-1,species:s.lineage?.species,x:queen.x-43,y:queen.y-4,angle:.09*Math.sin(.8*time),queen:true},time)
  const slots=[]
  function item(x,y,b){
    slots.push({x:layout.x+x*layout.k,y:layout.y+y*layout.k,r:17*layout.k,b})
    broodItem(c,x,y,b,time,clean,s.lineage?.species==='guard')
  }
  const wing=moving?[]:s.brood.slice(0,4)
  wing.forEach((b,i)=>item(nursery.x+31+35*(i%2),nursery.y-19+36*Math.floor(i/2),b))
  for(let i=0;i<s.rooms;i++) {
    const {x,y}=last(digPaths[i])
    const residents=s.brood.slice(4+i*3,7+i*3)
    residents.forEach((b,j)=>item(x+32*(j-1),y,b))
    if(!clean&&!residents.length&&!s.ants.some(a=>a.inside&&!a.rival&&Math.hypot(a.ux-x,a.uy-y)<65)){
      c.fillStyle='#ffe1a7'
      c.textAlign='center'
      c.font='bold 14px system-ui'
      c.fillText('Chamber '+(i+1),x,y)
    }
  }
  for(const a of s.ants){
    if(!a.inside||a.rival)continue
    const x=a.ux,y=a.uy
    if (!clean&&a.id===s.player) {
      c.beginPath()
      c.ellipse(x,y,28,23,0,0,tau)
      c.lineWidth=1.7
      c.strokeStyle='#ffec98'
      c.stroke()
    }
    drawAnt(c,{...a,species:s.lineage?.species,x,y,angle:a.task==='feed'?0:a.angle,moving:a.moving||a.task==='dig'},time)
  }
  c.restore()
  if(clean){c.restore();return}
  const scale=labelScale(w,h)
  const targets=nestTargets(s,w,h)
  const feed=targets.find(t=>t.type==='feed')
  for(const target of targets)if(target!==feed)label(c,target,hover,scale)
  const overFeed=near(feed,hover,scale)&&!feed.labelAction
  const looking=observe(c,s,w,h,hover,slots,overFeed,feed)
  label(c,feed,hover,scale)
  if(!looking)contextTip(c,s,hover,w,h,inspectHint)
  c.restore()
}
