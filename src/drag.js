// A single rigid fragment has one path. Two workers take opposite grips
// and must both reach the nest before anyone can cut it into portions.
import {onRelay} from './relay-duty.js'
import {dist,point,route,exposed} from './terrain.js'
const radius=29
const paths=new WeakMap()
function wideBoard(s){
  if(!paths.has(s.obstacles))paths.set(s.obstacles,{obstacles:s.obstacles.map(o=>({...o,r:o.r+radius}))})
  return paths.get(s.obstacles)
}
const living=(s,id)=>s.ants.find(a=>!a.rival&&!a.visiting&&a.id===id)
// A beetle order can include its own arrivals. A worker waiting at another
// patch, on a first assigned trip, or committed to a specialist job stays put.
const approaching=(a,id)=>a.source===id&&(a.task==='waiting'||a.task==='forage'||a.task==='tunnel'&&a.outbound?.job==='forage')
const promised=(s,a)=>!a.rival&&!a.visiting&&a.number===2&&s.firstTrip&&!s.firstTrip.blocked&&!a.career?.delivered&&approaching(a,s.firstTrip.source)
const candidate=(s,a,id=null)=>!a.rival&&!a.visiting&&!a.marker&&
  (a.auto||id!=null&&a.id===s.player&&(a.task==='idle'||approaching(a,id)))&&
  !promised(s,a)&&!a.haul&&!a.errand&&!a.load&&!a.nextJob&&!a.afterDrop&&!a.inspecting&&
  a.health>=.8&&a.cooldown<=s.time&&['general','carrier'].includes(a.role)&&
  (id!=null&&approaching(a,id)||['idle','scout','forage'].includes(a.task)&&!(a.task==='forage'&&s.foods[a.source]?.heavy))&&
  !s.group?.members.some(m=>m.id===a.id)&&!onRelay(s,a)&&
  !(s.opening?.active&&s.opening.id===a.id)
const enabled=s=>!s.over&&s.habitat==='home'&&s.mode==='oak'&&s.lineage?.species==='trail'
function volunteers(s,f){
  const rank=a=>approaching(a,f.id)?(a.id===s.player?0:1):a.auto?2:3
  const team=s.ants.filter(a=>candidate(s,a,f.id))
    .sort((a,b)=>rank(a)-rank(b)||dist(a.inside?s.home:a,f)-dist(b.inside?s.home:b,f)||a.id-b.id).slice(0,2)
  if(team[1]?.id===s.player&&!team[1].auto)team.reverse()
  return team
}
function unavailable(s){
  return s.ants.some(a=>promised(s,a))?'Worker 02 is on her first trip. Try after delivery.':
    'Needs two free workers. Use General or Carrier on Auto, or join them at the beetle.'
}
export function teamReady(s,a){
  const f=s.foods[a.source]
  return enabled(s)&&!s.searchNest&&!s.drag&&!s.scrap&&!s.fragment&&f?.seen&&f.heavy&&f.amount>=3&&
    candidate(s,a,f.id)&&s.ants.some(b=>b!==a&&candidate(s,b,f.id))&&!!build(s,f)
}
const bearing=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
function grip(h,i){
  const side=i?radius:-radius
  return {x:h.x-Math.sin(h.angle)*side,y:h.y+Math.cos(h.angle)*side}
}
function build(s,f){
  // Inflate obstacles for the grips as well as the shared load.
  const board=wideBoard(s)
  const path=route(board,f,s.home)
  if(!path.length||dist(path.at(-1),s.home)>1)return
  return {...point(f),source:f.id,path,angle:bearing(f,path[0]),step:'meet',start:s.time}
}
function release(a){
  delete a.grip
  if(a.task==='tunnel'&&a.outbound?.job==='move'){
    // Keep walked and tunnel position, so a new order starts right here.
    a.outbound=null
    a.task='idle'
  }
  if(['idle','drag','move'].includes(a.task)){
    a.path=[]
    a.target=null
    a.task='idle'
    a.reason='Released from the beetle'
  }
  a.wait=0
  a.auto=true
}
function stop(s,text){
  const h=s.drag
  for(const id of h.ids){
    const a=living(s,id)
    if(a?.grip)release(a)
  }
  s.lastDrag={at:s.time,text,source:h.source}
  delete s.drag
  return text
}
export function dropGrip(s){
  const h=s.drag
  if(h.step!=='meet'){
    const {x,y,angle,path,source}=h
    s.fragment={x,y,angle,path,source,until:s.time+45}
  }
  return stop(s,s.fragment?'Grip lost · piece left in the yard':'Team recalled · nothing removed')
}
export function dragOrder(s,key,surface,harvest){
  if(!enabled(s))return 'Choose the home pavement nest'
  if(key==='cancel'&&s.drag)return dropGrip(s)
  if(typeof key!=='string')return 'Choose a beetle'
  if(s.drag||s.scrap)return 'Finish the current piece first'
  if(s.searchNest)return 'Finish moving first'
  const rescue=key==='rescue'&&s.fragment&&s.time<s.fragment.until
  if(s.fragment&&!rescue)return 'Recover the loose piece first'
  const cut=String(key).startsWith('cut-')
  const f=rescue?s.fragment:s.foods[cut?key.slice(4):key]
  if(!rescue&&(!f?.seen||!f.heavy||f.amount<3))return 'Find a beetle with three portions'
  const team=volunteers(s,rescue?s.foods[f.source]:f)
  if(team.length<2)return unavailable(s)
  if(cut){
    delete s.lastDrag
    for(const a of team)if(!approaching(a,f.id))harvest(s,a,f,'Cutting a portion with a sister')
    return 'Workers '+team.map(a=>a.number).join(' and ')+' heading out for separate portions'
  }
  const h=rescue?{...f,step:'meet',recover:true,start:s.time}:build(s,f)
  if(!h)return 'No wide path to the main entrance'
  delete s.lastDrag
  s.drag={...h,ids:team.map(a=>a.id)}
  for(const [i,a] of team.entries()){
    a.grip=true
    a.auto=false
    surface(s,a,grip(h,i),'move','Meeting at the beetle')
  }
  return 'Workers '+team.map(a=>a.number).join(' and ')+' out for one large piece'
}
function portion(s,a,id,nest){
  a.source=id
  a.load='protein'
  a.pairedAt=s.tick
  a.markedTrip=false
  a.crumbs=[]
  nest(s,a)
}
export function takeScrap(s,a,nest,surface){
  if(!candidate(s,a)||s.scrap.worker!=null&&s.scrap.worker!==a.id)return false
  s.scrap.worker=a.id
  if(a.inside||dist(a,s.home)>12)surface(s,a,s.home,'move','Fetching the third portion')
  else{
    if(s.lastDrag)s.lastDrag.text='All three portions collected from the entrance'
    portion(s,a,s.scrap.source,nest)
    delete s.scrap
  }
  return true
}
export function scrapStep(s){
  const g=s.scrap,a=living(s,g.worker)
  if(s.time>=g.until){
    if(s.lastDrag)s.lastDrag.text='Third portion spoiled at the entrance'
    delete s.scrap
    return
  }
  if(!a||!a.auto||a.load||!['move','idle','tunnel'].includes(a.task))delete g.worker
}
export function dragStep(s,dt,nest,notify){
  const h=s.drag,pair=h.ids.map(id=>living(s,id)),f=s.foods[h.source]
  if(s.time-h.start>210||pair.some(a=>!a?.grip||a.auto||a.load||a.cooldown>s.time||
      !['idle','move','tunnel','drag'].includes(a.task)))return notify(s,dropGrip(s))
  if(h.step==='meet'){
    if(h.recover&&!s.fragment)return notify(s,stop(s,'Piece scavenged before the team arrived'))
    if(!h.recover&&f.amount<3)return notify(s,stop(s,'Too little beetle left · team released'))
    if(!pair.every((a,i)=>a.task==='idle'&&!a.inside&&dist(a,grip(h,i))<1))return
    if(h.recover)delete s.fragment
    else f.amount-=3
    if(!f.amount&&s.focus===f.id)s.focus=-1
    for(const a of pair){a.task='drag';a.reason='Pulling one piece together'}
    h.step=h.path.length?'pull':'cut'
    if(h.step==='cut')h.at=s.time
    notify(s,'Two grips · three portions moving')
  }
  if(h.step==='cut'){
    if(s.time-h.at<3)return
    stop(s,'Cut at the gate · one portion left for a porter')
    s.scrap={source:h.source,until:s.time+60}
    for(const a of pair)portion(s,a,f.id,nest)
    return notify(s,'Two workers unloading · a third portion waits at the entrance')
  }
  const target=h.path[0],d=dist(h,target),theta=bearing(h,target)
  const turn=Math.atan2(Math.sin(theta-h.angle),Math.cos(theta-h.angle))
  const delta=Math.min(Math.abs(turn),dt*1.55)*Math.sign(turn)
  h.angle+=delta
  if(Math.abs(turn)<=.001){
    const stride=dt*38*(exposed(h.x,h.y)?1-.65*s.heat:1)
    if(stride>=d){
      Object.assign(h,point(target))
      h.path.shift()
      if(!h.path.length){
        h.step='cut'
        h.at=s.time
        for(const a of pair)a.reason='Cutting the piece at the gate'
      }
    }else{
      h.x+=Math.cos(theta)*stride
      h.y+=Math.sin(theta)*stride
    }
  }
  for(const [i,a] of pair.entries()){
    Object.assign(a,grip(h,i))
    a.angle=bearing(a,h)
  }
}

export function pullHTML(s,button){
  if(!enabled(s))return ''
  const h=s.drag
  if(h){
    const phase=h.step==='meet'?'Meeting at the grips':h.step==='pull'?'Pulling three portions':'Cutting at the entrance'
    return '<div class="list"><span><b>'+phase+'</b><span class="detail">Taking control lets go of the piece.</span></span>'+
      button('watch:'+h.ids[0],'Watch pair')+button('drag:cancel',h.step==='meet'?'Recall':'Let go')+'</div>'
  }
  if(s.scrap)return '<p>Third portion at the main entrance · needs a free carrier on Auto within '+Math.ceil(s.scrap.until-s.time)+'s.</p>'
  if(s.fragment)return '<div class="list"><span><b>Recover the beetle</b><span class="detail">Both grips needed in '+Math.ceil(s.fragment.until-s.time)+'s.</span></span>'+button('drag:rescue','Send two')+'</div>'
  if(s.searchNest||s.ants.filter(a=>!a.rival&&!a.visiting).length<2)return ''
  const lead=living(s,s.player)
  const here=lead&&s.foods[lead.source]?.heavy&&approaching(lead,lead.source)
  const options=s.foods.filter(f=>f.seen&&f.heavy&&f.amount>=3)
    .sort((a,b)=>Number(b.id===lead?.source)-Number(a.id===lead?.source)).map(f=>{
    const h=build(s,f)
    if(!h)return ''
    let seconds=3,p=h,hot=false
    for(const q of h.path){
      const n=Math.max(1,Math.ceil(dist(p,q)/20))
      for(let i=0;i<n;i++){
        const sun=exposed(p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n)
        hot||=sun&&s.heat>.4
        seconds+=dist(p,q)/n/38/(sun?1-.65*s.heat:1)
      }
      p=q
    }
    const team=volunteers(s,f)
    const note=team.length<2?'':team.some(a=>!a.auto)?'You + #'+Number(team[1].number)+' · Pull returns both to Auto':
      'Workers '+team.map(a=>Number(a.number)).join(' + ')
    return '<div class="list"><span><b>Beetle #'+(f.id+1)+'</b> · '+f.amount+' left<span class="detail">~'+Math.ceil(seconds)+'s back to main gate'+(hot?' · hot':'')+
      '<br>'+(note||unavailable(s))+'</span></span>'+
      (note?button('drag:cut-'+f.id,'Cut two')+button('drag:'+f.id,'Pull three'):'')+'</div>'
  }).join('')
  const last=!s.scrap&&s.lastDrag&&s.time-s.lastDrag.at<90?'<p>'+String(s.lastDrag.text).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</p>':''
  if(!options)return last
  return last+'<details id="beetle"'+(here?' open':'')+'><summary>Carry a beetle together · '+s.larvae+' larvae · '+s.protein+' protein</summary>'+
    options+'<p>Cut two for a quick meal. Pull three to save a trip if another larva needs food. A team ignores marked trails and needs a wide path.</p>'+
    '<span class="detail">Longhorn crazy ants can fit through gaps their load cannot. Here the team divides the piece at the door. A lost grip leaves 45s to recover it.</span></details>'
}

export function drawPiece(c,s,z){
  const h=s.fragment||(s.drag?.step!=='meet'&&s.drag)
  if(!h&&!s.scrap)return
  const p=h||s.home
  c.save()
  c.translate(p.x,p.y)
  if(h){
    c.rotate(h.angle)
    c.fillStyle='#743221'
    c.strokeStyle='#381e16'
    c.lineWidth=2
    c.beginPath();c.ellipse(0,0,17,11,0,0,Math.PI*2);c.fill();c.stroke()
    c.fillStyle='#fed597'
    for(const x of [-9,0,9]){
      c.beginPath();c.ellipse(x,0,3.8,7,0,0,Math.PI*2);c.fill()
    }
    c.rotate(-h.angle)
  }else{
    c.fillStyle='#fed597'
    c.beginPath();c.ellipse(0,0,7,5,0,0,Math.PI*2);c.fill()
  }
  if(s.scrap||s.fragment){
    c.scale(1/z,1/z)
    c.fillStyle='#1a231ae0';c.fillRect(-61,18,122,20)
    c.fillStyle='#ffdfa7';c.textAlign='center';c.font='bold 12px system-ui'
    c.fillText((s.scrap?'Gate portion':'Recover')+' · '+Math.ceil((s.scrap||s.fragment).until-s.time)+'s',0,32)
  }
  c.restore()
}
