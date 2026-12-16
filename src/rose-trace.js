import {dist} from './terrain.js'

// Loaded workers leave anonymous marks every 0.4s. They fade by 1/60
// each second. Follow the local gradient back one stride at a time.
// A crossing can send a scout the wrong way. A gap ends the search.
const reach=180
function older(local,p){
  let next
  for(const q of local){
    const age=60*(p.strength-q.strength)
    if(age<.5||age>3.1)continue
    const d=dist(p,q)
    if(d<22||d>72)continue
    if(!next||q.strength<next.strength)next=q
  }
  return next
}

const nearby=(s,a)=>s.trails.filter(p=>p.strength>0&&dist(a,p)<reach)
function behind(s,a,b){
  // An unladen sister alongside this carrier can deter a lone scout.
  if(s.ants.some(c=>c!==b&&!c.rival&&!c.inside&&!c.load&&c.task!=='flee'&&
    !(c.cooldown>s.time)&&dist(c,a)<reach&&dist(c,b)<110))return
  const local=nearby(s,a)
  const fresh=local.findLast(p=>p.strength>.95&&dist(p,b)<30)
  if(!fresh)return
  const first=older(local,fresh)
  const next=first&&older(local,first)
  // Continue a search if it already follows the carrier homeward. Only
  // join the older end of a scent when it lies along the scout’s heading.
  // The direction comes from nearby marks, never the carrier’s destination.
  if(next&&a.moving&&Math.cos(a.angle)*(next.x-fresh.x)+Math.sin(a.angle)*(next.y-fresh.y)<0)return
  return next
}

export function traceSugar(s,surface,notify){
  for(const a of s.ants){
    if(!a.rival||a.visiting||a.inside||!a.auto||a.load)continue
    if(a.task==='trace'){
      const d=a.target?dist(a,a.target):Infinity
      if(d<reach&&d>20&&a.path?.length)continue
      const local=nearby(s,a)
      const mark=d<=20&&local.find(p=>p.x===a.target.x&&p.y===a.target.y)
      const next=mark&&older(local,mark)
      if(next)surface(s,a,next,'trace','Following a sugar scent')
      else surface(s,a,a,'scout','End of the sugar scent')
      continue
    }
    if(a.task!=='scout'||a.health<.8||a.cooldown>s.time||!a.visible)continue
    for(const b of s.ants){
      if(b.rival||b.inside||!b.moving||b.load!=='sugar'||dist(a,b)>=reach)continue
      const next=behind(s,a,b)
      if(!next)continue
      a.source=-1
      surface(s,a,next,'trace','Following a sugar scent')
      const text='Red is tracing Worker '+String(b.number).padStart(2,'0')+'’s sugar trail · guard her patch'
      if(!s.events.some(e=>e.time>s.time-15&&e.text===text))notify(s,text,'alarm')
      break
    }
  }
}
