import {fungalMeals} from './tips.js'
// Living nursery field lens. Illustration scale is per stage, never a ruler.
// Ants in this colony are drawn with exposed pupae. Some species spin cocoons.
const tau=Math.PI*2
function oval(c,x,y,a,b,ink,turn=0){
  c.beginPath(); c.ellipse(x,y,a,b,turn,0,tau)
  c.fillStyle=ink;c.fill()
}
function jewel(c,x,y,a,b,shade,light='#fff7ce',turn=0){
  const g=c.createRadialGradient(x-a*.33,y-b*.48,.1,x,y,Math.max(a,b))
  g.addColorStop(0,light);g.addColorStop(.55,'#f3d49b');g.addColorStop(1,shade)
  oval(c,x,y,a,b,g,turn)
}
function line(c,ink,w,x,y,...points){
  c.beginPath();c.moveTo(x,y)
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.lineWidth=w;c.strokeStyle=ink;c.stroke()
}
function egg(c){
  jewel(c,0,0,40,24,'#dbb780','#ffffea',-.43)
  oval(c,0,0,34,20,'#fffbdf6b',-.43)
  oval(c,-15,-9,15,3,'#ffffedac',-.64)
}
function grub(c,time,detail){
  // A soft curled abdomen tapering towards a small head. No legs or adult eyes.
  const bend=Math.sin(time*1.7)*.065
  for(let i=0;i<12;i++){
    const u=i/11,t=-.23+u*3.18+bend*u*u
    const x=54*Math.cos(t),y=13-44*Math.sin(t)
    const a=15+6*Math.sin(u*3.05)-u*2,b=17+12*Math.sin(.34+u*3.14)-u*4
    const turn=Math.PI/2-t
    jewel(c,x,y,a,b,'#af764a','#fffeda',turn)
    if(!detail)continue
    const dx=Math.cos(t),dy=-Math.sin(t)
    oval(c,x+dx*b*.57,y+dy*b*.57,5,1.4,'#fff9d8a1',turn)
    if(i>0&&i<10)oval(c,x+2*dx,y+2*dy,1.9,1.35,'#844c29b5',turn)
    for(let n=-1;n<=1;n++){
      const x0=x+dx*(b-2)-n*5*dy,y0=y+dy*(b-2)+n*5*dx
      line(c,'#fff3c67d',.8,x0,y0,x0+4*dx+2*dy,y0+4*dy-2*dx,x0+7*dx+5*dy,y0+7*dy-5*dx)
    }
  }
  const lift=3*Math.sin(time*1.7),m=1.4*Math.sin(time*4)
  jewel(c,-52,17+lift,12,11,'#934d23','#f4c574')
  for(const sign of [-1,1])line(c,'#92502a',2.7,-50+sign*5,22+lift,-46+sign*4,27+lift,-43+sign*(2+m),29+lift)
}
function sister(c,p,time,awake,detail,guard){
  // Folded appendages lie close to the pupal body. Pale adults extend them.
  const shade=p>.8?'#734524':'#a96e46'
  jewel(c,50,1,30,23,shade)
  if(detail)for(let i=0;i<4;i++){
    const x=37+i*10,d=22*Math.sqrt(1-((x-50)/30)**2)
    c.beginPath();c.moveTo(x,-d);c.quadraticCurveTo(x+8,0,x,d)
    c.lineWidth=1.4;c.strokeStyle='#93532380';c.stroke()
  }
  line(c,shade,6,5,1,22,1)
  if(guard)jewel(c,13,1,5,7,shade)
  else{
    jewel(c,10,1,4.5,5.5,shade)
    jewel(c,18,1,5.2,7,shade)
  }
  jewel(c,-11,0,19,16,shade)
  jewel(c,-46,0,23,21,shade)
  if(p>.25){
    c.save();c.globalAlpha=(p-.25)*.68
    for(const [x,a,b] of [[-46,23,21],[-11,19,16],[50,30,23]])oval(c,x,0,a,b,'#7e3b13')
    c.restore()
  }
  for(const d of [-1,1]){
    const reach=awake?Math.sin(time*3+d)*4:0
    line(c,shade,4,-60,d*9,-71,d*7,-74,d*2)
    const probe=awake?[-58,5*d,-68,31*d,-99,(21+reach)*d]:[-58,6*d,-51,25*d,-19,27*d]
    line(c,'#704023',3.7,...probe)
    line(c,'#f9d891',2.2,...probe)
    if(awake&&!guard)line(c,'#e4ad6c',4,-91,(24+reach)*d,-100,(21+reach)*d)
    oval(c,-49,15*d,5,3.9,'rgba(47,23,9,'+Math.min(1,p*2+.12)+')',d*.4)
    if(p>.5)oval(c,-51,15*d-1,1,.85,'#fff3ca')
    for(let j=-1;j<=1;j++){
      const x=-11+j*9
      const leg=awake?[x,7*d,x+j*19,(29-j*2)*d,x+j*35+reach,(46+j*5)*d,x+j*38+reach,(52+j*5)*d]:
        [x,6*d,x+12,(17-j*4)*d,x-1,(24-j*3)*d,x+22,(22-j*4)*d]
      line(c,'#844420be',5,...leg)
      line(c,'#efc17a',3.5,...leg)
      if(detail)line(c,'#ffedbd',1.25,...leg)
    }
  }
}
const stages=['Egg','Larva','Pupa','Worker']
function draw(c,stage,p,time,detail,guard){
  if(stage===0)egg(c)
  if(stage===1)grub(c,time,detail)
  if(stage>=2)sister(c,p,time,stage===3,detail,guard)
}
export function young(c,b,time,guard){
  const stage=b.stage==='egg'?0:b.stage==='pupa'?2:1
  c.save();c.scale(.16,.16)
  if(guard&&stage===2)jewel(c,0,0,79,37,'#995421','#fff0c3')
  else draw(c,stage,b.progress,time,false,guard)
  c.restore()
}

// Only a watched pupa that actually emerged can leave a short-lived
// adult portrait. Skip attribution if two sisters appeared between frames.
const observations=new WeakMap()
export function observe(c,s,w,h,mouse,slots,overFeed,feed){
  if(!mouse||w<960||h<640)return false
  const hungry=s.brood.find(b=>b.stage==='larva')
  const anchor=slots.find(({x,y,r})=>Math.hypot(mouse.x-x,mouse.y-y)<r)
  const watch=observations.get(s)
  const same=watch&&Math.hypot(watch.x-mouse.x,watch.y-mouse.y)<6
  if(same&&watch.b.stage==='born'&&!watch.adult){
    const births=s.events.filter(e=>e.kind==='birth'&&e.time>watch.time)
    if(births.length===1&&s.time-watch.time<2)watch.adult=births[0]
  }
  // Keep the same individual in focus if an older sister emerges and
  // everyone shifts one space, or the nurse completes the meal.
  let selected=(same&&slots.find(o=>o.b===watch.b))||anchor
  if(!selected&&overFeed)selected=slots.find(o=>o.b===hungry)||slots[0]
  if(same&&watch.adult&&s.time-watch.adult.time<12)selected=watch
  if(!selected){observations.delete(s);return false}
  const {b,x,y,r,adult}=selected
  if(!adult)observations.set(s,{b,x:same?watch.x:mouse.x,y:same?watch.y:mouse.y,time:s.time,r})
  const guard=s.lineage?.species==='guard'
  const stage=adult?3:b.stage==='egg'?0:b.stage==='pupa'?2:1
  function due(n){
    const seconds=Math.ceil((1-b.progress)*n)
    return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  }
  const nurse=b.nurses?.[0]
  const feeding=s.ants.find(a=>a.task==='feed'&&!a.rival)
  let heading=stages[stage],first,second
  if(adult){
    heading+=' '+String(adult.number).padStart(2,'0')
    first='Her pale outer shell hardens.'
    second='Watch her cuticle darken.'
  }else if(stage===0){
    first='No meals until she hatches.'
    second='Larva in '+due(55)
  }else if(stage===2){
    first=guard?'Folded inside a silk cocoon.':b.progress>.56?'Eyes darken. Legs stay folded.':'Folded legs. No more meals.'
    second='Adult in '+due(240)+(nurse?' · Nurse '+String(nurse.number).padStart(2,'0'):'')
  }else if(b.stage==='growing'){
    first='Two meals for a larger sister.'
    second='Pupa in '+due(45)
  }else{
    first='No legs. Sisters bring her food.'
    if(hungry!==b)second='Another larva eats first.'
    else if(feeding)second='Worker '+String(feeding.number).padStart(2,'0')+' is feeding her.'
    else if(!fungalMeals(s))second='Bring fruit to the garden.'
    else if(!s.protein)second='Find a savory scent for her.'
    else if(b.extra)second=nurse?'One more meal for size.':'Two meals for a large worker.'
    else if(s.lineage?.species==='fungus')second='1 fungal serving + 1 protein'
    else second='Next meal · 1 protein'
  }
  const R=Math.min(w*.114,h*.195,165)
  const margin=w*.32
  const cx=x>w/2?margin:w-margin,cy=Math.min(h*.638,h-(adult?195:145)-R)
  c.save()
  c.lineCap=c.lineJoin='round'
  if(!adult){
    const angle=Math.atan2(y-cy,x-cx),dx=Math.cos(angle),dy=Math.sin(angle)
    line(c,'#ffe2a4ce',1.35,cx+dx*R,cy+dy*R,x-dx*r,y-dy*r)
    c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=2;c.strokeStyle='#ffdf8f';c.stroke()
  }
  // The simulation serves the first hungry larva. Looking at a sibling
  // mustn't imply that Feed will override the queue.
  const next=slots.find(o=>o.b===hungry)
  if(!adult&&next&&hungry!==b&&s.protein&&fungalMeals(s)&&Math.hypot(cx-next.x,cy-next.y)>R+next.r){
    feed.detail='Gold dot · next to eat'
    oval(c,next.x,next.y-next.r*.78,6,6,'#2f1909')
    oval(c,next.x,next.y-next.r*.78,4,4,'#ffdf6c')
  }
  c.translate(cx,cy);c.scale(R/160,R/160)
  oval(c,0,5,164,164,'#1b0e0a80')
  oval(c,0,0,162,162,'#1c2018')
  oval(c,0,0,160,160,'#f3cc86')
  const glass=c.createRadialGradient(-21,-30,0,0,0,158)
  glass.addColorStop(0,'#545439')
  glass.addColorStop(.82,'#182b24')
  glass.addColorStop(1,'#0c1814')
  oval(c,0,0,158,158,glass)
  c.save();c.translate(0,-30)
  c.rotate(stage===1?-.36:stage===0?0:-.17)
  c.scale(1.18,1.18)
  const progress=adult ? .42+(s.time-adult.time)*.048 : b.progress
  draw(c,stage,progress,s.time,true,guard)
  c.restore()
  c.textAlign='center';c.textBaseline='middle'
  function text(t,y,font,ink){c.fillStyle=ink;c.font=font;c.fillText(t,0,y,2*Math.sqrt(152**2-y**2))}
  text(heading,-117,'bold 25px Georgia','#ffe9bb')
  text(first,51,'17px system-ui','#fff8df')
  text(second,75,'bold 16px system-ui','#ffdb93')
  for(let j=0;j<4;j++){
    c.save();c.translate((j-1.5)*48,112)
    if(j===stage){
      c.beginPath();c.arc(0,0,20,0,tau);c.strokeStyle='#ffdc91';c.lineWidth=1.6;c.stroke()
    }else c.globalAlpha=.5
    c.scale(.175,.175)
    draw(c,j,j===3?.45:.68,0,false,guard)
    c.restore()
  }
  c.restore()
  return true
}
