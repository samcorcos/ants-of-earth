import {observeExits,lookoutOrder,lookoutHTML,drawExits,releaseLookout} from './lookout.js'
// Follow the returning carrier's track in reverse. Red targets, food IDs and
// route plans are private. We sample actual loaded movement and only give
// the tracker another waypoint once she can sense it herself.
import {strong} from './descent.js'
import {dist,point} from './terrain.js'

const lifetime=65
const radius=180
const local=(s,id)=>s.ants.find(a=>a.id===id&&!a.rival)
const name=n=>'Worker '+String(n).padStart(2,'0')
const label=a=>name(a.number??a.id+1)
const remaining=(s,b)=>Math.max(0,Math.ceil(b.born+lifetime-s.time))
const button=(act,text)=>'<button data-act="opening:track-'+act+'">'+text+'</button>'

function sample(s,b){
  for(const a of s.ants){
    if(!a.rival||a.visiting||a.inside||!a.load)continue
    let trail=b.trails.find(t=>t.worker===a.id&&s.tick-t.tick<=6)
    if(!trail){
      trail={worker:a.id,tick:s.tick,born:s.time,cargo:a.load,steps:[]}
      b.trails.push(trail)
    }
    trail.tick=s.tick
    if(!trail.steps.length||dist(a,trail.steps.at(-1))>=24)trail.steps.push(point(a))
    if(!s.sighting||b.offer||trail.steps.length<2)continue
    const seenBy=s.ants.find(x=>!x.rival&&!x.inside&&dist(x,a)<380)
    if(seenBy)b.offer={worker:trail.worker,born:trail.born,cargo:trail.cargo,
      witness:seenBy.id,index:trail.steps.length-1,mark:point(a)}
  }
  if(s.tick%30===0)b.trails=b.trails.filter(t=>remaining(s,t))
}

function candidate(s,o){
  let best,distance=Infinity
  for(const a of s.ants){
    if(a.rival||a.inside||a.load||a.haul||!a.auto||a.health<.8||a.errand||
       s.satellite?.outer===a.id||s.satellite?.inner===a.id||
       !['scout','idle','forage'].includes(a.task)||s.group?.members.some(m=>m.id===a.id))continue
    const d=dist(a,o.mark)
    if(d<900&&d<distance){best=a;distance=d}
  }
  if(best)return best
  // Keep the existing automatic assignment first. A nearby player can
  // choose to trace personally when there is no spare worker.
  const a=local(s,s.player)
  if(a&&!a.auto&&!a.inside&&!a.visiting&&!a.load&&!a.haul&&!a.errand&&!a.marker&&!a.grip&&
     !a.afterDrop&&!a.nextJob&&!a.inspecting&&a.health>=.8&&a.cooldown<=s.time&&
     ['idle','shadow','drive'].includes(a.task)&&!s.group?.members.some(m=>m.id===a.id)&&
     s.satellite?.inner!==a.id&&s.satellite?.outer!==a.id&&dist(a,o.mark)<380)return a
}
const taskKey=a=>(a.auto?'send-':'self-')+a.id

// Use the same navigation and collision rules as a direct movement order.
// Delegating to an Auto worker leaves the controlled worker alone.
function send(s,a,command,c){
  const id=s.player
  try{s.player=a.id;command(s,c)}
  finally{s.player=id}
}
function walk(s,a,command,p){
  send(s,a,command,{type:'move',...point(p)})
  a.source=-1
  a.task='trace'
  a.reason='Tracing the scent of a loaded rival'
}

function finish(s,reason,food){
  const b=s.track,m=b.mission
  const a=local(s,m.id)
  if(a?.task==='trace'){
    a.task='idle';a.path=[];a.target=null
    if(!m.direct)a.auto=true
    a.reason=a.auto?'Returning to colony work':'Awaiting orders'
  }
  b.report={time:s.time,reason,number:m.number,food:food?.id}
  delete b.mission
  b.trails=[]
}

function pursue(s,command,b){
  const m=b.mission,a=local(s,m.id)
  if(!a)return finish(s,'Lost on the trail')
  if(a.task==='flee'){
    if((a.career?.escapes||0)<=m.escapes)return finish(s,'Recalled from the trail')
    if(!m.direct)a.auto=true
    return finish(s,'Driven off by Red')
  }
  if(m.source!=null){
    const f=s.foods[m.source]
    if((a.career?.delivered||0)>m.before)return finish(s,'Delivered '+f.name+' · source taught',f)
    if(!a.load&&(a.task!=='forage'||a.source!==m.source))return finish(s,'The pickup ended',f)
    return
  }
  if(a.auto||a.task!=='trace')return finish(s,'Assignment changed')
  if(!remaining(s,m))return finish(s,'The scent faded')
  if(dist(a,a.target)>20)return
  // Never give a waypoint outside the tracking worker's own sensory range.
  const trail=b.trails.find(t=>t.worker===m.worker&&t.born===m.born)
  if(!trail)return finish(s,'The scent faded')
  while(m.index>0&&dist(a,trail.steps[m.index-1])<radius)m.index--
  const step=trail.steps[m.index]
  if(dist(a,step)>radius)return finish(s,'The trail broke')
  if(m.index||dist(a,step)>20)return walk(s,a,command,step)
  const f=s.foods.find(f=>f.seen&&f.kind===m.cargo&&dist(step,f)<45&&dist(a,f)<radius)
  if(!f||!f.amount)return finish(s,'The patch was empty')
  if(f.heavy)return finish(s,'Found '+f.name+(strong(a)?' · '+name(a.number)+' can lift alone':' · send a pair'),f)
  m.source=f.id
  m.before=a.career?.delivered||0
  send(s,a,command,{type:'food',id:f.id})
  if(!m.direct)a.auto=true
}

export function advanceContact(s,command){
  if(s.habitat!=='home'||s.over)return
  const b=s.track??={trails:[]}
  if(b.report&&s.time-b.report.time>55)delete b.report
  if(b.mission)return pursue(s,command,b)
  if(b.done)return
  if(b.offer&&!remaining(s,b.offer)){
    b.done=true
    b.trails=[]
    delete b.offer
    releaseLookout(s,b)
    return
  }
  if(b.lookout)observeExits(s,b)
  sample(s,b)
}

// Before the second worker there is nobody to delegate to. The scout can
// deliberately give up her Repeat for a carrier she can see right now.
function repeatChoice(s,o){
  if(s.issued!==1||o.witness!==s.player)return
  const a=local(s,s.player)
  if(!a?.haul||!a.auto||a.inside||a.load||a.errand||a.health<.8||a.cooldown>s.time||
    !['move','forage'].includes(a.task))return
  const carrier=s.ants.find(b=>b.id===o.worker&&b.rival&&!b.visiting&&b.visible&&!b.inside&&
    b.load===o.cargo&&dist(a,b)<380)
  if(carrier)return {a,carrier,key:'tail-repeat-'+a.id+'-'+a.haul.source+'-'+carrier.id}
}

export function contactOrder(s,arg,command){
  const b=s.track
  if(!b)return 'No trail here'
  if(arg==='dismiss'){
    b.done=true
    delete b.report
    releaseLookout(s,b)
    delete b.offer
    if(!b.mission)b.trails=[]
    return 'Workers keep their duties'
  }
  if(arg==='stop'&&b.mission&&b.mission.source==null){
    const direct=b.mission.direct
    finish(s,'Recalled from the trail')
    return direct?'Trace stopped':'Back to colony work'
  }
  const o=b.offer
  if(!o||!remaining(s,o))return 'The scent faded'
  if(arg.startsWith('tail-repeat-')){
    const choice=repeatChoice(s,o)
    if(!choice||choice.key!==arg)return 'The moment passed · orders unchanged'
    command(s,{type:'shadow',id:choice.carrier.id})
    return 'Repeat ended · following Red'
  }
  if(arg.startsWith('watch-')||arg.startsWith('tail-'))return lookoutOrder(s,b,arg,command)
  const a=candidate(s,o)
  if(!a||arg!==taskKey(a))return 'Worker busy · check the trail again'
  releaseLookout(s,b)
  b.mission={...o,id:a.id,number:a.number??a.id+1,first:o.index,escapes:a.career?.escapes||0}
  if(!a.auto)b.mission.direct=true
  b.done=true
  delete b.offer
  walk(s,a,command,o.mark)
  return b.mission.direct?'Following Red’s scent · Z to stop':label(a)+' left her job to trace Red'
}

export function contactHTML(s,panel=false){
  const b=s.track
  if(!b)return ''
  const m=b.mission,o=b.offer,r=b.report
  if(m){
    const a=local(s,m.id)
    const action=a&&a.id!==s.player?'<button data-act="watch:'+a.id+'">Follow her</button>':''
    return '<small>'+name(m.number)+' · Red trail</small><p>'+
      (m.source!=null?'Found '+s.foods[m.source].name+' · '+(a?.load?'carrying home':'collecting'):
        'Tracing '+m.cargo+' · '+remaining(s,m)+'s before scent fades')+
      '</p><div>'+action+(m.source==null?button('stop',m.direct?'Stop':'Recall'):'')+'</div>'
  }
  if(r){
    return '<small>'+name(r.number)+' · Red trail</small><p>'+r.reason+'</p><div>'+
      (!panel&&s.rooms&&r.food!=null&&s.foods[r.food]?.amount?'<button data-act="orders">See trails</button>':'')+
      button('dismiss','Close')+'</div>'
  }
  if(!o)return ''
  const choice=repeatChoice(s,o)
  if(choice)return '<small>Red carrying '+choice.carrier.load+' · in sight</small><p>'+
    label(choice.a)+' can follow her toward the nest. Close contact starts a fight.</p><div>'+
    button(choice.key,'End Repeat &amp; shadow')+button('dismiss','Keep hauling')+'</div>'
  const a=candidate(s,o)
  if(b.lookout){
    const trace=a?button(taskKey(a),a.auto?'Send '+label(a)+(a.task==='forage'?' off food':''):'Trace it myself'):''
    const view=lookoutHTML(s,b,button,trace)
    if(view)return '<small>Red '+o.cargo+' trail · '+remaining(s,o)+'s</small>'+view
  }
  const rivals=s.ants.filter(v=>v.rival&&v.visible&&!v.inside&&dist(v,o.mark)<240).length
  if(a&&!a.auto)return '<small>Red '+o.cargo+' trail · '+remaining(s,o)+'s</small><p>'+
    (a.task==='shadow'?'Stop shadowing and follow':'Follow')+' the scent back to the food? '+
    (rivals?rivals+' Red nearby. Risk of attack.':'Watch for returning rivals.')+
    '</p><div>'+button(taskKey(a),'Trace it myself')+button('dismiss','Pass')+'</div>'
  const eta=a&&Math.floor(dist(a,o.mark)/94)
  return '<small>Red '+o.cargo+' trail · '+remaining(s,o)+'s</small><p>'+
    (a?label(a)+' · '+(eta?'at least '+eta+'s away':'near the trail')+'. Leave '+
      (a.task==='forage'?'foraging':a.task==='scout'?'scouting':'standby')+
      ' to follow the scent and take a load? '+(rivals?rivals+' Red nearby. Risk of attack.':'No Red in sight at the trail.'):
      'No free worker near this trail.')+
    '</p><div>'+(a?button(taskKey(a),'Trace & take'):'')+button('dismiss','Pass')+'</div>'
}

// The open ring marks the last sighting, not the rival's current position.
// Only the portion already smelled by the investigator can be drawn.
export function drawContact(ctx,s,zoom){
  const b=s.track,o=b?.mission||b?.offer
  if(!o||o.source!=null)return
  if(b.lookout)drawExits(ctx,s,zoom)
  ctx.save()
  ctx.lineWidth=2/zoom
  ctx.strokeStyle='#ff8a69'
  ctx.setLineDash([6/zoom,5/zoom])
  ctx.beginPath()
  ctx.arc(o.mark.x,o.mark.y,(30+Math.sin(s.time*3)*3)/zoom,0,2*Math.PI)
  ctx.stroke()
  if(b.mission&&o.first>o.index){
    const trail=b.trails.find(t=>t.worker===o.worker&&t.born===o.born)
    if(trail){
      ctx.strokeStyle=o.cargo==='sugar'?'#ffe47d':'#ffb8a0'
      ctx.lineCap='round'
      ctx.setLineDash([2/zoom,7/zoom])
      ctx.lineDashOffset=-s.time*8/zoom
      ctx.beginPath()
      ctx.moveTo(o.mark.x,o.mark.y)
      for(let i=o.first;i>=o.index;i--)ctx.lineTo(trail.steps[i].x,trail.steps[i].y)
      ctx.stroke()
    }
  }
  ctx.restore()
}
