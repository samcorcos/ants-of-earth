import {radius,warning,empty,clear,webRisk} from '../webs.js'
import {dist} from '../terrain.js'

export function webHint(s){
  const w=s.web
  if(!w)return null
  const seconds=Math.ceil(w.ready-s.time)
  if(w.clearing>0)return ['Breaking silk · '+Math.ceil(clear-w.clearing)+'s','Keep a worker near the spider until the web comes down.']
  const label=seconds<=0?'Web active':(w.losses?'Spider resetting':'Spider spinning')+' · '+seconds+'s'
  return [label,'Carriers risk dropping food. Click the spider with an empty worker and stay 5s or bend the trail in Orders.']
}

export function webHTML(s){
  if(!s.web)return ''
  const w=s.web,food=s.foods[w.source]
  const [title,detail]=webHint(s)
  return '<div class="web"><strong>'+title+' · '+food.name+'</strong>'+
    '<p class="detail">'+w.visits+' loaded crossings drew a spider. Sticky threads catch ground insects. In this model a snag costs the load and 15% health. '+detail+
    ' A Guard can protect passing workers. Empty trails clear in '+empty+'s. Rain breaks silk.</p>'+
    (food.amount&&food.seen?'<button data-act="plan:'+food.id+'">Reroute '+food.name+'</button>':'')+'</div>'
}

function oval(c,x,y,a,b,ink,angle=0){
  c.beginPath()
  c.ellipse(x,y,a,b,angle,0,Math.PI*2)
  c.fillStyle=ink
  c.fill()
}
function stroke(c,ink,size){
  c.lineWidth=size
  c.strokeStyle=ink
  c.stroke()
}

// A tangle of guy lines with a few beads of dew. The spider faces approaching
// carriers. A compact cephalothorax bears all four pairs of jointed legs.
export function drawWeb(c,s,zoom=1,clean=false){
  const w=s.web
  if(!w)return
  const t=s.time-w.born,arm=Math.min(1,t/warning)
  c.save()
  c.translate(w.x,w.y)
  c.lineJoin=c.lineCap='round'
  if(!clean){
    c.beginPath()
    c.arc(0,0,radius,0,Math.PI*2)
    c.fillStyle='#220d1944'
    c.fill()
    stroke(c,'#331622af',4/zoom)
    c.setLineDash([7/zoom,5/zoom])
    stroke(c,s.time>=w.ready?'#ff8682':'#ffe6a6',2/zoom)
    c.setLineDash([])
    if(w.clearing){
      c.beginPath()
      c.arc(0,0,radius,-Math.PI/2,Math.PI*2*w.clearing/clear-Math.PI/2)
      stroke(c,'#bcffca',4/zoom)
    }
  }
  c.rotate(w.angle+Math.PI)
  const strands=Math.ceil((6+arm*12)*(1-w.clearing/clear))
  for(let i=0;i<strands;i++){
    const a=2.39996*i,b=a+2.6+Math.sin(93*i)
    const x=63*Math.cos(a),y=69*Math.sin(a)
    const knotX=16*Math.sin(i*7)+Math.sin(4*t+i),knotY=21*Math.cos(i*17)
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(knotX,knotY)
    c.lineTo(56*Math.cos(b),61*Math.sin(b))
    stroke(c,'#eaf4f28a',.6+i%3*.11)
    if(i%2===0)oval(c,(x+knotX)*.5,(y+knotY)*.5,1.4,1,'#d5f9ffcf',a)
  }
  const lunge=w.strike?Math.max(0,1-(s.time-w.strike)*1.8):0
  c.translate(21*lunge,6*Math.sin(t*.7))
  c.rotate(.08*Math.cos(t*1.4))
  c.scale(1.25,1.25)
  oval(c,-4,4,26,14,'#10080575')
  const legs=[[14,10,24,18,34,10],[9,13,13,26,26,28],[0,12,-6,23,-12,32],[-5,9,-19,15,-30,12]]
  for(const side of [-1,1])for(const [i,[x,y,k,j,u,v]] of legs.entries()){
    const flex=Math.sin(4*t+side+i)*(.6+(i===0?1.75:0))
    c.beginPath()
    c.moveTo(6-i*2,side*3)
    c.lineTo(x,side*y)
    c.lineTo(k+flex,side*(j+flex))
    c.lineTo(u+2*flex,side*(v+flex))
    stroke(c,'#1c0b04',3.2)
    stroke(c,'#9a562f',1.3)
    for(const [px,py] of [[x,y],[k+flex,j+flex]])oval(c,px,side*py,1.5,1.2,'#ecc78f')
  }
  const shine=c.createRadialGradient(-13,-5,1,-9,0,15)
  shine.addColorStop(0,'#b27d56')
  shine.addColorStop(.45,'#623127')
  shine.addColorStop(1,'#170e0b')
  oval(c,-10,0,13.7,10.5,shine)
  oval(c,7,0,7.7,6.2,'#2c1611')
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)oval(c,-17+5*i,side*(3+i*.8),2.9,1,'#f8cb89',side*.58)
    oval(c,7,side*4.5,4.2,1.1,'#a75c2e',-side*.34)
    oval(c,15,side*2.9,3.3,1.2,'#391f11',-side*.46)
    oval(c,12,side*1.5,1,.7,'#f3deb2')
  }
  c.restore()
}

export default {
  phase:'hazard',hint:webHint,draw:drawWeb,
  orders:webHTML,
  routeWarning:(s,path)=>webRisk(s,path)?' · Crosses web':'',
  loadedMove:s=>s.web?'Deliver your load before pulling silk':'',
  hit(s,p){
    if(s.web&&dist(p,s.web)<42)return {type:'move',x:s.web.x,y:s.web.y}
  }
}
