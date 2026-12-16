// The last position seen on a shadow order is enough to recognize the
// entrance. No query about a hidden worker's next job or nest stores.
import {dist,point,passable} from './terrain.js'

const directions=['east','southeast','south','southwest','west','northwest','north','northeast']
const heading=(p,q)=>directions[(8+Math.round(Math.atan2(q.y-p.y,q.x-p.x)*4/Math.PI))%8]
const sight=(a,b)=>b.rival&&b.visible&&!b.inside&&dist(a,b)<380

export function reachedGate(s,a){
  if(a.auto||a.inside||!a.target||!s.rival.seen||dist(a,s.rival)>=210||dist(a.target,s.rival)>35)return false
  const o=s.track?.offer
  if(!o||o.worker!==a.shadowId||s.player!==a.id)return true
  const gate=point(s.rival),d=dist(a,gate)
  if(d<45)return true
  const x=(a.x-gate.x)/d,y=(a.y-gate.y)/d
  // Walk out of the defended area and to one side of the observed line.
  // Check both shoulders against rocks, with a preference for the scent.
  const posts=[-125,125].map(n=>passable(s,{x:gate.x+x*195-y*n,y:gate.y+y*195+x*n}))
    .filter(p=>dist(p,gate)>195&&dist(p,gate)<290&&dist(a,p)<260)
    .sort((p,q)=>dist(p,o.mark)-dist(q,o.mark))
  if(posts.length)s.track.lookout={id:a.id,gate,post:posts[0]}
  return true
}

function observer(s,w){
  const a=s.ants.find(a=>!a.rival&&a.id===w.id)
  if(!a||a.id!==s.player||a.auto||a.inside||a.load||a.haul||a.errand||a.health<.8||a.cooldown>s.time||
     a.marker||a.grip||a.afterDrop||a.nextJob||a.inspecting||s.group?.members.some(m=>m.id===a.id))return
  if(!w.exits)return a.task==='idle'&&dist(a,w.gate)<210?a:null
  if(a.task==='move'&&a.target&&dist(a.target,w.post)<1)return a
  if(a.task==='idle'&&dist(a,w.post)<4)return a
}

function observed(w){
  const [one,two]=w.exits
  if(!one)return 'Watching for departures'
  const first=heading(w.gate,one.mark)
  if(!two)return 'One Red left '+first
  const second=heading(w.gate,two.mark),seconds=Math.round(two.time-one.time)
  return (first===second?'Two Red left '+first:'Red left '+first+', then '+second)+
    (seconds?', '+seconds+'s apart':' together')
}

export function observeExits(s,b){
  const w=b.lookout,a=observer(s,w)
  if(!a||!b.offer){delete b.lookout;return}
  if(!w.exits||a.task!=='idle'||w.exits.length>=2)return
  // Require continuous personal sight from the mouth to the outer ring.
  // One sister returning twice cannot masquerade as two workers.
  if(!w.near)a.reason=observed(w)
  const near={}
  for(const v of s.ants){
    if(!sight(a,v)||v.load||w.exits.some(x=>x.id===v.id))continue
    const d=dist(v,w.gate),leaving=w.near?.[v.id]
    if(d<70||leaving&&d<90)near[v.id]=true
    else if(leaving&&d<140){
      w.exits.push({id:v.id,time:s.time,mark:point(v)})
      a.reason=observed(w)
      s.events.push({time:s.time,kind:'info',text:'Red entrance · '+a.reason})
      if(s.events.length>40)s.events.shift()
      if(w.exits.length===2)break
    }
  }
  w.near=near
}

export function visibleExit(s,a){
  const w=s.track?.lookout
  if(!a||!w?.exits||observer(s,w)!==a)return
  for(let i=w.exits.length-1;i>=0;i--){
    const v=s.ants.find(v=>v.id===w.exits[i].id&&sight(a,v))
    if(v)return v
  }
}

export function releaseLookout(s,b){
  const w=b.lookout,a=w?.exits&&observer(s,w)
  if(a?.task==='idle'&&a.reason===observed(w))a.reason='Awaiting orders'
  delete b.lookout
}

export function lookoutOrder(s,b,arg,command){
  const w=b.lookout,a=w&&observer(s,w)
  if(!a)return 'Worker moved · check the trail again'
  if(arg==='watch-'+a.id&&!w.exits){
    command(s,{type:'move',...point(w.post)})
    a.reason='Stepping aside to watch Red departures'
    w.exits=[]
    return 'Moving clear to watch departures · R retreats'
  }
  const exit=w.exits?.find(x=>arg==='tail-'+x.id)
  if(!exit||!s.ants.some(v=>v.id===exit.id&&sight(a,v)))return 'Rival out of sight'
  command(s,{type:'shadow',id:exit.id})
  delete b.lookout
  return 'Following the departing worker'
}

export function lookoutHTML(s,b,button,trace){
  const w=b.lookout,a=w&&observer(s,w)
  if(!a)return ''
  const exit=visibleExit(s,a)
  const action=!w.exits?button('watch-'+a.id,'Watch exits'):exit?button('tail-'+exit.id,'Shadow her'):''
  const reason=!w.exits?'Red entrance · two extra defenders here. Trace now or step aside to count departures.':
    a.task==='move'?'Moving clear to watch Red. R retreats.':observed(w)+
    (w.exits.length?'. Last seen leaving '+Math.floor(s.time-w.exits.at(-1).time)+'s ago.':'. R retreats.')
  return '<p>'+reason+'</p><div>'+action+trace+button('dismiss','Pass')+'</div>'
}

// Pulse at the exact last observed crossing, even if the worker moves on.
export function drawExits(ctx,s,zoom){
  for(const x of s.track.lookout.exits||[]){
    const age=s.time-x.time
    if(age<0||age>=6)continue
    ctx.save()
    ctx.strokeStyle='#ff8a69'
    ctx.globalAlpha=1-age/6
    ctx.lineWidth=2/zoom
    ctx.beginPath()
    ctx.arc(x.mark.x,x.mark.y,(8+age*3)/zoom,0,2*Math.PI)
    ctx.stroke()
    ctx.restore()
  }
}
