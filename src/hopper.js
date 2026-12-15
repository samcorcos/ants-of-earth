import {dist,point,passable} from './terrain.js'
import {beach} from './locality.js'

export const wrack={x:1380,y:1425}
const stamp=e=>e.age%150+(e.fraction||0)
const submerges=(e,p)=>!e.secured&&beach({x:p.x,y:p.y-210*Math.min(1,Math.max(0,(90-stamp(e))/30))})
const ready=(s,a)=>s.habitat==='coast'&&a&&!a.load&&!a.inside&&a.task!=='flee'&&!a.errand
const approach='Investigating the kelp'
const pursue='Chasing the sandhopper'

export function prompt(s,a){
  if(!ready(s,a))return
  const e=s.ecology,h=e.hopper
  if(!h&&dist(a,wrack)<440&&!submerges(e,wrack)&&stamp(e)<90)
    return {p:wrack,text:'Rustling kelp'}
  if(h?.to&&!h.gone&&!h.caught&&!h.chase&&h.id===a.id)
    return {p:h.to,text:'Catch · '+Math.ceil(7-h.flight)+'s'}
}
export function flush(s,a,command){
  const item=prompt(s,a)
  if(!item)return
  const e=s.ecology
  command(s,{type:'move',...point(item.p)})
  if(!e.hopper){
    e.hopper={id:a.id}
    a.reason=approach
  }else{
    e.hopper.chase=true
    a.reason=pursue
  }
}

export function hopStep(s,dt,report,command){
  const e=s.ecology,h=e.hopper
  if(!h)return
  if(h.caught){
    const remains=s.foods[h.source]
    if(remains?.amount&&submerges(e,remains)){
      remains.amount=0
      if(s.focus===remains.id)s.focus=-1
      report(s,'Surf washed away the remaining sandhopper')
    }
    return
  }
  if(h.gone){if(stamp(e)<1)delete e.hopper;return}
  const a=s.ants.find(a=>a.id===h.id)
  function escape(reason){
    h.gone=reason
    if(a&&a.id===s.player&&!a.auto&&(a.reason===pursue||a.reason===approach))command(s,{type:'cancel'})
    report(s,reason)
  }
  if(!h.to){
    if(!a||a.reason!==approach||a.auto||a.id!==s.player){delete e.hopper;return}
    if(submerges(e,wrack))return escape('The kelp went underwater')
    if(dist(a,wrack)>68)return
    const dir=Math.atan2(wrack.y-a.y,wrack.x-a.x)
    h.to=passable(s,{x:wrack.x+132*Math.cos(dir),y:wrack.y+132*Math.sin(dir)})
    h.flight=0
    h.dir=dir
    report(s,'Sandhopper! Follow its jump before it burrows.')
    return
  }
  h.flight+=dt
  if(h.chase&&(!a||a.id!==s.player||a.auto||a.reason!==pursue))h.chase=false
  if(h.flight<1.1)return
  if(submerges(e,h.to))return escape('Sandhopper reached the surf · approach from the sea next time')
  if(h.flight>=7)return escape('Sandhopper burrowed in the sand')
  if(!a||!h.chase||a.id!==s.player||a.auto||dist(a,h.to)>9||a.reason!==pursue)return
  h.at=s.time;h.caught=true
  const f={...point(h.to),id:s.foods.length,amount:2,max:2,kind:'protein',heavy:false,seen:true,name:'Sandhopper',hopper:true}
  s.foods.push(f)
  h.source=f.id
  report(s,beach(f)?'Beach catch · get both loads home before high tide':'Dry catch · above the wrack, no tide bonus')
  command(s,{type:'food',id:f.id})
}

function ellipse(c,x,y,rx,ry,color,r=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,r,0,Math.PI*2);c.fill()
}
function line(c,x,y,x2,y2,width,color){
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function body(c,t){
  const w=Math.sin(t*8)
  for(let i=6;i>=0;i--){
    const angle=-.16+i*.245,x=19-29*Math.sin(angle),y=11-20*Math.cos(angle)
    const dx=-8+i*.9
    line(c,x,y,x-dx,y+13,2,'#6a3726')
    line(c,x-dx,y+13,x-dx+4*w,y+22,1.6,'#fbd68e')
  }
  for(let i=10;i>=0;i--){
    const a=-.22+i*.23,x=11-31*Math.sin(a),y=10-20*Math.cos(a)
    c.save();c.translate(x,y);c.rotate(-a*.72)
    const size=1-.045*i
    c.scale(size,size)
    ellipse(c,0,0,9,13,'#6b3c27')
    ellipse(c,0,-.4,8.4,11.7,i%2?'#d78851':'#dc955c')
    ellipse(c,2,-3,6,8,'#efad72')
    ellipse(c,2,-8,5,2,'#fee4a7bd')
    ellipse(c,-2,2,2,2.8,'#81413355')
    c.restore()
  }
  for(let i=-1;i<=1;i+=2){
    line(c,20,-12,32,-17+7*i,1.6,'#ffe1b4')
    line(c,32,-17+7*i,52,-17+14*i+3*w,1.2,'#ffe1b4')
    line(c,-15,21,-28,21+5*i,2,'#f9d391')
  }
  ellipse(c,20,-12,4,4,'#2a1710')
  ellipse(c,21,-14,1.6,1.1,'white')
}
export function drawWrack(c,s){
  const h=s.ecology.hopper
  c.save();c.translate(wrack.x,wrack.y)
  ellipse(c,0,4,66,38,'#29220965',.37)
  for(let i=0;i<12;i++){
    c.save();c.rotate(i*.86);c.translate(i%2?-20:-41,0)
    ellipse(c,0,0,31,7,i%3?'#555625':'#85812c')
    line(c,-22,0,28,0,1.6,'#c3a443')
    ellipse(c,-30,1,6,5,'#977b24')
    ellipse(c,-31,0,3,2,'#ded065')
    c.restore()
  }
  c.restore()
  if(h?.gone||h?.caught||!h?.to&&(stamp(s.ecology)>=90||submerges(s.ecology,wrack)))return
  const t=h?.to?Math.min(1,h.flight/1.1):0,x=wrack.x+((h?.to?.x||0)-wrack.x)*t,
    y=wrack.y+((h?.to?.y||0)-wrack.y)*t,height=65*t*(1-t)*4
  c.save()
  ellipse(c,x,y+3,30,10,'#1d19084c')
  c.translate(x,y-height)
  const a=h?.to?h.dir:-.2+.1*Math.sin(s.time*3)
  c.rotate(a+2*Math.PI*t)
  const z=.85+height/135
  c.scale(z,z)
  body(c,s.time)
  c.restore()
}
export function drawCatch(c,f){
  if(f.amount){
    c.save();c.translate(f.x,f.y)
    const scale=f.amount===2?.85:.54
    c.scale(scale,-scale)
    body(c,0)
    c.restore()
  }
}

export function wrackHint(s,a){
  if(s.habitat!=='coast')return
  const e=s.ecology,h=e.hopper,live=s.foods[h?.source]
  if(h?.gone)return
  if(h?.caught){
    if(!a.auto&&live?.amount===1&&s.time-h.at<30)
      return ['One load left','Auto can collect the rest. For a beach catch, deliver both loads before high tide.']
    return
  }
  if(h?.to)return [h.chase?'Closing in':'It jumped!','Catch it before it burrows. Surf washes it away.']
  if(h||prompt(s,a)){
    const tide=e.secured?'Protected':stamp(e)<60?'Low tide':'Tide rising'
    return ['Kelp · '+tide,'It jumps away from you. Approach from the sea to land it inland, or risk the beach for extra sugar.']
  }
}
