import {relayPicker} from '../staffing.js'
import {cacheCount,cacheSeen} from '../cache-news.js'
import {radius,warning,empty,clear,passages,webRisk,visibleWeb,homeWeb,redLoss} from '../webs.js'
import {dist} from '../terrain.js'
import {planRoute} from '../trail.js'

// Check the same proposed routes as Orders before a pickup. Afterwards
// use the carrier's actual path. A new order won't move a load in transit.
const atRisk=(s,f)=>f?.seen&&f.amount&&webRisk(s,planRoute(s,f,f.planned?.points).path)
function crossing(s,w){
  const origin=s.foods[w.source],r=s.satellite
  if(!origin?.seen&&!r)return
  const canGuide=a=>!a.rival&&!a.visiting&&!a.inside&&!a.errand&&!relayPicker(s,a)
  // Changing a plan leaves the carrier's current return untouched.
  // A porter knows her own walk even if a rival drew the spider.
  const loaded=s.ants.find(a=>canGuide(a)&&a.load&&a.task==='home'&&s.foods[a.source]?.seen&&
    (r&&a.id===r.inner&&a.source===r.source||
     origin?.seen&&(a.source!==w.source||a.haul?.source===w.source||!origin.amount))&&
    a.path?.length&&webRisk(s,[a,...a.path]))
  if(loaded||!origin?.seen)return loaded
  // A crowd heading for the same fruit shares a single preview.
  const checked=new Set()
  for(const a of s.ants){
    if(!canGuide(a)||a.source===w.source||a.load||a.task!=='forage'||checked.has(a.source))continue
    checked.add(a.source)
    if(atRisk(s,s.foods[a.source]))return a
  }
}
// A marked route changes later pickups. The relay keeps its original
// cache and both walks for this shift, even if the plan now looks safe.
function exposedRelay(s,w){
  const r=s.satellite
  if(!r||!s.foods[r.source]?.seen)return
  const picker=s.ants.find(a=>relayPicker(s,a)&&!a.rival&&!a.visiting&&a.load&&a.task==='home'&&
    a.source===r.source&&!a.inside&&a.path?.length&&webRisk(s,[a,...a.path]))
  if(picker)return workerName(picker)+' carries fruit into silk. '+
    (r.closing?'Clear the silk to protect her last trip.':
      'Click open silk with an empty sister. Stopping the relay leaves her on this trip.')
  if(r.closing&&!cacheCount(r))return
  const inner=webRisk(s,r.innerPath)
  const outer=!r.closing&&webRisk(s,r.outerPath)
  if(!inner&&!outer)return
  const line=dist(r.cache,w)<=radius?'The '+s.foods[r.source].name+' relay cache is on the silk.':
    inner&&outer?'Both relay legs cross the silk.':
    inner?'The relay porter crosses the silk.':'The relay picker crosses the silk.'
  return line+(r.closing?' Clear it while the cache empties.':cacheCount(r)?
    ' Clear the silk or finish the cache on this route.':' Stop the relay or clear the silk.')
}
function bendCost(s,r){
  const n=cacheCount(r)
  if(n&&!cacheSeen(s,r))return 'A bend ends the relay. Last seen · '+n+' cached.'
  return 'A bend ends the relay'+(n?' and loses '+n+' cached load'+(n===1?'':'s')+'.':'. Cache empty.')
}
const workerName=a=>'Worker '+String(a.number).padStart(2,'0')

// Read a visible heading, never a rival's intended destination.
function approaching(a,b,range,cosine){
  if(!a.moving)return false
  const d=dist(a,b)
  return d<range&&Math.cos(a.angle)*(b.x-a.x)+Math.sin(a.angle)*(b.y-a.y)>cosine*d
}

export function webHint(s){
  const w=visibleWeb(s)
  if(!w)return null
  const seconds=Math.ceil(w.ready-s.time)
  if(w.clearing>0)return ['Breaking silk · '+Math.ceil(clear-w.clearing)+'s','Keep a worker near the spider until the web comes down.']
  const label=seconds<=0?'Web active':(w.losses?'Spider resetting':'Spider spinning')+' · '+seconds+'s'
  const f=s.foods[w.source]
  if(seconds>0&&w.strike&&s.events.some(e=>e.time===w.strike&&e.text===redLoss)){
    const me=s.ants.find(b=>b.id===s.player)
    if(me&&!me.auto&&!me.inside&&!me.load&&me.task==='idle'&&dist(me,w)<380-radius&&
      s.ants.some(a=>a.rival&&a.visible&&!a.inside&&!a.visiting&&approaching(a,me,380,.96))){
      const option=f?.seen&&f.amount&&dist(me,f)<180?'risk a pickup':'retreat (R)'
      return [label,'Red lost a load. A Red worker is heading toward you. Step aside or '+option+'.','orders']
    }
    return [label,'Red lost a load. If she gets home, her sisters may leave the patch open. Watch for stragglers.']
  }
  const exposed=crossing(s,w),relay=exposedRelay(s,w)
  if(exposed?.load&&exposed.id===s.satellite?.inner)
    return [label,workerName(exposed)+' carries a relay load. '+bendCost(s,s.satellite),'orders']
  if(relay&&!exposed?.load)return [label,relay,'orders']
  if(f?.seen){
    // Estimate the pressure from visible headings, never the rival's
    // target, recruitment count or route through the nest.
    let incoming=0,carriers=0
    for(const a of s.ants){
      if(!a.rival||!a.visible||a.inside||a.visiting)continue
      if(a.load){if(dist(a,w)<200)carriers++;continue}
      if(approaching(a,f,250,.8))incoming++
    }
    if(incoming>=2)return [label,incoming+' Red workers moving toward the '+f.name.toLowerCase()+'. Watch for a gap after the spider strikes.']
    if(carriers)return [label,'Red carriers here too. Take food while the way is open or bend your trail around the silk.']
    if(exposed){
      const cargo=s.foods[exposed.source]
      if(!exposed.load)return [label,workerName(exposed)+' is heading for '+cargo.name.toLowerCase()+
        '. Her return crosses the silk. Reroute before pickup.','orders']
      return [label,workerName(exposed)+' is returning with '+cargo.name.toLowerCase()+
        '. Follow her, then right-click a bend around the silk.','orders']
    }
  }
  return [label,'Click an open strand with an empty worker and stay 5s, or reroute each trail at risk.','orders']
}

export function webHTML(s){
  const w=visibleWeb(s)
  if(!w)return ''
  const [title,detail]=webHint(s)
  // Compare only what a player can preview in Orders. The calculation
  // never needs a Red itinerary or the spinner's history of passages.
  const origin=s.foods[w.source],carrier=crossing(s,w)
  const relay=exposedRelay(s,w),r=s.satellite
  const stop=relay&&!r.closing?'<button data-act="satellite:stop">'+(cacheCount(r)?'Finish cache':'Stop relay')+'</button>':''
  const shift=relay?(detail===relay?'':relay+' ')+
    'A new mark leaves this relay on its old route. '+
    (cacheCount(r)?'The porter finishes the cache before stopping.':'A load in motion keeps its route.'):''
  const watch=carrier&&(!relay||carrier.load)?'<button data-act="watch:'+carrier.id+'">Follow '+workerName(carrier)+'</button>':''
  const options=s.foods.filter(f=>atRisk(s,f))
  const duty=homeWeb(s,w)?'A roving Guard here can clear the silk while her escort is safe. This helps Red too.':'A passing guard protects both sides.'
  const run=carrier?.haul&&carrier.haul.source===carrier.source?' A snag ends her Repeat.':
    carrier?.load&&carrier.id===r?.inner&&!detail.includes(bendCost(s,r))?' '+bendCost(s,r):''
  const label=origin?.seen?' · Spun over '+origin.name:''
  const orders=options.map(f=>'<button data-act="plan:'+f.id+'">Reroute '+f.name+' #'+(f.id+1)+'</button>').join('')
  const caution=options.length>1?'Several routes cross. A mark changes one trail from the next pickup. Clearing protects all of them. ':
    options.length?'One route in the planner crosses here. ':''
  return '<div class="web"><div class="row"><strong>'+title+label+'</strong>'+watch+stop+orders+'</div>'+
    '<p class="detail">'+caution+detail+run+'</p>'+
    (shift?'<p class="detail">'+shift+'</p>':'')+
    '<p class="detail">'+passages+' or more loaded crossings draw a spider. A snag costs the load and 15% health. '+duty+' A snagged Red carrier can warn her nest off the route for 35s. Empty trails clear in '+empty+'s. Rain breaks silk.</p></div>'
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
  const w=visibleWeb(s)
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

function spiderAt(s,p){
  const w=visibleWeb(s)
  if(w&&p&&dist(p,w)<42)return w
}

export default {
  hideFood:f=>f.id===3,
  phase:'hazard',hint:webHint,draw:drawWeb,
  orders:webHTML,
  // Keep the clickable food label off the spider and returning carriers.
  below(s,f){
    const w=visibleWeb(s)
    return w&&w.y<f.y&&f.y-w.y<170&&Math.abs(f.x-w.x)<95
  },
  routeWarning:(s,path)=>webRisk(s,path)?' · Crosses web':'',
  loadedMove:(s,p)=>spiderAt(s,p)?'Deliver your load before pulling silk':'',
  hit(s,p){
    const w=spiderAt(s,p)
    if(w)return {type:'move',x:w.x,y:w.y}
  }
}
