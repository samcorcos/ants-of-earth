import {digTime} from './tunnels.js'
import {ageInfo} from './cohorts.js'
import {available,freeSpaces,readiness} from './migration.js'
import {migrationTime} from './shoreline.js'
import {links} from './supply.js'

// Risk, not certainty. Working above ground shortens the life estimate.
// New eggs and hungry larvae cannot become replacement workers immediately.
function deadline(n){
  if(n.owner!=='us'||!n.sim||n.sim.over||n.sim.incoming)return
  const s=n.sim
  const crew=s.ants.filter(a=>!a.rival&&!a.visiting)
  if(!crew.length||crew.length>3)return
  const clocks=crew.map(a=>ageInfo(s,a))
  const late=Math.max(...clocks.map(c=>c.late))
  const early=Math.max(...clocks.map(c=>c.early))
  // When a meal is still needed, surface the local aging signal remotely.
  // Waiting for six sheltered minutes could leave just 225s on field duty.
  if(late>360&&(!s.larvae||s.protein||!clocks.every(c=>c.elder)))return
  const pupa=Math.ceil(Math.min(...s.brood.map(b=>b.stage==='pupa'?240*(1-b.progress):
    b.stage==='growing'?240+45*(1-b.progress):Infinity)))
  if(pupa+5<=early)return
  return {early,late,pupa,crew}
}
// A lower bound from this convoy only. Walking to the nursery, a second
// meal or a shortage of fungal food can all make the real wait longer.
export function mealWindow(n,eta){
  const risk=deadline(n)
  if(!risk||Number.isFinite(risk.pupa))return ''
  const best=eta+6+240
  const timing=best>risk.late?'Too late to replace the last worker. Move an adult now.':
    best>=risk.early?'Field duty may leave a gap. Move an adult as backup.':'Send now to allow time for nursing.'
  return ' A new worker needs at least '+best+'s ('+eta+'s travel + 6s feeding + 240s pupation). '+timing
}
function candidates(w,n){
  const choices=[]
  for(const a of w.nodes){
    if(a===n||a.owner!=='us'||!a.sim||a.sim.over||!links.some(pair=>pair.includes(a.id)&&pair.includes(n.id)))continue
    if(readiness(a,n,1))continue
    for(const worker of available(a.sim)){
      const eta=migrationTime(a,n,worker.role)
      const life=ageInfo(a.sim,worker).early-eta
      if(life>360)choices.push({a,worker,life,eta})
    }
  }
  return choices.sort((x,y)=>y.life-x.life||x.eta-y.eta)
}
export function lastShift(w,n,full){
  if(!w.unlocked)return
  const risk=deadline(n)
  if(!risk)return
  const {early,late,pupa,crew}=risk,s=n.sim
  const room=freeSpaces(s)>0&&s.rooms>0
  const digging=crew.some(a=>a.task==='dig'||(['home','tunnel'].includes(a.task)&&a.job==='dig')||a.afterDrop?.type==='dig')
  const alert={kind:'age',id:n.id,title:'Last shift · '+n.name,priority:0.4,
    status:(room?'Room for relief':digging?'Digging for relief':'No room for relief')+' · '+early+'–'+late+'s left',
    detail:'Field duty shortens the last '+(crew.length===1?'worker’s life. ':'workers’ lives. ')+
      (Number.isFinite(pupa)?'Next sister in about '+pupa+'s.':'No pupae.'),
    actions:'<button data-act="visit:'+n.id+'">Visit nest</button>'}
  if(!full)return alert
  const inbound=w.trips?.find(t=>t.to===n.id&&t.kind==='supply'&&t.cargo==='protein'&&!t.interrupted)
  if(inbound&&s.larvae&&!s.protein){
    const eta=Math.ceil(inbound.duration*(1-inbound.progress))
    alert.detail+=' Protein on the way.'+mealWindow(n,eta)
  }
  if(!room){
    if(digging)alert.detail+=' Open Alerts when the chamber is ready to bring in a sister.'
    else if(s.rooms<4&&s.sugar>0){
      alert.detail+=' Dig for '+digTime(s)+'s plus travel. Reopen Alerts to move in a younger sister.'
      alert.actions+='<button data-act="digRoom:'+n.id+'">Lead the dig · 1 sugar</button>'
    }else alert.detail+=s.rooms>=4?'All chambers are open. Check for a vacancy soon.':'Send sugar so a sister can dig.'
    return alert
  }
  const option=candidates(w,n)[0]
  if(!option){alert.detail+=' No neighboring nest has a younger worker free to move.';return alert}
  const {a,worker,life,eta}=option
  alert.detail+=' Worker '+worker.number+' has about '+Math.floor(life/60)+' minutes or more left after travel. Moving her permanently costs '+a.name+' one worker and one sugar.'
  alert.actions+='<button data-act="lastShift:'+n.id+':'+a.id+':'+worker.id+'">Send #'+worker.number+' from '+a.name+' · '+eta+'s</button>'
  return alert
}
export function reliefOrigin(w,n,pick){
  if(!deadline(n)||!pick)return
  return candidates(w,n).find(({a,worker})=>a.id===pick.from&&worker.id===pick.id)?.a
}

// A completed habitat can still lose its last generation. Keep the
// journal and the next available action on the same clock as Alerts.
export function lastShiftGoal(w,n){
  if(!w.unlocked)return
  const alert=lastShift(w,n)
  if(!alert)return
  const s=n.sim,count=s.ants.filter(a=>!a.rival&&!a.visiting).length
  const hunger=s.larvae&&!s.protein?s.larvae+(s.larvae===1?' larva':' larvae')+' · no protein. ':''
  return [count===1?'Last worker aging':count+' workers aging',hunger+alert.status+'.','distress']
}
