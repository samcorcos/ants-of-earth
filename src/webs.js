import {dist,point} from './terrain.js'

// Garden only. Low tangle webs can catch ground traffic with sticky threads.
// Choosing a patch from recent passages, leaving an empty line and the time
// needed to break silk are compressed game rules, not measured rates.
const radius=56, warning=16, empty=28, clear=5, sampleLife=85

function report(s,text,kind='info'){
  s.events.push({time:s.time,text,kind})
  if(s.events.length>40)s.events.shift()
  s.message=text
}

// Sample one actual stride of each laden return near the nest. Neither an
// idle crowd nor a rich but unvisited food source can attract the spider.
// The center has to be walked ground, even on a detour around a boulder.
function observe(s,p){
  for(const a of s.ants){
    if(a.rival)continue
    if(!a.load||a.inside){delete a.webLogged;continue}
    if(!a.moving||a.webLogged)continue
    const f=s.foods[a.source]
    if(!f?.seen||dist(f,a)<95)continue
    const d=Math.min(dist(a,s.home),s.shaft?dist(a,s.shaft):Infinity)
    if(d>240||d<125)continue
    a.webLogged=true
    p.traces.push({...point(a),time:s.time,source:f.id,angle:a.angle})
  }
  while(p.traces.length>60||p.traces[0]?.time<s.time-sampleLife)p.traces.shift()
}

function build(s,p){
  // Require four distinct passages in the same small area. Multiple
  // converging food lines can share this vulnerability.
  let best,visits=3
  for(const a of p.traces){
    if(!s.foods[a.source]?.amount)continue
    const traffic=p.traces.filter(b=>dist(a,b)<=radius).length
    if(traffic>visits){best=a;visits=traffic}
  }
  if(!best)return
  const now=s.time
  s.web={...point(best),source:best.source,angle:best.angle,visits,
    born:now,ready:now+warning,ends:now+86,last:now,losses:0,clearing:0}
  p.traces=[]
  for(const a of s.ants)delete a.webLogged
  p.built++
  report(s,'Spider spinning across the '+s.foods[best.source].name+' trail · '+warning+'s to detour or clear it','alarm')
}

function abandon(s,p,text,delay){
  p.next=s.time+delay
  p.traces=[]
  s.web=null
  report(s,text)
}

function snag(s,p,w,a){
  // No change to a player's chosen route. The carrier escapes by dropping
  // her load. Returning empty cannot count as a delivery or teach a route.
  const load=a.load
  a.load=null
  if(a.roseDrop)delete a.roseDrop
  if(a.task==='home')a.job='enter'
  a.afterDrop=null
  a.health=Math.max(.01,a.health-.15)
  a.reason='Escaped the web · lost '+load
  if(!a.rival)p.lost++
  w.losses++
  w.ready=s.time+18
  w.strike=s.time
  if(!a.rival)report(s,'Silk snagged a carrier · '+load+' lost. Bend the trail or stand on the web.','alarm')
}

// Call after perception, every sixth simulation tick. All observations and
// cooldowns live on this garden's own clock so a camera switch changes none.
export function stepWeb(s){
  if(s.habitat!=='garden'||s.over)return
  const p=s.spider??={traces:[],next:0,built:0,lost:0,cleared:0,abandoned:0}
  const w=s.web
  if(s.ecology?.phase==='Rain'){
    p.traces.length=0
    if(w)abandon(s,p,'Rain tore the spider silk from the trail.',0)
    return
  }
  if(!w){
    if(s.time<p.next)return
    const before=p.traces.at(-1)
    observe(s,p)
    // Avoid warnings when the garden is about to be washed clean.
    if(p.traces.length>=4&&before!==p.traces.at(-1)&&(!s.ecology||s.ecology.age%150<105-warning))build(s,p)
    return
  }
  if(s.time>=w.ends||s.time-w.last>=empty){
    p.abandoned++
    return abandon(s,p,'The spider left its old web. The crossing is clear.',18)
  }
  // A guard patrolling the affected segment can protect a passing load.
  // Sustained disturbance also brings down the web. A lone worker under
  // manual control can do the same by staying on the silk.
  const clearing=s.ants.some(a=>!a.rival&&!a.inside&&!a.load&&a.task!=='flee'&&
    ((!a.auto&&dist(a,w)<radius)||(a.role==='guard'&&dist(a,w)<90)))
  w.clearing=clearing?w.clearing+.2:0
  if(w.clearing>=clear-1e-8){
    p.cleared++
    return abandon(s,p,'Workers broke the sticky strands. The spider withdrew.',60)
  }
  for(const a of s.ants){
    if(a.inside||!a.load||dist(a,w)>radius)continue
    w.last=s.time
    if(!clearing&&s.time>=w.ready)snag(s,p,w,a)
  }
}

export function webRisk(s,path){
  const w=s.web
  if(!w||!path?.length)return false
  return path.some((b,i)=>{
    if(!i)return dist(w,b)<=radius
    const a=path[i-1],dx=b.x-a.x,dy=b.y-a.y
    const t=Math.max(0,Math.min(1,((w.x-a.x)*dx+(w.y-a.y)*dy)/(dx*dx+dy*dy||1)))
    return Math.hypot(a.x+t*dx-w.x,a.y+t*dy-w.y)<=radius
  })
}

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
