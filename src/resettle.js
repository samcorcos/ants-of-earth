// A game adaptation of site encounters in Temnothorax, not a measured
// pavement ant threshold. Each scout must be at the same shelter at once.
import {planRoute} from './trail.js'
import {dist,point,route,exposed} from './terrain.js'

const resident=a=>!a.rival&&!a.visiting
const at=(a,p)=>!a.inside&&a.task==='idle'&&dist(a,p)<18
const workers=s=>s.ants.filter(resident)
const clear=(s,a)=>resident(a)&&a.auto&&a.health>=.8&&!a.load&&!a.haul&&!a.errand&&
  !a.afterDrop&&!a.nextJob&&!a.outbound&&a.cooldown<=s.time&&['idle','scout'].includes(a.task)&&
  !s.group?.members.some(m=>m.id===a.id)&&!(s.opening?.active&&s.opening.id===a.id)&&!a.marker
const candidates=[
  {name:'Plum hollow',x:527,y:1270},
  {name:'North crack',x:1020,y:505},
  {name:'Stone lip',x:1670,y:1010},
  {name:'South root',x:1610,y:1810}
]
const open=s=>s.habitat==='home'&&s.mode==='oak'&&s.lineage?.species==='trail'&&!s.over
const leg=(s,a,b)=>{
  const path=route(s,a,b)
  return path.reduce((sum,p,i)=>sum+dist(p,i?path[i-1]:a),0)
}
export function shelters(s){
  if(!open(s))return []
  return candidates.map((p,id)=>{
    if(dist(p,s.home)<200||s.obstacles.some(o=>dist(o,p)<o.r+45)||exposed(p.x,p.y))return
    // A known patch is a landmark. A depleted patch is still a place.
    const f=s.foods.filter(f=>f.seen).sort((a,b)=>dist(p,a)-dist(p,b))[0]
    if(!f||dist(p,f)>500||dist(p,f)<90)return
    return {...p,id,near:f.id,cost:Math.ceil(leg(s,s.home,p)/70)}
  }).filter(Boolean)
}
const disabled=s=>s.drag||s.scrap||s.fragment?'Finish the beetle haul first':s.incursion?'Defend the nest first':s.satellite?'Close the fruit relay first':
  s.shaft||workers(s).some(a=>a.task==='shaft'||a.job==='shaft'&&['home','tunnel'].includes(a.task))?'The second shaft anchors this nest':
  s.sugar<8?'Store eight sugar':s.brood.length>2?'Wait until at most two young need carrying':
  s.pledge?.washout?'Finish marking the freight route':''
const crew=(s,h)=>workers(s).filter(a=>h.ids.includes(a.id)&&a.inspecting)
const release=a=>{
  delete a.inspecting
  a.auto=true
  a.wait=0
  if(a.task==='move'){
    a.task='idle'
    a.target=null
    a.path=[]
  }else if(a.task==='tunnel'&&a.outbound?.job==='move'){
    a.outbound=null
  }
  if(a.task==='idle')a.reason='Released from nest search'
}
function stop(s,message){
  for(const a of workers(s))if(a.inspecting)release(a)
  s.lastSearch={message,at:s.time,goal:s.searchNest.goal}
  delete s.searchNest
  return message
}
export function searchOrder(s,key,surface){
  if(!open(s))return
  const h=s.searchNest
  if(key==='cancel'&&h&&h.step!=='escort')return stop(s,'Keeping the old entrance')
  if(h)return 'The inspectors are already out'
  const goal=shelters(s).find(p=>String(p.id)===key)
  if(!goal)return 'Choose a known shelter'
  if(workers(s).length<5)return 'Raise five workers first'
  if(disabled(s))return disabled(s)
  const pair=workers(s).filter(a=>clear(s,a)&&a.id!==s.player)
    .sort((a,b)=>Number(b.inside)-Number(a.inside)||a.id-b.id).slice(0,3)
  if(pair.length<3)return 'Need three free sisters on Auto'
  s.searchNest={goal,ids:pair.map(a=>a.id),step:'inspect',start:s.time,atSite:0}
  for(const a of pair){
    a.auto=false
    a.inspecting='inspect'
    surface(s,a,goal,'move','Inspecting '+goal.name)
  }
  return 'Inspectors '+pair.map(a=>'#'+a.number).join(', ')+' out'
}
export function searchStep(s,surface,notify){
  const h=s.searchNest
  const finish=message=>notify(s,stop(s,message))
  const crewNow=crew(s,h)
  const {goal}=h
  if(s.over||s.incursion||s.satellite||s.shaft||s.time-h.start>150||s.brood.length>2||
    crewNow.length<3||crewNow.some(a=>a.auto||a.load||a.cooldown>s.time||
      !['idle','move','tunnel'].includes(a.task)))return finish('Nest move abandoned · escorts needed')
  if(h.step==='inspect'){
    h.atSite=crewNow.filter(a=>at(a,goal)).length
    if(h.atSite<3){delete h.since;return}
    h.since??=s.time
    if(s.time-h.since<4)return
    h.step='return'
    for(const a of crewNow)surface(s,a,s.home,'move','Returning for the queen and brood')
    notify(s,'Three scouts met · returning to move the colony')
  }else if(h.step==='return'){
    if(!crewNow.every(a=>at(a,s.home)))return
    if(s.sugar<8)return finish('Nest move stopped · eight sugar needed')
    s.sugar-=8
    h.step='escort'
    for(const [i,id] of h.ids.entries()){
      const a=crewNow.find(a=>a.id===id)
      a.inspecting=!i?'queen':i<=s.brood.length?'brood':'guide'
      surface(s,a,goal,'move',!i?'Guiding the queen':i<=s.brood.length?'Moving the brood':'Leading the move')
    }
    notify(s,'Queen leaving · eight sugar spent')
  }else{
    if(!crewNow.every(a=>at(a,goal)))return
    // Workers still inside must exit through the old door before its
    // position changes. Never teleport a returning worker or count a load.
    const inside=workers(s).filter(a=>a.inside)
    for(const a of inside)if(a.task==='idle')surface(s,a,goal,'move','Moving to '+goal.name)
    if(inside.length)return
    const origin=point(s.home)
    s.home=point(goal)
    s.relocated={origin,at:s.time,goal,crew:crewNow.map(a=>a.number)}
    for(const f of s.foods){delete f.line;delete f.planned}
    for(const a of workers(s)){
      if(a.task==='flee')surface(s,a,s.home,'flee','Recovering at '+goal.name)
      if(a.task==='home'){
        const job=a.job
        surface(s,a,s.home,'home','Bringing supplies to '+goal.name)
        a.job=job
      }
      a.crumbs=[]
      a.markedTrip=false
    }
    finish('Queen settled at '+goal.name+' · redraw trails in Orders')
  }
}

export function interruptSearch(s,notify){
  notify(s,stop(s,'Taking control recalled the escorts · keeping the old nest'))
}
function commute(s,goal){
  const nearby={...s,home:goal}
  return ['sugar','protein'].map(kind=>{
    const best=s.foods.filter(f=>f.seen&&f.amount&&f.kind===kind)
      .map(f=>({f,seconds:planRoute(nearby,f).seconds})).sort((a,b)=>a.seconds-b.seconds)[0]
    if(!best)return 'No known '+kind
    return best.f.name+' #'+(best.f.id+1)+' · '+best.f.amount+' left · ~'+planRoute(s,best.f).seconds+' → '+best.seconds+'s'
  }).join('<br>')
}
export function searchHTML(s,button){
  if(!open(s))return ''
  const h=s.searchNest
  if(h){
    const phase=h.step==='escort'?'Queen on the move · 8 sugar spent':h.step==='return'?'Returning for queen and brood':
      h.atSite+'/3 together · '+(h.since?Math.ceil(4+s.searchNest.since-s.time)+'s remaining':'need four seconds')
    return '<div class="list"><span><b>'+h.goal.name+' · '+phase+'</b><span class="detail">Taking over recalls the group. Sugar spent on departure is lost.</span></span>'+
      button('watch:'+h.ids[0],'Follow scout')+(h.step==='escort'?'':button('resettle:cancel','Recall'))+'</div>'
  }
  const last=s.lastSearch&&s.time-s.lastSearch.at<120?'<p>'+s.lastSearch.message+'</p>':''
  if(workers(s).length<5||s.shaft)return last
  const choices=shelters(s)
  if(!choices.length)return last
  const wait=disabled(s)|| (workers(s).filter(a=>a.id!==s.player&&clear(s,a)).length<3?'Need three idle or scouting sisters on Auto':'')
  return last+'<details><summary>Move nest · '+(s.relocated?.goal?.name||'Under the oak')+'</summary>'+
    '<p>Three scouts must meet at a shelter for four seconds. They return for queen and brood. Spend 8 sugar on departure and redraw trails after settling. Stores and rooms carry over.</p>'+
    '<p>Inspired by nest choice in Temnothorax ants. Frequent encounters trigger transport. Our pavement ants borrow that rule.</p>'+
    '<p>Direct round trips now → after moving, at current heat. A Scout can find another patch before the closest one runs out.</p>'+
    (wait?'<p>'+wait+'</p>':'')+choices.map(g=>'<div class="list"><span><b>'+g.name+'</b> · ~'+(3*g.cost+4)+'s to move<span class="detail">'+commute(s,g)+'</span></span>'+
      (wait?'':button('resettle:'+g.id,'Inspect '+g.name))+'</div>').join('')+'</details>'
}
export function drawShelter(c,s,z){
  const h=s.searchNest
  c.save()
  c.translate(h.goal.x,h.goal.y)
  c.lineWidth=2/z
  c.strokeStyle='#74e7ca'
  c.beginPath();c.arc(0,0,46,0,2*Math.PI);c.stroke()
  c.scale(1/z,1/z)
  c.textAlign='center'
  c.font='bold 13px system-ui'
  const label=h.goal.name+(h.step==='inspect'?' · '+h.atSite+'/3':'')
  const w=c.measureText(label).width+18
  c.fillStyle='#152923e6'
  c.fillRect(-w/2,-46*z-28,w,22)
  c.fillStyle='#bcfff0'
  c.fillText(label,0,-46*z-12)
  c.restore()
}
export function drawEscort(c,s,a,drawAnt,spot){
  const i=s.searchNest.ids.indexOf(a.id)
  const sin=Math.sin(a.angle),cos=Math.cos(a.angle)
  if(a.inspecting==='queen'){
    drawAnt(c,{id:-78,x:spot.x-47*cos,y:spot.y-47*sin,angle:a.angle,queen:true,moving:a.moving,species:s.lineage.species},s.time)
  }else if(i){
    const side=i===1?-34:34
    spot={...spot,x:spot.x-24*cos-side*sin,y:spot.y-24*sin+side*cos}
  }
  c.save()
  c.translate(spot.x,spot.y);c.rotate(a.angle)
  c.strokeStyle=a.inspecting==='queen'?'#ffe694':'#74e7ca'
  c.lineWidth=3
  c.beginPath();c.arc(0,0,33,0,2*Math.PI);c.stroke()
  if(a.inspecting==='brood'){
    c.beginPath();c.ellipse(25,0,11,5,0,0,Math.PI*2)
    c.fillStyle='#ffefc9';c.fill()
  }
  c.restore()
  return spot
}
