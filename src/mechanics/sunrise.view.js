import {returnSunrise} from '../earth.js'
import {crossingPreview} from '../flood-walk.js'
import {deck,sunriseBerry} from '../sunrise.js'
import {dist} from '../terrain.js'

export default {
  enter:returnSunrise,
  action:'sunrise',key:'u',
  name:'SUNRISE',plan:(s,f)=>f.id===12,forecast:crossingPreview,
  center(s,food,points){
    const rows=[s.home.y,food.y,...points.map(p=>p.y)]
    return {x:(s.home.x+food.x)/2,y:(Math.min(...rows)+Math.max(...rows))/2}
  },
  ready(s,a){
    if(a.inside||a.load||a.auto||s.incursion||s.hungry)return false
    const f=s.foods[12]
    return f?.seen&&f.amount&&!f.planned&&f.x===sunriseBerry.x&&f.y===sunriseBerry.y&&dist(f,a)<220
  },
  card:icon=>'<small>SOUTH BANK · PEACH FOUND '+icon('map')+'</small><b>Return to Sunrise</b><span>Choose a trail home. The ledge protects your load when the river floods.</span><div class="eta">Plan crossing · U</div>'
}

export function drawSunrise(c){
  c.save()
  c.lineWidth=1
  c.translate(deck[0].x,deck[0].y)
  const h=deck[1].y-deck[0].y
  c.fillStyle='#12323287';c.fillRect(-31,7,78,h)
  const g=c.createLinearGradient(-38,0,38,0)
  for(const [a,b] of [[0,'#40362a'],[.08,'#ddd0ae'],[.2,'#a59474'],[.35,'#b4ae91'],[.75,'#97886b'],[1,'#695c42']])g.addColorStop(a,b)
  c.fillStyle=g;c.fillRect(-36,0,72,h)
  for(let i=0;i<h;i+=61){
    c.fillStyle='#524633';c.fillRect(-36,i,72,2)
    c.fillStyle='#fff0bf';c.fillRect(-36,i+2,72,1)
    for(const u of [-27,27]){
      c.beginPath();c.arc(u,i+12,4,0,Math.PI*2)
      c.fillStyle='#4a453b';c.fill();c.strokeStyle='#e6ce94';c.stroke()
    }
  }
  c.strokeStyle='#ecdfa3';c.setLineDash([12,11]);c.lineWidth=2
  c.beginPath();c.moveTo(0,0);c.lineTo(0,h);c.stroke()
  c.restore()
}
