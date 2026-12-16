import {onCacheWatch,onRelay} from './relay-duty.js'
import {wave,raidClock,gateStatus} from './raids.js'
import {retryPatch,clashHTML} from './clash.js'
import {releaseShift} from './opening.js'
import {command} from './sim.js'
import {dist,point,route} from './terrain.js'

const worker=(s,id)=>s.ants.find(a=>!a.rival&&a.id===id)
const target=(s,id)=>s.ants.find(a=>a.rival&&a.visible&&!a.inside&&a.id===id)
const label=a=>'Worker '+String(a.number??a.id+1).padStart(2,'0')
const free=(s,a,standing=false)=>!a.rival&&(standing||a.id!==s.player)&&a.auto&&!a.haul&&!a.load&&!a.errand&&
  !onCacheWatch(s,a)&&a.role!=='nurse'&&a.health>.4&&a.cooldown<=s.time&&
  (['idle','scout','escort','forage','guard'].includes(a.task)||
    a.task==='tunnel'&&a.job==='exit')
const onShift=(s,a)=>s.opening?.active&&s.opening.id===a.id
const count=s=>s.groupSize||2
const active=(s,g)=>g.members.map(m=>worker(s,m.id)).filter(Boolean)
const threatened=s=>s.incursion&&s.incursion.ends>s.time
const east=(s,p)=>s.shaft&&dist(p,s.shaft)<1
const doorName=(s,p)=>east(s,p)?'east entrance':'main entrance'

function asWorker(s,a,order){
  const prior=s.player
  try{
    s.player=a.id
    command(s,order)
  }finally{
    s.player=prior
  }
}

// Restore prior labor when a direct command supersedes the squad order.
// A hand-assigned job has already replaced the old job, so leave it alone.
function release(s,m,withdraw=false){
  const a=worker(s,m.id)
  if(!a)return
  if(a.role==='guard'&&!a.reason.startsWith('Taking up '))a.role=m.role
  if(!a.auto||a.load||a.task==='flee'||a.reason.startsWith('Taking up '))return
  asWorker(s,a,{type:withdraw&&!a.inside?'retreat':'cancel'})
  a.auto=true
}

function end(s,withdraw,text){
  if(!s.group)return 'No group is deployed'
  for(const m of s.group.members)release(s,m,withdraw)
  s.group=null
  s.events.push({kind:withdraw?'alarm':'info',time:s.time,text})
  if(s.events.length>40)s.events.shift()
  s.message=text
  return text
}

// Lay patrol stations along the actual carrier line, including drawn bends.
// A nearby loaded sister takes precedence over guarding an empty stretch.
function station(path,ratio){
  const lengths=path.slice(1).map((p,i)=>dist(p,path[i]))
  let left=ratio*lengths.reduce((sum,d)=>sum+d,0)
  for(let i=0;i<lengths.length;i++){
    const d=lengths[i]
    if(d>0&&left<=d){
      const a=path[i],b=path[i+1]
      return {x:a.x+(b.x-a.x)*left/d,y:a.y+(b.y-a.y)*left/d}
    }
    left-=d
  }
  return path.at(-1)
}

function knownRoute(s,f){
  if(f.planned?.path)return f.planned.path
  if(f.taught&&f.line?.length)return [s.home,...f.line]
  return [s.home,...route(s,s.home,f)]
}

function direct(s,a,p,reason,ward){
  if(a.inside){
    if(a.task!=='tunnel'||a.job!=='exit')asWorker(s,a,{type:'move',...point(p)})
    a.auto=true
    return
  }
  if(a.task!=='escort'||!a.target||dist(p,a.target)>6){
    a.target=point(p)
    a.path=route(s,a,p)
  }
  // Ordinary escort movement and encounter resolution determine the result.
  // Keep this explicit target until the next group decision.
  Object.assign(a,{task:'escort',auto:true,role:'guard',reason,source:-1,
    escortId:ward?.id??null,refresh:s.time+2,wait:0,progress:0})
}

function danger(s,a){
  let ours=dist(a,s.home)<180?2:0
  let rivals=0
  for(const b of s.ants){
    if(b.inside||b.cooldown>s.time||dist(a,b)>=110)continue
    if(!b.rival)ours++
    else if(b.visible)rivals++
  }
  return rivals>ours||s.rival.seen&&dist(a,s.rival)<195
}

function coordinate(s,g){
  const lead=worker(s,g.lead)
  const victim=target(s,g.enemy)
  const f=s.foods[g.food]
  if(g.mode==='follow'&&!lead)return end(s,true,'Escort returning · leader lost')
  if(g.mode==='intercept'&&(!victim||victim.task==='flee'||victim.cooldown>s.time)){
    return end(s,true,'Contact broken · group returning')
  }
  if(g.mode==='intercept'&&s.rival.seen&&dist(victim,s.rival)<180){
    return end(s,true,'Group withdrew before the rival entrance')
  }
  const cargo=f?s.ants.filter(b=>!b.rival&&!b.inside&&b.source===f.id&&b.load):[]
  if(f&&!f.amount&&!cargo.length)return end(s,false,'Patch empty · guards released')
  const path=f?knownRoute(s,f):null
  const team=active(s,g)
  if(team.some(a=>!a.inside&&danger(s,a)))return end(s,true,'Group withdrew from superior numbers')
  for(const [i,a] of team.entries()){
    const angle=i*Math.PI*2/team.length+s.time*.07
    const around=p=>({x:p.x+Math.cos(angle)*44,y:p.y+Math.sin(angle)*44})
    if(g.mode==='gate'){
      direct(s,a,around(g.anchor),'Holding the '+doorName(s,g.anchor))
    }else if(g.mode==='rally'){
      direct(s,a,around(g.anchor),'Holding your rally point')
    }else if(g.mode==='follow'){
      direct(s,a,around(lead.inside||g.retry&&!g.retry.sent?s.home:lead),'Covering '+label(lead),lead)
    }else if(g.mode==='intercept'){
      direct(s,a,victim,'Intercepting a visible rival')
    }else{
      const post=station(path,.36+.57*(i+1)/team.length)
      const ward=cargo[i]
      const intruder=s.ants.find(b=>b.rival&&b.visible&&!b.inside&&b.cooldown<=s.time&&
        b.task!=='flee'&&dist(b,ward||post)<125)
      const p=intruder||(ward?around(ward):post)
      const reason=intruder?'Driving a rival off the trail':ward?'Covering '+label(ward):'Protecting the '+f.name+' route'
      direct(s,a,p,reason,ward)
    }
  }
}

// A group can be borrowed for a specific return trip. Wait for a real
// rendezvous before leaving, then release the escorts on delivery or interruption.
function retryTeam(s){
  return s.ants.filter(a=>free(s,a)&&a.health===1&&['general','carrier','guard'].includes(a.role)&&
    !onRelay(s,a)&&!onShift(s,a))
    .sort((a,b)=>dist(a,s.home)-dist(b,s.home)).slice(0,count(s))
}
function retryStep(s,g){
  const r=g.retry,a=worker(s,g.lead),team=active(s,g),f=s.foods[r.id]
  if(!a||team.length!==r.size||r.canceled||a.auto||a.id!==s.player)
    return end(s,false,'Retry canceled · escort released')
  if(r.sent){
    if(a.career?.delivered>r.delivered){
      if(s.clash?.id===a.id)s.clash.returned=true
      return end(s,false,'Load delivered · escort back on duty')
    }
    if(a.task==='flee')return end(s,true,'Driven off again · escort returning')
    if(!a.load&&a.task!=='forage')return end(s,false,'Trip ended · escort released')
    return
  }
  if(!f?.amount||(f.fell||0)!==r.fall)return end(s,false,'Patch empty · escort released')
  if(s.time-r.start>45)return end(s,false,'Missed the meeting · escort released')
  if(a.task==='flee'||dist(a,s.home)>70||a.health<1||team.some(b=>b.inside||dist(a,b)>90||b.health<1))return
  // No combat shortcut. A busy trail can still separate the two workers.
  command(s,{type:'food',id:f.id})
  r.canceled=false
  r.sent=true
}

// A deliberate order can replace another field assignment. A learned
// watch leaves specialists, personal routes and other parties alone. An
// idle worker on Auto is available even if we happen to be watching her.
function gateTeam(s,entry,standing){
  // An old escortId is a preference for the next escort job, not a
  // commitment while scouting. Outbound escorts are still in the tunnel.
  return s.ants.filter(a=>free(s,a,standing)&&(!standing||
    ['general','guard'].includes(a.role)&&!a.grip&&!a.inspecting&&
    !(a.task==='escort'&&a.escortId!=null)&&
    !a.afterDrop&&!a.nextJob&&!a.resumeWork&&!a.outbound&&
    !onRelay(s,a)&&!onShift(s,a)))
    .sort((a,b)=>dist(a,entry)-dist(b,entry))
}

export function standDown(s,raid){
  if(s.group?.mode==='gate'&&s.group.wave===wave(raid))
    end(s,false,'Raid over · sisters released to their usual duties')
}

export function groupOrder(s,action,raid,standing=false){
  if(s.over||typeof action!=='string')return 'Group unavailable'
  if(action==='dismiss')return end(s,false,'Released to colony work')
  if(action==='retreat')return end(s,true,'Group retreating to the entrance')
  if(/^size-(1|2|4)$/.test(action)){
    s.groupSize=Number(action.slice(5))
    return 'Next order · up to '+count(s)+' sisters'
  }
  if(/^watch-(0|1|2|4)$/.test(action)){
    if(!s.gateWatch)return 'Hold a threatened entrance first'
    const size=Number(action.slice(6))
    s.gateWatch.size=size
    if(raid)s.gateWatch.last=wave(raid)
    return size?'Future raids · call up to '+size+' on the first warning':'Future raids · wait for your orders'
  }
  const retry=action==='retry'
  if(retry)action='follow'
  if(!/^(follow|rally|gate|defend-\d+|intercept-\d+)$/.test(action))return 'Choose a group order'
  const [mode,raw]=action.split('-'),id=Number(raw)
  const lead=worker(s,s.player)
  if(!lead)return 'Select a worker first'
  const g={mode,lead:lead.id,members:[],anchor:point(lead.inside?s.home:lead),elapsed:0}
  if(mode==='gate'){
    if(!raid&&!threatened(s))return 'No entrance is under attack'
    g.anchor=point(s.incursion?.entry||s.shaft||s.home)
    if(raid)g.wave=wave(raid)
    if(s.incursion)g.ends=s.incursion.ends
  }
  if(mode==='intercept'){
    const enemy=target(s,id)
    if(!enemy)return 'The rival is out of sight'
    if(s.rival.seen&&dist(enemy,s.rival)<180)return 'Too close to the rival entrance'
    g.enemy=id
    g.anchor=point(enemy)
  }
  if(mode==='defend'){
    const f=s.foods[id]
    if(!f?.seen||!f.amount)return 'Find a productive patch first'
    g.food=id
    g.anchor=point(f)
  }
  const guards=retry?retryTeam(s):null
  if(retry){
    const f=retryPatch(s,lead)
    if(!f||s.group||s.incursion)return 'The crossing has changed'
    if(!guards.length)return 'Wait for a free escort'
    g.anchor=point(s.home)
    g.retry={start:s.time,id:f.id,fall:f.fell||0,delivered:lead.career?.delivered||0,size:guards.length}
    lead.auto=false
    if(onCacheWatch(s,lead))delete s.satellite.guard
  }
  const available=guards||gateTeam(s,g.anchor,standing)
  if(!available.length)return 'Need a free sister · release a worker or let her finish hauling'
  if(s.group)end(s,false,'Changing group orders')
  for(const a of available.slice(0,standing?s.gateWatch.size:count(s))){
    releaseShift(s,a,'Joined a field party')
    g.members.push({id:a.id,role:a.role})
    a.role='guard'
    a.source=-1
    if(a.inside){
      // Come up the actual threatened shaft, including when the selected
      // worker is in the field on the far side of the map.
      asWorker(s,a,mode==='gate'?{type:east(s,g.anchor)?'east':'exit'}:{type:'move',...g.anchor})
      a.auto=true
    }
  }
  s.group=g
  if(g.wave){
    s.gateWatch??={size:0}
    s.gateWatch.last=g.wave
  }
  coordinate(s,g)
  return s.group?g.members.length+' assigned · '+description(s,g):s.message
}

export function stepGroup(s,dt=1/30,raid){
  if(s.over)return
  const g=s.group
  if(!g){
    if(raid&&s.gateWatch?.size&&s.gateWatch.last!==wave(raid)){
      const note=groupOrder(s,'gate',raid,true)
      if(s.group){
        s.message='First warning · '+note
        s.events.push({kind:'alarm',time:s.time,text:s.message})
        if(s.events.length>40)s.events.shift()
      }
    }
    return
  }
  if(g.mode==='gate'){
    if(g.wave){
      if(!raid||g.wave!==wave(raid))return end(s,false,'Raid called off · sisters released')
      // A new east shaft can open between the warning and actual contact.
      const entry=s.incursion?.entry||s.shaft||s.home
      if(dist(entry,g.anchor)>1){g.anchor=point(entry);g.elapsed=1}
    }else if(!s.incursion||s.incursion.ends!==g.ends||s.time>=g.ends)
      return end(s,false,'Raid over · sisters released to their usual duties')
  }
  g.members=g.members.filter(m=>{
    const a=worker(s,m.id)
    if(!a)return false
    const emerging=g.mode==='gate'&&a.task==='idle'&&!a.inside
    if(!a.auto||a.role!=='guard'||a.reason.startsWith('Taking up ')||
      a.load||(!emerging&&!['tunnel','escort','move','flee'].includes(a.task))){
      if(a.role==='guard'&&!a.reason.startsWith('Taking up '))a.role=m.role
      return false
    }
    return true
  })
  if(g.retry){
    retryStep(s,g)
    if(!s.group)return
  }
  if(!g.members.length)return end(s,false,'No remaining group members')
  if(active(s,g).some(a=>a.task==='flee'))return end(s,true,'Contact broken · covering the retreat')
  g.elapsed+=dt
  // A tunnel exit can finish directly on a rally point. Take over the
  // temporary walk immediately, before arrival hands the ant back to AI.
  if(g.elapsed>=.3||active(s,g).some(a=>a.task==='move'||a.task==='idle')){
    g.elapsed=0
    coordinate(s,g)
  }
}

function description(s,g){
  if(g.retry)return g.retry.sent?'Escorting one trip to '+s.foods[g.retry.id].name:'Regrouping at home for '+s.foods[g.retry.id].name
  if(g.mode==='gate')return doorName(s,g.anchor)+' · '+gateStatus(s)
  if(g.mode==='rally')return 'Holding the rally point'
  if(g.mode==='intercept')return 'Intercepting a rival'
  if(g.mode==='defend')return 'Guarding the '+s.foods[g.food].name+' line'
  const lead=worker(s,g.lead)
  return lead?'Following '+label(lead):'Regrouping'
}

export function groupHTML(s,raid){
  const lead=worker(s,s.player)
  if(!lead||s.over)return '<p>No group available</p>'
  const freeCount=s.ants.filter(a=>free(s,a)).length
  const g=s.group
  const button=(id,text,disabled=false,selected=false)=>
    '<button data-act="group:'+id+'" '+(selected?'class="active" ':'')+(disabled?'disabled':'')+'>'+text+'</button>'
  const team=g?'<section><b>'+description(s,g)+'</b><p>'+active(s,g).map(label).join(' · ')+'</p><div>'+
    button('retreat','Fall back')+button('dismiss','Release to work')+'</div></section>':''
  const patrols=s.foods.filter(f=>f.seen&&f.amount).map(f=>button('defend-'+f.id,(f.id+1)+' · '+f.name+' · '+f.amount+' left · '+Math.round(dist(f,s.home)/100)+' strides',!freeCount)).join('')
  const enemies=s.ants.filter(b=>b.rival&&b.visible&&!b.inside)
    .map(b=>button('intercept-'+b.id,'Intercept '+(b.emigrating?b.emigrating+' escort':b.load?'carrier':'scout')+' · '+Math.round(dist(b,lead)/100)+' strides',!freeCount)).join('')
  let alarm=''
  if(raid||threatened(s)){
    const entry=s.incursion?.entry||s.shaft||s.home
    const timing=raid?raidClock(s,raid):Math.ceil(s.incursion.ends-s.time)+'s left'
    const waiting=gateTeam(s,entry,false).slice(0,count(s))
    const cost=waiting.map(a=>label(a)+(onRelay(s,a)?' leaves the fruit relay':a.task==='forage'&&s.foods[a.source]?.seen?' leaves '+s.foods[a.source].name:'')).join(' · ')
    alarm='<section><small>'+(s.incursion?'RAID':'RED APPROACHING')+' · '+doorName(s,entry).toUpperCase()+' · '+timing+'</small>'+
      (g?.mode==='gate'?'<p>The party returns to work after the raid.</p>':
      '<p>'+(east(s,entry)?'The east shaft lacks the main entrance’s protection. ':'')+
      (cost?cost+'. Back to work after the raid.':'No free sisters. Wait for a delivery or guard the entrance yourself.')+'</p>'+
      '<button class="primary" data-act="group:gate" '+(!waiting.length?'disabled':'')+'>Hold threatened entrance</button>')+'</section>'
  }
  const size=s.gateWatch?.size
  const repeat=s.gateWatch?'<section><small>ON THE NEXT RAID</small><p>'+(size?
    'First warning calls up to '+size+' free General or Guard workers here. Other parties keep their orders.':
    'Repeat this defense here, even while away. Each watch takes workers off their usual jobs.')+
    '</p><div>'+[0,1,2,4].map(n=>button('watch-'+n,n?'Call '+n:'Ask me',false,size===n)).join('')+'</div></section>':''
  const posted=s.satellite?.guard!=null&&worker(s,s.satellite.guard)
  const reserve=posted?'<p>'+label(posted)+' has the cache watch. Release her in Orders to join a party.</p>':''
  return '<div class="group-panel">'+alarm+team+repeat+reserve+clashHTML(s,lead,s.clash?retryTeam(s):[])+'<p>'+freeCount+' available for orders. Each committed worker leaves her usual job. A new order replaces the last one.</p>'+
    '<small>GROUP SIZE</small><div>'+[1,2,4].map(n=>button('size-'+n,n+'',false,count(s)===n)).join('')+'</div>'+
    '<div>'+button('follow','Escort '+label(lead),!freeCount)+button('rally','Hold here',!freeCount)+'</div>'+
    '<p>Hold here protects your current position. An escort follows you, then guards the entrance while you are below.</p>'+
    '<small>VISIBLE RIVALS</small><div>'+(enemies||'No rival in sight.')+'</div>'+
    '<small>TRAIL DEFENSE</small><div>'+(patrols||'Discover food to post guards.')+'</div>'+
    '<p>Contact starts a fight. Nearby allies count. Your group breaks off if outnumbered, if a sister flees or if it nears a known enemy nest.</p></div>'
}

export function drawGroup(ctx,s,zoom){
  const g=s.group
  if(!g)return
  ctx.save()
  ctx.lineWidth=2/zoom
  ctx.strokeStyle='#81ddec'
  ctx.setLineDash([6/zoom,4/zoom])
  const ring=(p,r)=>{
    ctx.beginPath()
    ctx.arc(p.x,p.y,r,0,Math.PI*2)
    ctx.stroke()
  }
  if(g.mode==='rally'||g.mode==='gate')ring(g.anchor,110)
  if(g.mode==='defend'){
    ctx.beginPath()
    for(const p of knownRoute(s,s.foods[g.food]))ctx.lineTo(p.x,p.y)
    ctx.stroke()
  }
  for(const a of active(s,g))if(!a.inside)ring(a,30)
  ctx.restore()
}
