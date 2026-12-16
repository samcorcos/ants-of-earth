import {formerTrail,oldTurnAt} from './frontier-memory.js'
import {guardReturn} from './frontier-guard.js'
import {activeSpare,spareChoice} from './frontier-spare.js'
import {guardReserve} from '../server/gate-rules.js'
import {rotationPanel} from './frontier-rotation.js'
import {willowPanel} from './frontier-crossing.js'
import {fineTurn} from './frontier-aim.js'
import {turn as ledge} from '../server/sunrise.js'
import {atRiver,ledgeAt,drawSunrise,drawBend,riverAdvice,seedHandoff,fordReturn,riverTrip} from './frontier-sunrise.js'
import {lastLayer,nurseWatch,claimWatch} from './frontier-laurel.js'
import {teachOrder,lesson,guardCue,returnClock} from './first-route.js'
import {outwardPace} from '../server/habitat.js'
// The server sends positions, targets and arrival times. Interpolation here
// only paints a leg already in progress. Food, tides and ownership stay remote.
import {band,assignment} from './frontier-assignment.js'
import {crossing,turn} from '../server/natoma.js'
import {atLake,sticky,drawLake,tipAt,pointAdvice,lakeTrip} from './frontier-natoma.js'
import {raidCue} from './frontier-raid.js'
import {drawAnt} from './art.js'

const width=900,height=410
function oval(c,x,y,a,b,fill,angle=0) {
  c.beginPath()
  c.ellipse(x,y,a,b,angle,0,Math.PI*2)
  c.fillStyle=fill
  c.fill()
}
function trail(c,path,color,size,dash=[]) {
  c.beginPath()
  for(const p of path) c.lineTo(p.x,p.y)
  c.setLineDash(dash)
  c.strokeStyle=color
  c.lineWidth=size
  c.stroke()
  c.setLineDash([])
}
function coverPatch(c,f,p,rnd){
  if(f.cover==='roots'){
    oval(c,p.x,p.y,p.r,p.r,'#382316')
    for(let j=0;j<14;j++){
      const a=j*Math.PI/7
      const dst=r=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)})
      const root=[dst(p.r*.16),dst(p.r*.65),dst(p.r*.95)]
      root[1].x+=rnd()*12-6
      trail(c,root,'#704a32',14)
      trail(c,root,'#ae8050',5)
    }
    for(let j=7;j>=0;j--)oval(c,p.x,p.y,j*5+4,j*5+4,j%2?'#c39765':'#a06a48')
    return
  }
  if(f.cover==='scrub'){
    oval(c,p.x,p.y,p.r,p.r,f.blocked?'#bb4e29':'#ad8e65')
    for(let j=0;j<100;j++){
      const a=rnd()*6.28,r=Math.sqrt(rnd())*(p.r-4)
      oval(c,p.x+r*Math.sin(a),p.y+r*Math.cos(a),3,2,j%2?'#fed48488':'#562e1770',a)
    }
    return
  }
  return false
}

function terrain(f) {
  const canvas=document.createElement('canvas')
  canvas.width=width*2
  canvas.height=height*2
  const c=canvas.getContext('2d')
  c.scale(2,2)
  let seed=7324+(f.id??0)
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  let wash=c.createRadialGradient(385,180,10,440,205,500)
  wash.addColorStop(0,f.coast?'#9b995b':'#bc8959')
  wash.addColorStop(.72,f.coast?'#586343':'#886341')
  wash.addColorStop(1,f.coast?'#283f36':'#523f27')
  if(f.cover){
    const palette={marsh:['#a5af73','#506b43','#243e34'],roots:['#b69261','#6b5930','#233522'],scrub:['#dbaa68','#b97446','#57482a']}[f.cover]
    wash=c.createRadialGradient(385,180,10,440,205,500)
    palette.forEach((color,i)=>wash.addColorStop(i/2,color))
  }
  c.fillStyle=wash
  c.fillRect(0,0,width,height)
  for(let i=0;i<6200;i++) {
    const r=.22+4*rnd()**5
    oval(c,rnd()*width,rnd()*height,r,r*.61,i%2?'#fff2c32c':'#2b1b1836',rnd()*3)
  }
  if(f.coast){
    // A wooded shore above the runoff channels. Only the circular pools
    // affect a worker's route. Keep the shoreline outside the walkable path.
    for(let i=0;i<800;i++) {
      const x=rnd()*width,y=rnd()*height,r=2+rnd()**3*14
      oval(c,x,y,r,r*.65,i%3?'#94b76b22':'#192e2530',rnd()*3)
    }
    for(let i=0;i<24;i++){
      const x=rnd()*width,y=i%2?rnd()*45:height-rnd()*45,theta=rnd()*1.1-.55
      oval(c,x,y,40+rnd()*45,7+rnd()*6,'#4235278f',theta)
      oval(c,x,y-4,35+rnd()*30,6,'#af865e',theta)
    }
    for(let i=0;i<7;i++){
      c.fillStyle=['#cfb887','#a59a76','#698f83','#a9cfbd','#4f8d8a','#376e70','#275660'][i]
      c.beginPath()
      c.moveTo(0,0)
      for(let x=0;x<920;x+=3)c.lineTo(x,44+13*Math.sin(x/70)+4*Math.sin(x/23-i*.15)-5*i+rnd()*2)
      c.lineTo(910,0);c.fill()
    }
  }
  for(const p of f.pools) {
    for(let i=0;i<140;i++){
      const angle=rnd()*6.28,d=p.r+2+rnd()**2*28,r=2+rnd()*5
      const x=p.x+d*Math.sin(angle),y=p.y+d*Math.cos(angle)
      oval(c,x+2,y+3,r,r*.8,'#2b1d156d')
      oval(c,x,y,r,r*.82,i%2?'#8e7964':'#c3a882')
      oval(c,x-1,y-1,r*.6,r*.4,'#f4e1bb59')
    }
    if(f.cover&&coverPatch(c,f,p,rnd)!==false)continue
    const shade=c.createRadialGradient(p.x-12,p.y-8,10,p.x,p.y,p.r)
    shade.addColorStop(0,f.wet?'#639595':'#d3ae79')
    shade.addColorStop(1,f.wet?'#173e49':'#8c643e')
    oval(c,p.x,p.y,p.r,p.r,shade)
    if(!f.wet) for(let i=0;i<8;i++) {
      const theta=i*.785
      const path=[]
      for(let j=0;j<7;j++) path.push({x:p.x+j*10*Math.cos(theta)+rnd()*10,y:p.y+j*10*Math.sin(theta)+rnd()*8})
      trail(c,path,'#68432297',1.6)
    }
  }
  for(let i=0;i<114;i++){
    c.save()
    const x=rnd()*width,y=i%2?rnd()*36-16:height+12-rnd()*39
    if(f.coast&&i%2){c.restore();continue}
    c.translate(x,y)
    c.rotate(rnd()*2.3-1.15)
    const r=12+rnd()*39
    oval(c,4,5,r,r*.32,'#2c201362')
    oval(c,0,0,r,r*.32,['#79732f','#485728','#9f9544'][i%3])
    oval(c,-3,-4,r*.8,r*.16,'#cdd58238')
    trail(c,[{x:-r,y:0},{x:r,y:0}],'#d2bd7277',1.3)
    c.restore()
  }
  if(atLake(f))drawLake(c,rnd,f)
  if(atRiver(f))drawSunrise(c,f)
  for(const p of f.gates) {
    for(let i=0;i<140;i++){
      const t=rnd()*6.28, r=18+rnd()*24
      oval(c,p.x+r*Math.cos(t),p.y+r*Math.sin(t),rnd()*5+2,4,i%3?'#935929':'#ce9058')
    }
    oval(c,p.x,p.y,22,19,'#432416')
    oval(c,p.x,p.y,18,16,'#211810')
  }
  return canvas
}

function food(c,p,id) {
  oval(c,p.x+5,p.y+5,24,15,'#321d1561')
  if(p.until){
    c.strokeStyle='#fff2b1'
    c.lineWidth=3
    c.beginPath()
    c.arc(p.x,p.y,29,0,2*Math.PI)
    c.stroke()
    for(const [x,y] of [[-12,6],[11,5],[1,-9]]){
      oval(c,p.x+x,p.y+y,12,10,'#8f411d')
      oval(c,p.x+x,p.y+y-3,11,9,'#f99c32')
      oval(c,p.x+x-3,p.y+y-5,6,4,'#ffe39a')
    }
  }else if(id) {
    for(let i=0;i<4;i++) {
      const x=p.x+14*Math.cos(i*1.7),y=p.y+9*Math.sin(i*1.7)
      oval(c,x,y,12,6,'#6f3510',i)
      oval(c,x,y-2,11,5,'#eabc66',i)
      oval(c,x,y-3,7,2,'#ffdc8a',i)
    }
  } else if(p.name==='Nectar'){
    for(let j=0;j<9;j++){
      const a=j*6.28/9
      oval(c,p.x+18*Math.cos(a),p.y+18*Math.sin(a),17,9,j%2?'#e9caed':'#fef0ee',a)
    }
    oval(c,p.x,p.y,13,13,'#f2b33e')
    oval(c,p.x-3,p.y-4,5,5,'#fff5ab')
  } else if(p.name==='Seed head'){
    for(let j=-2;j<=2;j++){
      const x=p.x+10*j
      trail(c,[{x:p.x-8,y:p.y+26},{x,y:p.y-20}],'#674621',4)
      for(let k=0;k<6;k++)oval(c,x+3*(-1)**k,p.y-22+k*6,8,4,k%2?'#f8c868':'#ffeea5',k%2?.8:-.8)
    }
  } else if(p.name==='Fallen fruit'){
    oval(c,p.x,p.y,28,25,'#e77838')
    oval(c,p.x-7,p.y-6,17,14,'#ffad4f')
    oval(c,p.x+9,p.y-21,18,7,'#88a94d',-.51)
  } else if(p.name==='Salmonberry'){
    for(let j=0;j<5;j++){
      const t=j*1.26
      oval(c,p.x+22*Math.sin(t),p.y+22*Math.cos(t),21,8,'#4c612c',1.57-t)
    }
    oval(c,p.x,p.y,27,25,'#782611')
    for(let j=31;j>=0;j--){
      const r=4.7*Math.sqrt(j),t=j*2.4,x=p.x+r*Math.sin(t),y=p.y+r*Math.cos(t)
      oval(c,x,y,7,7,'#8d351a')
      oval(c,x-.8,y-1,6,6,j%3?'#f28729':'#df5721')
      oval(c,x-2,y-3,2,1.7,'#ffd592')
    }
  } else {
    oval(c,p.x,p.y,39,26,'#60343d',-.53)
    oval(c,p.x,p.y-2,36,23,'#f4c998',-.53)
    oval(c,p.x,p.y-2,32,19,'#ae4235',-.53)
    for(let i=0;i<75;i++) {
      const a=i*2.39,r=Math.sqrt(i/75)
      const x=30*Math.cos(a)*r,y=17*Math.sin(a)*r
      oval(c,p.x+x*.86+y*.5,p.y-2-x*.5+y*.86,1.6,1,i%3?'#f8bf80':'#7e2428',a)
    }
  }
}
function label(c,text,x,y,gold=false) {
  c.font='600 14px system-ui'
  c.textAlign='center'
  const w=c.measureText(text).width+18
  c.fillStyle=gold?'#ffde91':'#161e16ee'
  c.beginPath();c.roundRect(x-w/2,y-17,w,25,6);c.fill()
  c.fillStyle=gold?'#191d10':'#fff3d6'
  c.fillText(text,x,y)
}
function pose(v,i,now) {
  const a=v.f.workers[i]??v.f.gates[i]
  if(!a.leg)return {...a,angle:i?Math.PI:0}
  const {to,end}=a.leg
  let frac=Math.max(0,Math.min(1,(now-v.updated[i])/1000/Math.max(1,end-v.tick)))
  if(a.throughMud)frac=crossing(a,to,a.load)?.progress(frac)??frac
  return {x:a.x+(to.x-a.x)*frac,y:a.y+(to.y-a.y)*frac,
    moving:!a.leg.wait&&frac<1,angle:Math.atan2(to.y-a.y,to.x-a.x)}
}
function meadow(c,gate,g){
  const side=gate.x<450?1:-1
  const x=gate.x+side*42, y=gate.y+102
  oval(c,x,y,71,25,'#573f2a83',.08)
  for(let j=0;j<14;j++){
    const u=x+Math.sin(j*3.4)*50,v=y+Math.cos(j*5)*13
    oval(c,u,v,9,3,'#40291583')
    if(!g||g.sown||g.pending){
      const r=g?.sown?6:g?.pending?8:13
      trail(c,[{x:u,y:v},{x:u,y:v-1.6*r}],'#435432',2)
      oval(c,u-r/2,v-r,r,r*.44,g?.pending&&!g.sown?'#bda04a':'#adc965',.75)
      oval(c,u+r/2,v-r*1.5,r,r*.5,g?.pending&&!g.sown?'#dfb161':'#94b649',-.56)
    }
  }
  if(g)label(c,g.sown?'Seeded':g.pending?'At risk':'Trampled',x,y+44)
}

export function soilReport(n,tick){
  const g=n.ground
  if(!g)return n.disturbed>tick?'Disturbed margin. Another takeover puts the next crop at risk.':''
  const t=g.until-tick
  const left=t<120?t+'s':t<3600?Math.ceil(t/60)+' min':Math.floor(t/3600)+'h '+Math.floor(t%3600/60)+'m'
  if(g.base===1)return 'Lean margin · yield stays at 1. '+(g.sown?'Seeded. Exports resume at germination in '+left+'.':
    'Recover before sending seeds elsewhere. '+(g.pending?'Standing crop lasts '+left+'.':'Natural recovery in '+left+'. Poor ground draws fewer rivals.'))
  if(g.sown)return 'Seeded · '+left+' to germination. '+(g.pending?'Current yield protected.':'Forage returns one layer at a time.')
  if(g.pending)return 'Repeated takeovers · '+left+' until the standing crop runs out. Next yield '+Math.max(1,n.yield-1)+'. Scatter seeds to protect it.'
  return 'Trampled · '+n.yield+' of '+g.base+' yield. Regrowth in '+left+'. Poor ground attracts fewer invasions. Guards need food immediately after capture.'
}
// A ground beetle walks the open strip from the edge. The two flower and
// fruit visitors fly. The server alone decides when a visit changes food.
const feeding=(f,tick)=>f.cover==='roots'&&f.visitor?.sipUntil>tick&&f.crops[0].value>1
function insect(c,v,now){
  const visitor=v.f.visitor
  const sipping=feeding(v.f,v.tick)
  if(!visitor||!sipping&&visitor.until>v.tick)return
  const {x,y}=v.f.crops[0],beetle=v.f.cover==='scrub',fly=v.f.cover==='roots'
  const left=sipping?0:visitor.end?Math.max(0,visitor.end-v.tick-(now-v.epoch)/1000):visitor.seconds
  const t=1-left/visitor.seconds,phase=now/60
  if(visitor.end)trail(c,[{x,y:26},{x,y}],'#ffeb9577',2,[2,6])
  c.save()
  c.translate(x+(beetle?Math.sin(t*14)*4:Math.sin(t*13)*30),26+(y-26)*t)
  oval(c,2,3,13,16,'#16131260')
  const step=visitor.end?Math.sin(phase)*3:0
  for(const d of [-1,1]){
    for(let j=-1;j<=1;j++){
      const swing=j?-step*d:step*d
      trail(c,[{x:5*d,y:j*4},{x:13*d,y:j*7+swing},{x:17*d,y:j*13+swing}],'#18150f',1.8)
    }
    if(beetle)trail(c,[{x:d*3,y:13},{x:d*7,y:19},{x:d*13,y:21}],'#161914',1.4)
  }
  oval(c,0,-6,9,12,beetle?'#062230':fly?'#bc5a2c':'#eba92d')
  if(beetle){
    for(const d of [-1,1])oval(c,d*4,-6,3.5,10,'#257e73')
    oval(c,-5,-8,1.5,6,'#86cdb6')
  }else{
    for(let j=0;j<3;j++)oval(c,0,-13+j*5,7,1.5,'#35291d')
    for(const d of [-1,1])oval(c,d*11,-6,6,14,'#dff9f6cc',d*(.62+.12*Math.sin(phase*3)))
  }
  oval(c,0,6,8,7,'#20211f')
  oval(c,0,13,5,5,'#0b1716')
  for(const d of [-1,1])oval(c,d*4,12,fly?3:2,fly?4:2,fly?'#ed5639':'#a2ddc1')
  c.restore()
  label(c,visitor.name+(sipping?' · feeding':visitor.end?' · '+Math.ceil(left)+'s':''),x+104,34)
}
function creatureReport(f,tick){
  const a=f.visitor
  if(!a)return ''
  const next=f.crops[0].ready-tick
  if(a.end)return a.name+' arrives in '+(a.end-tick)+'s. Your worker wins a tie.'
  if(feeding(f,tick))return 'Fruit fly feeding · '+f.crops[0].value+' drops left. One fewer every 3s until one remains.'
  if(a.until>tick){
    const wait=a.until-tick
    if(a.took>tick)return 'Beetle fed. Next crop in '+next+'s, beetle rests for '+wait+'s.'
    return a.name+' rests for '+wait+'s.'+(a.sipUntil>tick?' Some food remains.':'')
  }
  if(next>0)return a.name+' waits for fresh food.'
  const goal={scrub:'takes the loose seeds',roots:'sips juice from the split fruit every 3s',marsh:'takes up to 2 nectar'}[f.cover]
  return a.name+' · '+a.seconds+'s after you leave it '+goal+'. You win a tie.'
}

function paint(v,now) {
  const {c,canvas,f,i}=v
  if(!canvas.isConnected)return
  c.drawImage(v.bed,0,0,width,height)
  for(const p of f.pools) {
    if(f.wet&&(!f.cover||f.cover==='marsh')) for(let j=0;j<4;j++){
      const r=10+(j*14+now/130)%53
      c.strokeStyle='#c1f4fa50'
      c.lineWidth=1.6
      c.beginPath();c.ellipse(p.x,p.y,r,r*.85,.3,0,Math.PI*2);c.stroke()
    }
    const name=f.cover==='roots'?'Stump':f.cover==='scrub'?(f.blocked?'Hot':'Cool'):f.wet?'Flooded':'Dry'
    label(c,name,p.x,p.y+37)
  }
  if(!f.cover)for(const j of [0,1])meadow(c,f.gates[j],v.plots[j])
  if(atRiver(f))drawBend(c,f,i)
  if(atLake(f)){
    if(i===0)trail(c,[f.gates[0],turn,f.crops[1]],'#ffdfa4',2,[3,6])
    oval(c,turn.x,turn.y,16,16,'#422917')
    oval(c,turn.x,turn.y,12,12,'#ffd46b')
    oval(c,turn.x,turn.y,5,5,'#654230')
  }
  const mine=f.workers[i]
  if(v.former&&v.showFormer){
    const old=v.former.points
    trail(c,old,'#341b4b',7)
    trail(c,old,'#e7bcff',3,[8,5])
    for(const p of old.slice(1,-1)){
      oval(c,p.x,p.y,10,10,'#341b4b')
      oval(c,p.x,p.y,7,7,'#e7bcff')
    }
  }
  if(v.spare) {
    const saved=[f.gates[i],...v.spare]
    trail(c,saved,'#19343177',7)
    trail(c,saved,'#a6eaff',2.5,[3,5])
  }
  if(mine?.route?.length) {
    const saved=[f.gates[i],...mine.route]
    trail(c,saved,'#33200988',9)
    trail(c,saved,mine.auto?'#b2e595':'#ffeeaf',3,[6,4])
  }
  if((v.trace||v.family.open&&!v.family.hidden)&&v.example){
    trail(c,v.example,'#232914a8',5)
    trail(c,v.example,'#fff',3,[3,6])
  }
  if(mine?.away&&mine.steps) trail(c,[f.gates[i],...mine.steps,pose(v,i,now)],'#ffe67a',3)
  if(mine?.leg&&!mine.auto&&!mine.returning&&mine.queue?.length){
    const next=[mine.leg.to,mine.queue[0]]
    trail(c,next,'#16342999',6)
    trail(c,next,'#9cf3fa',3,[6,5])
  }
  f.crops.forEach((p,j)=>{
    const fresh=p.ready<=v.tick
    c.globalAlpha=fresh?1:.3
    food(c,p,j)
    c.globalAlpha=1
    const sowing=j && !p.until && mine?.scatter && v.plots[i] && !v.plots[i].sown
    label(c,p.name+(fresh?(sowing?' · scatter':' +'+p.value):' · '+(p.ready-v.tick)+'s'),p.x,p.y+(j?40:f.visitor?52:-42),fresh)
  })
  insect(c,v,now)
  for(let j=0;j<f.gates.length;j++){
    const gate=f.gates[j],a=f.workers[j]
    if(f.cover){
      const name=f.names[j].split(' ').at(-1)
      label(c,name,gate.x,gate.y+(atRiver(f)&&j===1?-40:48),i===j)
      if(v.occupied[j]&&j!==i){
        oval(c,gate.x+23,gate.y-13,9,9,'#27170d')
        oval(c,gate.x+23,gate.y-13,6,6,v.occupied[j]==='kin'?'#ffe680':'#ff9872')
      }
    }else label(c,f.names[j].replace('Vancouver ',''),gate.x,gate.y+61,i===j)
    if(j!==i&&!a)continue
    const at=pose(v,j,now)
    if(j===i) {
      if(a?.leg)trail(c,[at,a.leg.to],'#ffeba5',2,[3,5])
      oval(c,at.x,at.y,25,25,'#fff1a13a')
      c.strokeStyle='#ffe994';c.lineWidth=2;c.stroke()
    }
    drawAnt(c,{...at,id:-130-j,rival:j!==i,load:a?.load?'sugar':null},now*.001)
  }
  v.aim?.paint()
  const moving=f.visitor?.end||f.workers.some(a=>a?.leg)
  if(f.wet||moving||feeding(f,v.tick)){
    // Idle water needs far fewer redraws than a walking ant.
    function next(t){
      if(!canvas.isConnected)return
      if(t-now<(moving?30:100))v.frame=requestAnimationFrame(next)
      else paint(v,t)
    }
    v.frame=requestAnimationFrame(next)
  }
}

export function sharedKey(view,key) {
  if(!view?.allowed)return false
  const k=key.toLowerCase()
  if(view.aim?.key(k))return true
  if(k==='t'&&view.plan?.selectedOptions[0]?.disabled)return true
  if(k==='h'||k==='t')view.send(k==='h'?{action:'home'}:teachOrder(view.plan))
  else {
    const vector={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0],arrowup:[0,-1],arrowleft:[-1,0],arrowdown:[0,1],arrowright:[1,0]}[k]
    if(!vector)return false
    const p=pose(view,view.i,performance.now())
    view.send({action:'move',x:Math.max(0,Math.min(width,Math.round(p.x+96*vector[0]))),
      y:Math.max(0,Math.min(height,Math.round(p.y+96*vector[1])))})
  }
  return true
}

export const workerField=(s,id)=>[s.field,s.shore,...(s.grounds??[])].find(f=>f?.sites?.includes(id))
export const forager=(s,id)=>{
  const f=workerField(s,id)
  return f?.workers[f.sites.indexOf(id)]??s.nodes.find(n=>n.id===id)?.post
}
// Compare the same clear path in both seasons. The light trace is only
// a forecast. It does not teach a route or reveal the neighbor's plans.
function familyPanel(content,s,n,v,worker) {
  const panel=content.querySelector('.sf-family')
  const f=n.family, brood=f?.brood, gen=f?.generation??0, bias=f?.bias??0
  const proof=Object.values(s.me.skill??{}).some(k=>k.from===n.id)
  panel.hidden=!f&&!proof
  const {i,f:field}=v
  const gate=field.gates[i],fruit=field.crops[0]
  const path=[gate]
  if(field.cover){
    if(field.steps[i])path.push(field.steps[i])
  }else if(!(field.coast&&i===1))path.push({x:field.pools[i].x,y:60})
  path.push(fruit)
  v.example=path
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)*(atLake(field)&&sticky(field)?crossing(a,b,false)?.cost??1:1)
  const legs=path.slice(1).map((p,j)=>distance(p,path[j]))
  const trip=(b,segments=legs)=>segments.reduce((time,d)=>time+Math.ceil(d/(48*outwardPace(b,field.cover))),0)
  if(field.visitor){
    const current=field.wet?-bias:bias
    const safe=trip(current)
    const direct=trip(current,[distance(gate,fruit)])
    const short=!field.blocked&&direct<safe?' · Straight across in '+direct+'s':''
    v.forecast='From the gate · Clear path '+safe+'s'+short+'.'
  }
  const duty=content.querySelector('.sf-assignment')
  duty.hidden=true
  if(panel.hidden)return
  const pair=b=>trip(-b)+'s wet · '+trip(b)+'s dry'
  const choice=assignment(n,worker,s.tick,pair)
  if(choice){
    duty.hidden=false
    duty.querySelector('p').textContent=choice.text+(choice.order?seedHandoff(field,i,worker,brood):'')
    const button=duty.querySelector('button')
    button.hidden=!choice.order
    button.textContent=choice.button??''
    button.onclick=choice.order?()=>v.send(choice.order):null
  }
  const source=b=>b>0?'Sun':b<0?'Shade':'Mixed'
  const assigned=worker?.keptFor===gen?worker.cohort?.bias??0:bias
  const title=gen?'Generation '+gen+' · '+pair(assigned):'Raise a daughter · 8 stock + 2 guards'
  panel.querySelector('summary').textContent=brood?
    source(brood.mate)+' daughter · '+(brood.born-s.tick)+'s to generation '+brood.generation+' · '+pair(brood.bias):title
  const history=(f?.history??[]).map(h=>'G'+h.generation+' '+source(h.mate)).reverse().join(' → ')
  const working=worker?.away&&worker.keptFor!==gen&&(worker.cohort?.generation??0)<gen
  panel.querySelector('.sf-line').textContent=(history?history+'. ':'')+
    (working?'The previous worker finishes her trip first. ':'')+
    (brood?'Spent 8 stock and 2 guards. Field assignments take effect on the first departure after maturity.':
      'White dots show the same path to the '+fruit.name.toLowerCase()+' in both seasons. Now '+pair(assigned)+'.')
  const reason=!proof?'Teach a trail and let a worker deliver food, or complete a trade here to raise another daughter.':
    n.readyAt>s.tick?'Let the nest mature first.':n.guard<3||s.me.stock<8?'Keep one guard home. You need 3 guards and 8 stock.':''
  panel.querySelector('.sf-stake').textContent=brood?'If this nest falls, the family is lost.':reason||
    'Choose a mate population. Spend 8 stock and 2 guards now. Losing this nest ends the line.'
  panel.querySelector('.sf-mates').hidden=!!brood
  for(const b of panel.querySelectorAll('[data-mate]')){
    const mate={shade:-100,mixed:0,sun:100}[b.dataset.mate]
    b.disabled=!!reason||!!brood
    const mean=Math.round((bias+mate)/2)
    // A sampled family can sit on either side of a whole-second cutoff.
    const range=x=>{
      const fast=trip(x+2),slow=trip(x-2)
      return fast===slow?fast:fast+'–'+slow
    }
    b.lastElementChild.textContent=field.cover?range(-mean)+'s wet · '+range(mean)+'s dry':pair(mean)
  }
}

// A visible bend gives the rival's timing away, never her next order.
export function bendClock(s,f){
  let first
  for(const [i,a] of f.workers.entries()){
    const leg=a?.leg
    if(!leg||a.owner===s.me.id||a.load||leg.wait||leg.blocked||leg.end<=s.tick||
      first&&first.end<=leg.end)continue
    const at=p=>Math.hypot(p.x-leg.to.x,p.y-leg.to.y)<1
    if(f.crops.some(at)||at(f.gates[i]))continue
    first={end:leg.end,name:f.names[i]}
  }
  return first?first.name+' reaches a bend in '+(first.end-s.tick)+'s. ':''
}

function nextPickup(turn,s,f,i,worker,send){
  const leg=worker?.leg
  turn.hidden=!f.cover||!leg||!worker.away||worker.auto||worker.returning||leg.blocked||leg.wait||
    leg.end<=s.tick||worker.steps?.length>10||f.crops.some(p=>Math.hypot(p.x-leg.to.x,p.y-leg.to.y)<1)
  if(turn.hidden)return
  const queued=worker.queue?.length
  turn.querySelector('p').textContent=queued?
    'Blue marks her next leg. Turn now or go home to cancel.':
    'Your turn in '+(leg.end-s.tick)+'s. '+bendClock(s,f)+'Choose the next stop. One guard stays out. Food can be taken.'
  for(const b of turn.querySelectorAll('button')){
    b.hidden=!!queued
    b.onclick=queued?null:()=>send({action:'after',turnEnd:leg.end,x:leg.to.x,y:leg.to.y,source:Number(b.dataset.after)})
  }
}

export function sharedField(content,s,id,v,esc,send,habit,willow,repeat) {
  const n=s.nodes.find(p=>p.id===id), f=workerField(s,id)
  if(!f||n?.owner!==s.me.id) {
    content.innerHTML='<article class="f-intro"><h2>The trail changed hands</h2><p>Your worker can no longer deliver here. Your sanctuary is safe.</p><button data-front="fieldBack">Back to region</button></article>'
    return null
  }
  const i=f.sites.indexOf(id), worker=f.workers[i]
  const title={marsh:'Flooded meadow',roots:'Forest floor',scrub:'Exposed scrub'}[f.cover]
  if(!v?.canvas?.isConnected){
    content.innerHTML=`<article class="ff-field">
      <div class="f-split"><div><small>${atRiver(f)?'AMERICAN RIVER · SUNRISE · MAPPED BEND, SIMULATED FLOOD':atLake(f)?'FOLSOM DISTRICT · LAKE NATOMA · MAPPED SHORE, SIMULATED MUD':title?esc(f.region+' · '+title+' · Simulated terrain').toUpperCase():f.coast?'VANCOUVER ISLAND · SALMONBERRY SHORE':'FAIR OAKS · SHARED FORAGING GROUND'}</small><h2>${esc(n.name)}</h2></div>
      <button data-front="fieldBack">Back to region</button></div>
      <div class="ff-layout"><div>
      <canvas width="1800" height="820" tabindex="0" aria-label="Click ground to steer or food to collect" style="width:100%;border-radius:16px;cursor:crosshair;display:block"></canvas>
      ${atRiver(f)&&i===1||atLake(f)&&i===0?'<div class="sf-aim"></div>':''}
      ${willow&&atRiver(f)&&i===1?'<div class="sf-willow" hidden></div>':''}
      <div class="sf-former ff-body" hidden><button data-former aria-pressed="false"></button> <span></span></div>
      <div class="sf-assignment ff-body" hidden><p></p><button></button></div>
      <details class="sf-family" hidden><summary></summary><p class="sf-line"></p><p class="sf-stake"></p>
      <div class="sf-mates">
        <button data-mate="shade">Shade<span></span></button>
        <button data-mate="mixed">Mixed<span></span></button>
        <button data-mate="sun">Sun<span></span></button>
      </div>
      <p>Times assume steady weather. Our model averages the parents’ traits with a little variation. A generation takes 60–74 seconds.</p></details>
      <div class="f-options" data-shifts></div>
      <p class="ff-instructions">Click to walk or tap WASD. Click food to carry it back. ${title?'While walking to a turn, choose food for the next leg. Orange dots mark other colonies.':'Take a turn on dry soil to skirt a pool.'} H returns home. T teaches the last delivery.</p>
      </div><aside><div class="ff-totals"></div><strong class="sf-tide"></strong>
      <div class="sf-band f-brief"></div>
      <p class="sf-spill f-caution" hidden></p>
      <p class="sf-report" role="status"></p>
      <div class="ff-body" data-after-load hidden>
        <div class="sf-teaching">
          <select data-rotation aria-label="Next harvest after this load" aria-describedby="sf-next">
            <option value="home">Wait at home</option>
            <option value="crop">Wait at crop</option>
            <option value="recall">Crop + recall</option>
          </select>
          <button></button>
        </div>
        <p id="sf-next"></p>
      </div>
      <div class="ff-buttons"><button data-food="0">${f.cover?esc(f.crops[0].name):f.coast?"Berry":"Fig"}</button><button data-food="${i%2+1}">Seed</button><button data-home>Home</button></div>
      <div class="ff-body" data-turn hidden>
        <p class="ff-instructions"></p>
        <div class="sf-teaching">
          <button data-after="0">Then ${esc(f.crops[0].name.toLowerCase())}</button>
          <button data-after="${i%2+1}">Then seed</button>
        </div>
      </div>
      ${atLake(f)&&!i?'<div data-tip class="ff-body"><button style="margin:8px 0;display:block"></button><span class="ff-instructions"></span></div>':''}
      ${atRiver(f)&&i===1?'<div data-river class="ff-body"><button style="margin:8px 0;display:block"></button><span class="ff-instructions"></span></div>':''}
      <p class="sf-visitor ff-instructions" hidden></p>
      <div class="ff-body sf-meadow" hidden><p></p><button data-scatter></button>
      <p>Some seeds have a fatty snack called an elaiosome. Ants can eat it and leave the seed intact to sprout. Here, planting protects a crop or restores one layer at rain. A stored seed adds 1 stock if there is room. Taught trails repeat this as needed.</p></div>
      <div class="ff-body"><button data-pack></button><p class="sf-pack"></p></div>
      <div class="ff-body sf-teaching"><select data-plan hidden aria-label="Where should the worker wait after teaching?" aria-describedby="sf-lesson">
        <option value="">Wait at home</option>
        <option value="crop">Wait at crop</option>
        <option value="recall">Crop + recall</option>
      </select><button class="f-primary" data-teach>Teach trail</button><p class="sf-record"></p></div>
      <div class="sf-wait" hidden><button data-wait aria-pressed="false"></button><p class="ff-instructions"></p></div>
      <button data-duty aria-pressed="false">Follow colony policy</button><div id="sf-lesson" class="sf-orders ff-instructions"></div>
      <div class="ff-instructions">A taught trail can run while you’re away. Each trip needs ${guardReserve+1} guards to start. Steering cancels the order.</div>
      </aside></div></article>`
    const canvas=content.querySelector('canvas')
    const c=canvas.getContext('2d')
    c.scale(2,2)
    v={canvas,c,i,send,updated:[0,0],family:content.querySelector('.sf-family')}
    for(const b of v.family.querySelectorAll('[data-mate]')) b.onclick=()=>send({type:'rear',source:b.dataset.mate})
    v.family.ontoggle=()=>{
      if(v.family.open)v.family.scrollIntoView({block:'nearest'})
      cancelAnimationFrame(v.frame)
      paint(v,performance.now())
    }
    v.rotation=rotationPanel(content.querySelector('[data-after-load]'),send,repeat)
    const compare=content.querySelector('.sf-willow')
    if(compare)v.compare=willowPanel(compare,willow)
    const aim=content.querySelector('.sf-aim')
    if(aim)v.aim=fineTurn(aim,v,i?ledge:turn,i?riverTrip:lakeTrip,()=>{
      cancelAnimationFrame(v.frame)
      paint(v,performance.now())
    })
    canvas.onclick=e=>{
      const box=canvas.getBoundingClientRect()
      const x=Math.round((e.clientX-box.left)*width/box.width),y=Math.round((e.clientY-box.top)*height/box.height)
      if(v.aim?.click(x,y))return
      const item=oldTurnAt(v,x,y)||tipAt(v.f,x,y)||ledgeAt(v.f,x,y)||v.f.crops.find(p=>Math.hypot(p.x-x,p.y-y)<36)
      send({action:'move',x:item?.x??x,y:item?.y??y})
    }
    for(const b of content.querySelectorAll('[data-food]')) b.onclick=()=>{
      const {x,y}=v.f.crops[b.dataset.food]
      send({action:'move',x,y})
    }
    const former=content.querySelector('[data-former]')
    v.showPath=show=>{
      v.showFormer=show
      former.textContent=show?'Hide old trail':'Show old trail'
      former.setAttribute('aria-pressed',String(show))
    }
    former.onclick=()=>{
      v.showPath(!v.showFormer)
      cancelAnimationFrame(v.frame)
      paint(v,performance.now())
    }
    content.querySelector('[data-scatter]').onclick=()=>send({action:'scatter',enabled:!v.f.workers[i]?.scatter})
    content.querySelector('[data-pack]').onclick=()=>{
      const a=v.f.workers[i]
      if(f.cover){
        v.trace=!v.trace
        content.querySelector('[data-pack]').textContent=v.trace?'Hide path':'Preview a clear path'
        cancelAnimationFrame(v.frame)
        paint(v,performance.now())
        return
      }
      if(!f.coast)return send(a?.figUntil?{action:'eatFig'}:{action:'reserveFig',enabled:!a?.reserveFig})
      send(a?.berryUntil?{action:'eat'}:{action:'pack',enabled:!a?.pack})
    }
    content.querySelector('[data-home]').onclick=()=>send({action:'home'})
    v.plan=content.querySelector('[data-plan]')
    v.plan.onchange=()=>v.describePlan()
    content.querySelector('[data-teach]').onclick=()=>send(teachOrder(v.plan))
    content.querySelector('[data-wait]').onclick=()=>send({action:'wait',enabled:!v.f.workers[i].wait})
    content.querySelector('[data-duty]').onclick=()=>send({action:'duty',enabled:!v.f.workers[i].duty})
  }
  if(v.f?.wet!==f.wet||atLake(f)&&sticky(v.f)!==sticky(f))v.bed=terrain(f)
  for(let j=0;j<f.gates.length;j++){
    const prev=v.f?.workers[j]?.leg, next=f.workers[j]?.leg
    if(v.tick!==s.tick || prev?.start!==next?.start || prev?.to.x!==next?.to.x || prev?.to.y!==next?.to.y)
      v.updated[j]=performance.now()
  }
  const plots=f.sites.map(id=>s.nodes.find(n=>n.id===id)?.ground)
  const occupied=f.sites.map(id=>s.nodes.find(n=>n.id===id)?.owner).map(o=>o===s.me.id?'kin':o)
  if(v.tick!==s.tick||v.f?.visitor?.end!==f.visitor?.end)v.epoch=performance.now()
  Object.assign(v,{f,tick:s.tick,allowed:true,plots,occupied})
  v.aim?.update(n,worker)
  v.compare?.(s,n,f,worker)
  v.rotation(s,n,f,worker)
  const visitor=content.querySelector('.sf-visitor')
  visitor.hidden=!f.visitor
  visitor.textContent=creatureReport(f,s.tick)
  familyPanel(content,s,n,v,worker)
  const former=formerTrail(s,n,f,worker)
  const past=content.querySelector('.sf-former')
  past.hidden=!former
  if(former){
    if(former.tick!==v.former?.tick)v.showPath(!worker?.route?.length)
    past.querySelector('span').textContent='Former '+former.name+' route in purple. Check conditions and walk it again to teach the new crew.'
  }
  v.former=former
  content.querySelector('.sf-band').textContent=band(worker)
  if(atLake(f))pointAdvice(content,v,n,worker)
  const riverReport=atRiver(f)&&riverAdvice(content,v,n,worker,s.me)
  const garden=content.querySelector('.sf-meadow'),scatter=garden.querySelector('button')
  garden.hidden=!n.ground&&!worker?.scatter
  garden.querySelector('p').textContent=lastLayer(s,n,f,worker)||soilReport(n,s.tick)||'Ground restored. Seeds feed the colony again.'
  const grant=s.me.returnSite
  if(grant?.site===id&&grant.until>s.tick)garden.querySelector('p').textContent=grant.seeded?
    'Seed delivered. Truce with '+grant.partner+' for '+Math.ceil((grant.until-s.tick)/60)+' more minutes.':
    grant.partner+' may reclaim this site. Scatter a seed within '+(grant.until-s.tick)+'s to secure your truce.'
  const seedCost=s.me.stock>=80-(s.me.pledge??0)?'pantry full':'forgo 1 stock'
  scatter.textContent=worker?.scatter?'Stop scattering':(f.cover==='scrub'?'Scatter cache seeds':'Scatter seeds')+' · '+seedCost
  scatter.setAttribute('aria-pressed',String(!!worker?.scatter))
  const attacks=s.routes.filter(r=>r.to===id && !r.outpost && ['claim','raid'].includes(r.type) &&
    r.owner!==s.me.id && !s.deals.some(d=>d.accepted && (d.from===r.owner||d.to===r.owner)))
  const incoming=attacks.sort((a,b)=>a.arrival-b.arrival)[0]
  const waves=attacks.filter(a=>a.arrival===incoming.arrival).length
  const choice=guardReturn(s,n,f,worker,incoming)||fordReturn(s,n,f,worker,incoming)||riverReport||
    claimWatch(s,n,f,worker,attacks)||nurseWatch(s,n,f,worker,attacks)
  content.querySelector('.ff-totals').textContent=n.guard+' guards · '+s.me.stock+' stock'
  const tide=f.coast?(f.wet?'Wet (Bloom) · Runoff drains in ':'Dry · Runoff returns in '):(f.wet?'Wet · Water recedes in ':'Dry · Pools flood in ')
  content.querySelector('.sf-tide').textContent=tide+f.changeIn+'s'
  if(f.cover){
    const count=occupied.filter(o=>o&&o!=='kin').length
    const note=atRiver(f)?'High water strips loads outside the gold ledge. Stumps always block the trail.':{roots:'Stumps block the trail in every season.',marsh:'Flooded hollows turn back workers, even on the way home.',scrub:'Bare ground gets too hot to cross in the dry season.'}[f.cover]
    content.querySelector('.sf-tide').textContent=(f.wet?'Wet':'Dry')+' for '+f.changeIn+'s · '+count+' other '+(count===1?'nest':'nests')
    content.querySelector('[data-pack]').textContent=v.trace?'Hide path':'Preview a clear path'
    const guide=v.trace?'Follow the white dots one turn at a time.':f.visitor?'':'Food goes to the first arrival. Both seed caches are shared.'
    content.querySelector('.sf-pack').textContent=note+' '+(f.visitor?v.forecast+' ':'')+guide
  } else if(f.coast){
    const held=worker?.berryUntil
    const pack=content.querySelector('[data-pack]')
    pack.textContent=held?'Eat stored fruit · +6 stock':worker?.pack?'Cancel packing':'Pack next ripe berry'
    pack.disabled=!!held && 80-s.me.stock-(s.me.pledge??0)<6
    pack.classList.toggle('f-primary',!held&&!worker?.pack)
    content.querySelector('.sf-pack').textContent=held?
      'Fresh for '+(held-s.tick)+'s. Return to the region and send an overseas fruit trade. Eating needs six free pantry slots.':
      'Bloom fruit feeds 6 stock here or brings 3 guards on a trade arriving within 240s of pickup. Dry fruit feeds 2 here.'
  } else {
    const held=worker?.figUntil
    const pack=content.querySelector('[data-pack]')
    pack.textContent=held?'Eat stored fig · +4 stock':worker?.reserveFig?'Cancel packing':'Reserve next fig'
    pack.disabled=!!held && 80-s.me.stock-(s.me.pledge??0)<4
    content.querySelector('.sf-pack').textContent=held?
      'Fresh for '+(held-s.tick)+'s. Back in the region, send it to a sponsor for guards.':
      'An ally next door can select your nest and offer relief for a packed fig. Stored figs spoil after 90s.'
  }
  content.querySelector('.sf-report').textContent=(incoming?'Attack in '+(incoming.arrival-s.tick)+'s'+(waves>1?' · '+waves+' waves':'')+'. ':'')+
    (incoming||worker?.recalled?returnClock(worker,f.gates[i],s.tick):'')+
    (choice||worker?.report||raidCue(s,n,attacks)||(f.cover?'Carry '+f.crops[0].name.toLowerCase()+' home for '+f.crops[0].value+' stock, or take a shorter seed trip.':f.coast?'Ridge has the shortcut in Dry. Skirt the pool in Bloom.':'Reach the split fig first for four stock, or try a nearby seed for one.'))
  const spill=f.crops.find(p=>p.until>s.tick)
  const race=content.querySelector('.sf-spill')
  race.hidden=!spill
  if(spill)race.textContent='Spilled ration · '+(spill.x<450?'left':'right')+' seed site · '+(spill.until-s.tick)+'s left. First arrival takes 3 stock home. Steer around obstacles. Teaching repeats this path for ordinary seeds too.'
  content.querySelector('[data-food="'+(i%2+1)+'"]').textContent=spill===f.crops[i%2+1]?'Ration +3':'Seed'
  const crop=f.crops[0],holders=f.workers.flatMap((a,j)=>a?.leg?.wait?[{name:f.names[j],start:a.leg.start}]:[])
  if(holders.length){
    const first=Math.min(...holders.map(a=>a.start))
    const lead=holders.filter(a=>a.start===first).map(a=>a.name)
    const report=content.querySelector('.sf-report')
    if(!worker?.report&&!incoming&&!choice)report.textContent=''
    report.textContent+=' '+lead.join(' and ')+(lead.length>1?' tied for first pick':' first in line')+' · '+(crop.ready-s.tick)+'s.'
    if(!worker?.away&&!lead.includes(n.name))report.textContent+=' Try a seed. A raid can draw away a rival on Guard.'
  }
  content.querySelector('[data-home]').disabled=!worker?.away&&!worker?.auto
  content.querySelector('[data-home]').textContent=worker?.auto?'Recall':'Home'
  content.querySelector('[data-teach]').disabled=!worker?.route?.length||worker?.away||worker?.auto
  content.querySelector('[data-teach]').textContent=worker?.auto?'Trail taught':'Teach trail'
  const target=worker?.route?.at(-1)
  const wait=content.querySelector('.sf-wait'),button=wait.querySelector('button')
  wait.hidden=!worker?.auto||!target||Math.hypot(target.x-crop.x,target.y-crop.y)>=1
  button.textContent=worker?.wait?'Wait at the nest':'Wait beside the crop'
  button.setAttribute('aria-pressed',String(!!worker?.wait))
  wait.querySelector('p').textContent=worker?.wait?
    'Spare trips are on hold. Switch back to call her home from the crop.':
    'Arrive early for first pick. One fewer guard stays home until she returns.'
  const duty=content.querySelector('[data-duty]')
  duty.hidden=!worker?.auto
  duty.setAttribute('aria-pressed',String(!!worker?.duty))
  const guard=s.me.policy==='guard'
  const spareHint=!incoming&&spareChoice(s,n,f,worker)
  v.activeSpare=activeSpare(s,n,worker)
  v.spare=v.activeSpare||(spareHint||worker?.duty&&!guard&&!worker.wait)&&worker.paths?.[1]
  duty.textContent=worker?.duty?'Following '+(guard?'Guard':'Harvest')+' · Stop following':'Follow colony policy'
  const count=(n,label)=>n?' · '+n+' '+label+(n===1?'':'s'):''
  const counts=count(worker?.recalls,'recall')+count(worker?.diversions,'spare trip')
  // Keep the same select across polls. An alert or policy change cannot
  // silently replace the order the player was about to confirm.
  const available=!worker?.auto&&!worker?.away&&target&&Math.hypot(target.x-crop.x,target.y-crop.y)<1
  v.plan.hidden=!available
  v.plan.options[2].disabled=!guard
  if(!available)v.plan.value=''
  v.describePlan=()=>{
    const blocked=v.plan.value==='recall'&&!guard
    content.querySelector('[data-teach]').disabled=blocked
    content.querySelector('.sf-orders').textContent=blocked?'Guard is off. Choose another plan or switch to Guard.':lesson(n,habit,v.plan.value,guard)
  }
  if(available)v.describePlan()
  else content.querySelector('.sf-orders').textContent=spareHint||(!worker?.auto?'':!worker.duty?
    (worker.wait?(guard?'No recall. Follow Guard for an early return before pickup. A feint can cost the crop.':'No recall. Switch to Guard and follow it to call her back on attack.'):
      'Following only this trail. Guard can recall her. Harvest can use a spare.'):
    (guard?n.name+' worker · '+guardCue:
      worker.wait?'Harvest keeps her at the crop even during an attack.':
      v.spare?'Harvest uses the blue spare trail when food runs out. She may miss the next fruit.':
      'Harvest needs a spare trail. Carry home another crop, teach it and follow policy again.')+counts)
  for(const b of content.querySelectorAll('[data-food]')) b.disabled=!!worker?.returning
  nextPickup(content.querySelector('[data-turn]'),s,f,i,worker,send)
  const trips=worker?.trips??0
  content.querySelector('.sf-record').textContent='Gate total · '+trips+(trips===1?' delivery':' deliveries')+' · '+(worker?.earned??0)+' stock brought home'+
    (f.cover&&worker?.auto&&worker.paths?.[1]&&!worker.returning?' · While carrying the main load home, switch to the other taught food for 1 stock.':'')
  cancelAnimationFrame(v.frame)
  paint(v,performance.now())
  return v
}
