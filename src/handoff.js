// The first new worker runs on ordinary colony AI. Observe her actual route
// and individual work record without steering either ant or moving the camera.
import { drawAnt,drawFood } from './art.js'
import { drawNest,nestTargets } from './nest.js'
import { drawYard } from './yard.js'
import { entrance } from './tunnels.js'
import { sugarPerLoad } from './economy.js'
import { icon } from './icons.js'
import {emptySearch} from './search.js'
import {repeatBlock} from './haul.js'
import {stoppedLesson} from './first-reserve.js'

export function beginHandoff(s,event){
  if(event.number!==2 || (s.habitat && s.habitat!=='home') || !s.history || s.history.handoff)return false
  const a=s.ants.find(b=>b.id===event.id&&!b.rival)
  if(!a?.auto||s.player===a.id)return false
  s.history.handoff={id:a.id,start:s.time}
  return true
}

let ui
function createCard(){
  const card=document.createElement('aside')
  card.id='handoff'
  card.hidden=true
  card.className='glass'
  card.setAttribute('aria-label','Worker 02')
  card.innerHTML=`<div><small></small><button aria-label="Dismiss worker view" title="Dismiss">${icon('close')}</button></div>
    <canvas width="448" height="192" aria-label="Live view of Worker 02"></canvas>
    <p role="status"></p>
    <div><button data-act="dig" title="Go underground and spend one sugar digging a chamber">Dig · −1 ${icon('sugar')}</button>
    <button class="h-watch">Follow her</button></div>`
  const [dismiss,dig,watch]=card.querySelectorAll('button')
  dismiss.onclick=()=>{
    ui.record.dismissed=true
    card.remove()
  }
  const canvas=card.querySelector('canvas')
  return {card,canvas,ctx:canvas.getContext('2d',{alpha:false}),watch,dig,
    label:card.querySelector('small'),message:card.querySelector('p')}
}

// Use the existing yard and cutaway caches, with a different camera around her.
// The exit target gives the exact transform used by the full-size nest view.
function film(ctx,s,a){
  ctx.setTransform(1,0,0,1,0,0)
  ctx.fillStyle='#21160e'
  ctx.fillRect(0,0,448,192)
  ctx.save()
  ctx.translate(224,96)
  if(a.inside){
    const w=innerWidth,h=innerHeight
    const exit=nestTargets(s,w,h).find(t=>t.type==='exit')
    const k=exit.r/40
    ctx.scale(2.1/k,2.1/k)
    ctx.translate(-exit.cx-(a.ux-entrance.x)*k,-exit.cy-(a.uy-entrance.y)*k)
    drawNest(ctx,s,w,h,s.time,null,true)
  }else{
    ctx.scale(2.1,2.1)
    ctx.translate(-a.x,-a.y)
    drawYard(ctx,s,true,true)
    for(const f of s.foods)if(f.seen&&Math.hypot(a.x-f.x,a.y-f.y)<195)drawFood(ctx,f,s.time)
    for(const b of s.ants){
      if(b===a||b.inside||(b.rival&&!b.visible)||Math.hypot(a.x-b.x,a.y-b.y)>155)continue
      drawAnt(ctx,b,s.time,b,s.lineage?.species)
    }
    drawAnt(ctx,a,s.time,a,s.lineage?.species)
  }
  ctx.restore()
  const shade=ctx.createRadialGradient(224,96,52,224,96,238)
  shade.addColorStop(0,'#0000')
  shade.addColorStop(1,'#070b06a0')
  ctx.fillStyle=shade
  ctx.fillRect(0,0,448,192)
  ctx.strokeStyle='#ffea99da'
  ctx.lineWidth=2
  ctx.beginPath();ctx.arc(224,96,60,0,2*Math.PI);ctx.stroke()
}

export function handoffMessage(s,a,record){
  if(!a)return 'Your sister died before she could return.'
  const errand=s.firstTrip
  const stopped=stoppedLesson(s,a)
  const unavailable=errand?.blocked==='finishing a meal'?'Worker 01 kept the nursery stop.':
    errand?.blocked?errand.name+' · '+errand.blocked+'.':stopped
  const loop=errand?.repeat&&a.haul?.source===errand.source
  const patch=loop&&s.foods[errand.source]
  const nursing=a.task==='feed'||a.task==='tunnel'&&a.job==='feed'
  const empty=!a.load&&a.task==='home'&&a.job==='enter'
  const blocked=loop&&repeatBlock(s,a,patch)
  if(unavailable&&a.career?.fed&&!a.career.delivered)
    return unavailable+' She fed a larva from the pantry.'
  if(a.career?.firstTrip){
    const r=a.career.firstTrip
    const why=errand?.blocked?'First trail unavailable. ':errand&&errand.source!==r.source?(stopped||'Changed trails.')+' ':''
    const actor=r.manual?'You ':'She '
    const food=(r.packed?'packed ':'stored ')+r.units+' '+r.load+' from the '+r.patch
    if(nursing)return why+actor+food+'. She’s feeding a larva.'
    if(loop&&a.haul.meals&&a.career.fed)return why+actor+food+' and fed a larva. She can repeat both.'
    if(loop&&errand.source===r.source&&!a.haul.nurseTrip&&!a.haul.feedOnce&&!empty&&!blocked)
      return why+actor+food+'. She’ll repeat while you explore.'
    return why+actor+food+(a.career.fed?' and fed a larva.':'.')
  }
  if(a.career?.delivered){
    const haul=record.load==='sugar'?sugarPerLoad+' sugar':record.load==='protein'?'1 protein':'her first load'
    const source=record.patch?' from the '+record.patch:''
    if(a.career.fed)return 'She stored '+haul+source+' and fed a larva.'
    return 'She stored '+haul+source+'.'
  }
  if(a.task==='flee')return 'She’s retreating. Scout a safer trail while she recovers.'
  if(a.task==='scout'&&a.reason===emptySearch)
    return (unavailable?unavailable+' ':'')+'She’s checking a sweet scent by the nest.'
  if(errand?.blocked==='no sugar left'&&a.auto){
    if(a.load==='sugar')return unavailable+' She’s bringing sugar back.'
    if(a.task==='forage'&&s.foods[a.source]?.seen&&s.foods[a.source].kind==='sugar')
      return unavailable+' She’s trying '+s.foods[a.source].name+' for sugar.'
  }
  if(errand?.blocked)return unavailable+' She’s following colony priorities.'
  if(stopped&&a.auto&&['move','idle'].includes(a.task))return stopped+' She’ll look for another job.'
  if(loop){
    if(empty)return a.reason+'. She’s returning empty.'
    if(!a.load&&blocked)return blocked+'. She’ll look for another job.'
    if(a.haul.meals&&!nursing)return a.load?'She’ll check the nursery after unloading.':'She’ll collect protein and feed a hungry larva on her return.'
    if(!a.load&&patch?.amount===1)return errand.name+' #'+(errand.source+1)+' has one load left. She’s going for it.'
    if(!nursing&&!blocked)
      return 'She’s repeating the '+errand.name.toLowerCase()+' run. You can scout for a new patch or dig.'
  }
  const player=s.ants.find(b=>b.id===s.player)
  const digging=player?.task==='dig'||player?.task==='tunnel'&&player.job==='dig'
  const needSugar=s.sugar===0 && a.load!=='sugar' && player?.load!=='sugar'
  if(a.load&&s.border&&a.source===s.border.food&&s.border.ours?.number===1)
    return 'She followed Worker 01’s plum trail. Three marks can open an early flight.'
  if(a.load){
    if(a.inside)return 'She’s taking '+a.load+' to the pantry.'
    const ending=needSugar?'. Find sugar now.':digging?' while you dig.':'. You can keep exploring.'
    return 'She’s bringing '+a.load+' home'+ending
  }
  if(nursing)return 'She’s feeding the brood. You can bring in the next meal.'
  if(a.task==='waiting')return 'She needs another worker to lift this beetle.'
  if(a.task==='forage'){
    const f=s.foods[a.source]
    if(f?.seen&&f.heavy)return player?.task==='waiting'&&player.source===f.id?'She’s coming to meet you at the beetle.':'She’s heading for the beetle. It takes two to lift.'
    if(f?.seen&&errand?.source===f.id)return 'She’s following your '+f.name.toLowerCase()+' trail. Follow her or keep exploring.'
    if(f?.seen)return (f.taught?'She’s using the ':'She’s heading for the ')+f.name.toLowerCase()+(f.taught?' trail.':'.')+' You’re free to scout.'
  }
  if(a.career?.fed)return 'She fed a larva. Now she’s looking for the next job.'
  if(a.task==='scout'){
    if(needSugar)return 'She’s scouting. The pantry is empty. Look for a sweet scent.'
    return digging?'She’s scouting for food while you dig.':'She’s scouting for food. You can dig or explore elsewhere.'
  }
  return a.reason==='Awaiting orders'||a.task==='idle'?'Your first sister has emerged. She’ll choose her own work.':a.reason
}

function write(el,text){
  if(el.textContent!==text)el.textContent=text
}

export function drawHandoff(s,hidden=false){
  const record=s.history?.handoff
  if(hidden||!record||record.dismissed){
    ui?.card.remove()
    return
  }
  ui??=createCard()
  if(ui.record!==record){
    ui.record=record
    ui.end=0
    ui.last=-Infinity
    ui.watch.dataset.act='watch:'+record.id
  }
  const a=s.ants.find(b=>b.id===record.id)
  const nursed=(s.firstTrip?.blocked||stoppedLesson(s,a))&&a?.career?.fed&&!a.career.delivered
  // Show what the first handoff actually paid for. The carrier can
  // still be walking toward the nursery when the pantry credits her.
  const feeding=a?.haul?.meals&&(a.task==='feed'||a.task==='tunnel'&&a.job==='feed')
  const done=!a || !!a.career?.delivered&&!feeding || !!nursed
  const watching=a?.id===s.player
  const now=performance.now()
  if(done&&!ui.end)ui.end=now+13000
  if((ui.end&&now>ui.end)||(!done&&s.time-record.start>100)){
    record.dismissed=true
    ui.card.remove()
    return
  }
  if(a?.load&&!done && (a.load!==record.load || a.source!==record.source)){
    record.source=a.source
    record.load=a.load
    record.patch=s.foods[a.source]?.name?.toLowerCase()
  }
  if(watching&&!done){
    ui.card.remove()
    return
  }
  if(!ui.card.isConnected)document.getElementById('shade').before(ui.card)
  ui.card.hidden=false
  const player=s.ants.find(b=>b.id===s.player)
  ui.canvas.hidden=done
  ui.watch.hidden=watching||!a
  // A teacher can still be on her last walk or unloading at the pantry.
  // Dig uses the usual after-delivery queue and never discards her cargo.
  const passed=s.firstTrip?.repeat&&a?.haul?.source===s.firstTrip.source&&player?.number===1
  const free=player?.task==='idle'&&!player.inside&&!player.load
  const finishing=passed&&!player.haul&&!player.afterDrop&&(
    player.task==='forage'||player.task==='scout'||player.task==='idle'||
    player.load&&player.job==='deposit'||player.task==='deposit')
  ui.dig.hidden=done||!(free||finishing)||s.sugar<1||s.rooms>=4
  write(ui.label,!a?'SISTER 02 · LOST':nursed?'SISTER 02 · FIRST MEAL':done?'SISTER 02 · FIRST DELIVERY':'SISTER 02 · LIVE')
  write(ui.message,handoffMessage(s,a,record))
  if(!done && now-ui.last>=40){
    film(ui.ctx,s,a)
    ui.last=now
  }
}
