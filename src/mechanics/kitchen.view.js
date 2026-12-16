import {pretty,lidRisk,rimRadius} from '../kitchen.js'
import {daughterAction} from '../daughter.js'

export default {
  reserveOpening:true,
  fieldOrder(s,type){
    if(type==='jam')return {run:daughterAction}
  }
}

const ordinate=side=>side==='north'?965:1310
function ribbon(c,x,y,color,label,zoom){
  const scale=Math.max(.75,Math.min(1.45,1/zoom))
  c.save()
  c.translate(x,y);c.scale(scale,scale)
  c.font='bold 13px Arial'
  const w=c.measureText(label).width+22
  c.fillStyle='#20160ef2'
  c.beginPath();c.roundRect(-w/2,-12,w,24,11);c.fill()
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
  c.fillText(label,0,1)
  c.restore()
}

// A tin lid slides into reach on the same warning as the cup shadow. Draw
// the risk radius in map units so the rim workers see is the one sampled.
function lid(c,s,t,zoom){
  const k=s.ecology.kitchen,f=s.foods[0],closed=k.coveredJam
  if(!f.seen||!closed&&!lidRisk(s))return
  const time=k.watched?0:Math.max(0,k.at-t-(s.ecology.fraction||0))
  const x=f.x+(closed?0:112+time*1.5),y=f.y+(closed?0:-7-time)
  c.save()
  if(!closed){
    c.save()
    c.strokeStyle=k.watched?'#ff996e':'#ffdf94'
    c.lineWidth=2.5
    c.setLineDash([7,6])
    c.beginPath();c.arc(f.x,f.y,rimRadius,0,Math.PI*2);c.stroke()
    c.restore()
  }
  c.translate(x,y)
  c.scale(1,.77)
  const steel=c.createLinearGradient(-40,-45,36,50)
  for(const [at,color] of [[0,'#60412c'],[.2,'#e1bf81'],[.4,'#fff1c6'],[.55,'#bb904c'],[.86,'#866132'],[1,'#51341c']])
    steel.addColorStop(at,color)
  c.fillStyle='#2c130994'
  c.beginPath();c.arc(6,9,54,0,Math.PI*2);c.fill()
  c.fillStyle=steel
  c.beginPath();c.arc(0,0,53,0,Math.PI*2);c.fill()
  for(const [r,w,color] of [[52,3,'#573517'],[49,2,'#ffedbf'],[45,3,'#765329'],[40,1.5,'#fce6a6']]){
    c.lineWidth=w;c.strokeStyle=color
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
  }
  c.restore()
  const label=closed?'Lid off in '+(115-t)+'s':k.singleFile?'Single file · Auto':
    k.watched?'One ant at the rim':'Rim watched in '+(k.at-t)+'s'
  ribbon(c,f.x+110,f.y+(closed?0:57),closed?'#ffb28e':'#ffe99b',label,zoom)
}

export function drawKitchen(c,s,zoom){
  const e=s.ecology,k=e.kitchen,t=e.age%150
  if(e.swept||t>=115||!k)return
  if(k.coveredJam)return lid(c,s,t,zoom)
  c.save()
  if(k.watched||k.next){
    const time=s.time,until=k.at-t-(e.fraction||0)
    const side=k.next||k.watched
    const direction=side==='north'?-1:1
    // A soft moving cup shadow slides in from the indicated side.
    const y=ordinate(side)+direction*(80+(k.next?Math.max(0,until)*13:0)+Math.sin(time*1.7)*7)
    c.save()
    c.translate(1315+Math.cos(time*.8)*13,y)
    c.rotate(.17*Math.sin(time*.6))
    const shade=c.createRadialGradient(0,0,28,0,0,156)
    shade.addColorStop(0,'#31190694');shade.addColorStop(.75,'#29150980');shade.addColorStop(1,'#2c100000')
    c.fillStyle=shade
    c.fillRect(-160,-160,320,320)
    c.lineWidth=20;c.strokeStyle='#2a170a48'
    c.beginPath();c.ellipse(133,0,49,36,0,-2,2);c.stroke()
    c.restore()
  }
  lid(c,s,t,zoom)
  if(t>=65){
    c.strokeStyle='#fee799';c.lineWidth=2.5
    c.strokeRect(1210,1000,220,280)
    ribbon(c,1320,1118,'#ffe99b','Exposure '+e.exposure+'%',zoom)
  }
  for(const side of ['north','south']){
    const y=ordinate(side)
    const warning=k.next===side,watching=k.watched===side
    if(watching||warning){
      c.save()
      c.strokeStyle=watching?'#ff9974':'#ffdd91'
      if(!watching)c.setLineDash([9,8])
      c.lineWidth=3
      const top=side==='north'?912:1280
      c.fillStyle=watching?'#be442738':'#ffc14a24'
      c.fillRect(1210,top,220,88)
      c.strokeRect(1210,top,220,88)
      c.restore()
      ribbon(c,1320,side==='north'?894:1386,watching?'#ffb28e':'#ffe99b',
        pretty(side)+(watching?' · watched':' · watched in '+(k.at-t)+'s'),zoom)
    }
    if(k.crumbs&&k.watched&&side!==k.watched){
      for(let i=0;i<k.crumbs;i++){
        const x=1290+53*i
        for(let j=0;j<8;j++){
          c.fillStyle=j%3?'#fbca63':'#91502e'
          c.beginPath()
          c.arc(x+Math.cos(j*4)*9,y+Math.sin(j*4)*6,5-j*.37,0,Math.PI*2)
          c.fill()
        }
      }
      if(!warning)ribbon(c,1320,side==='north'?894:1386,'#fee487','Toast · +1 with jam',zoom)
    }
  }
  c.restore()
}
