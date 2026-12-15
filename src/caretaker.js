// Independent branches have their own pantry and natural worker AI. A keeper
// occasionally sends one free generalist on a specific job, or pays for local
// protection. It never controls kin through the player's active nest.
import {chamberStatus} from './staffing.js'
import {command} from './sim.js'
import {searchTarget} from './search.js'
import {ecologyOrder} from './ecology.js'
import {seasonForecast,seasonOrder} from './seasons-long.js'
import {pantryTime,reserveTarget,normalReserve} from './economy.js'
import {beach} from './locality.js'
import {dist} from './terrain.js'

const residents=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const workerName=a=>'Worker '+String(a.number).padStart(2,'0')
const doing=(a,job)=>a.afterDrop?.type===job||a.task===job||(['home','tunnel'].includes(a.task)&&a.job===job)
const standing=n=>n.owner==='us'&&n.delegated==='standing'
const free=(s,a)=>a.auto&&!a.haul&&a.role==='general'&&!a.load&&!a.errand&&!a.afterDrop&&a.health>=.8&&
  a.id!==s.satellite?.outer&&a.id!==s.satellite?.inner&&
  !s.group?.members.some(m=>m.id===a.id)&&!(s.opening?.active&&s.opening.id===a.id)&&
  (a.task==='idle'||a.task==='scout'||a.task==='forage'&&!s.foods[a.source]?.heavy)

function dispatch(s,a,task){
  // Use the normal path, capacity, payment and handling timers. A one-off
  // order chooses no new permanent role and returns to Auto on completion.
  command({...s,player:a.id},task)
  a.auto=true
}

function restoreReserve(s,c){
  if(c.stocking&&s.reserve===32)delete s.reserve
  c.stocking=false
}
export function endCaretaking(n){
  const s=n.sim,c=s?.care
  if(!c?.active)return
  restoreReserve(s,c)
  c.active=false
  c.outcome=changes(s,c)
}

function begin(s,time){
  return {active:true,start:time,delivered:s.stats.delivered,fed:s.stats.fed,rooms:s.rooms,
    losses:s.stats.lost,history:[],priority:'Checking the pantry'}
}

function weather(w,n,s,team,f){
  // Don't commit scarce stores to weather protection when workers already
  // need food. Apply the new floor only to newly delegated player nests.
  const affordable=cost=>!standing(n)||pantryTime({...s,sugar:s.sugar-cost},team.length)>=50
  if(f?.level===2&&f.startsIn<=600&&f.peakIn&&!f.prepared&&s.sugar>=16&&s.protein>=3&&affordable(8)){
    seasonOrder({time:w.time,climateStart:w.climateStart,nodes:[{...n,owner:'us'}]},'prepare',n.id)
    if(s.climateShelter===f.start)return 'Sheltered the plum before '+f.event+' · spent 8 sugar and 2 protein'
  }
  const e=s.ecology
  if(!e)return
  const t=e.age%150
  if(n.id==='forest'&&n.owner==='kin'&&e.loss>0&&!e.policy&&!e.ventChoice&&team.length>=3&&s.sugar>=6){
    e.policy=true
    return 'Mold spoiled protein · a spare worker will vent during blooms'
  }
  if(n.id==='creek'&&t>=82&&t<100&&!e.secured&&s.sugar>=6&&affordable(2)&&ecologyOrder(s,'levee'))
    return 'Raised a dam for the lower pantry · spent 2 sugar'
  if(n.id==='house'&&t>=65&&t<110&&e.exposure>=76&&s.sugar>=6&&affordable(2)&&ecologyOrder(s,'hide'))
    return 'Masked a strong kitchen scent · spent 2 sugar'
  if(n.id==='coast'&&t>=75&&t<90&&!e.secured&&s.sugar>=8&&affordable(3)&&
    team.some(a=>!a.inside&&a.load&&beach(a))&&ecologyOrder(s,'wall'))
    return 'Sheltered a beach carrier before high tide · spent 3 sugar'
}

// One local order given on landing, separate from ongoing management.
// Keep the founding colony, older saves and player-chosen care untouched.
function firstChamber(w,n,s,log){
  if(n.owner!=='us'||!s||s.over||s.rooms||s.buildTo||n.delegated){
    delete n.firstRoom
    return
  }
  const team=residents(s)
  if(s.focus>=0||s.sugar<8||team.length<2||team.length+s.brood.length<s.capacity||
      team.some(a=>doing(a,'dig')))return
  const f=w.climateStart==null?null:seasonForecast(w,n)
  if(f?.level===2&&f.startsIn<=600&&f.peakLeft>0)return
  const helper=team.find(a=>a.task==='idle'&&free(s,a))
  if(!helper)return
  dispatch(s,helper,{type:'dig'})
  if(doing(helper,'dig'))log(w,n.name+' · '+workerName(helper)+' started the first chamber · nursery full',n.id)
}

export function caretakerStep(w,n,log,enabled=n.owner==='kin'||n.owner==='us'&&n.delegated){
  const s=n.sim
  if(n.firstRoom)firstChamber(w,n,s,log)
  if(!enabled||!s||s.over||(w.active===n.id&&!standing(n)))return endCaretaking(n)
  const time=Math.round(w.time)
  if(!s.care?.active)s.care={...begin(s,time),delegated:n.owner==='us',standing:standing(n)}
  const c=s.care
  if(time<c.next)return
  c.next=time+9
  const team=residents(s)
  const fuel=pantryTime(s,team.length)
  function note(text,important=false){
    c.priority=text.split(' · ')[0]
    c.history.unshift({time,text})
    c.history.length=Math.min(c.history.length,6)
    // Avoid drowning the campaign log in routine work across many nests.
    if(important&&(c.lastReport==null||time-c.lastReport>=240)){
      c.lastReport=time
      log(w,n.name+' · '+text,n.id)
    }
  }

  // The owner chose a specific food line. Leave its workers and food alone.
  if(standing(n)&&s.focus>=0){
    c.priority='Waiting for Balance · you chose a food source'
    return
  }
  const forecast=w.climateStart==null?null:seasonForecast(w,n)
  const action=weather(w,n,s,team,forecast)
  if(action)return note(action,true)

  const severe=forecast?.level===2&&forecast.startsIn<=600&&forecast.peakLeft>0
  const demand=(severe||team.length>=7)&&normalReserve(team.length)<32
  // Only increase the implicit workforce target. An explicit 12 or 32 remains a
  // standing order, including after reunification.
  if(demand&&s.reserve==null){
    s.reserve=32;c.stocking=true
    note('Raised the target to 32 sugar · '+(severe?'weather warning':'a larger workforce'))
  }else if(!demand&&c.stocking){
    restoreReserve(s,c)
    note('Returned to the usual sugar target · demand eased')
  }

  if(s.focus>=0){
    c.priority='Keeping the assigned food trail'
    return
  }
  const spare=team.filter(a=>free(s,a))
  const helper=spare.find(a=>a.task==='idle')||spare.find(a=>a.task==='scout')||spare[0]
  const inbound=team.some(a=>a.load==='sugar'||a.task==='forage'&&s.foods[a.source]?.kind==='sugar')
  const shortage=fuel<50||s.sugar<=2
  if(!helper){
    c.priority=shortage?'Low sugar · waiting for a free generalist':'Workers committed to existing jobs'
    return
  }

  // Remote quantities in local recruitment modes are intentionally stale.
  // Leave the carriers in charge of interpreting those scent reports.
  const local=s.recruit&&s.recruit.mode!=='classic'
  const fruit=s.foods.filter(f=>f.kind==='sugar'&&f.seen&&!(f.alarm>s.time)&&
    (local?f.taught:f.amount>0))
  if(shortage&&!inbound&&!local&&fruit.length){
    const source=fruit.sort((a,b)=>dist(a,helper)-dist(b,helper))[0]
    dispatch(s,helper,{type:'food',id:source.id})
    return note(workerName(helper)+' diverted to '+source.name+' · '+s.sugar+' sugar left',true)
  }
  if(!shortage&&s.larvae&&s.protein&&!team.some(a=>doing(a,'feed')||a.role==='nurse'&&a.auto&&!a.haul)){
    dispatch(s,helper,{type:'feed'})
    return note(workerName(helper)+' called to feed a larva')
  }
  if(!shortage&&!severe&&team.length>=2&&s.rooms<2&&!s.buildTo&&
    s.sugar>=8&&team.length+s.brood.length>=s.capacity&&!team.some(a=>doing(a,'dig'))){
    dispatch(s,helper,{type:'dig'})
    return note(workerName(helper)+' started a chamber · nursery full',true)
  }
  if(fruit.length<2&&team.length>=2&&(!fruit.length||!shortage)&&
      (!c.searchAt||time>=c.searchAt)&&!team.some(a=>a.role==='scout'&&a.auto&&!a.haul)){
    // One scouting leg, then return to general duties. The ordinary search
    // heuristic uses sniffing range, remembered bearings and surveyed ground.
    const policy=s.searchPolicy??(s.lineage?.search==='return'?'return':'fan')
    const probe=searchTarget({...s,searchPolicy:policy},helper,'sugar')
    if(probe){
      dispatch(s,helper,{type:'move',...probe.point})
      c.searchAt=time+75
      return note(workerName(helper)+' scouting for fruit · '+probe.why,!fruit.length)
    }
  }
  c.priority=shortage?'Waiting for a returning carrier':c.stocking?'Building a sugar reserve':'Balancing stores and brood'
}

function changes(s,c){
  return (s.stats.delivered-c.delivered)+' loads · '+(s.stats.fed-c.fed)+' fed · '+
    (s.rooms-c.rooms)+' chambers added · '+(s.stats.lost-c.losses)+' deaths'
}

export function caretakerHTML(w,n){
  const s=n.sim,c=s?.care
  if(!c)return n.owner==='kin'?'<p class="detail">Independent workers are checking their stores.</p>':''
  const items=c.history.map(e=>'<li>'+clock(e.time)+' · '+escape(e.text)+'</li>').join('')
  const summary=c.standing?(c.active?'Delegated care':'Last delegated period'):c.delegated?(c.active?'While you are away':'Last time away'):
    c.active?'Independent decisions':'Last independent period'
  return '<section class="habitat"><small>'+summary+'</small>'+
    (c.active?'<b>'+escape(c.priority)+'</b><p class="detail">'+clock(pantryTime(s,residents(s).length))+
      ' of sugar at current staffing · target '+reserveTarget(s)+'</p>':'')+
    '<details><summary>Since '+clock(c.start)+' · '+(c.outcome||changes(s,c))+'</summary>'+
    (items?'<ul>'+items+'</ul>':'<p>Workers kept their existing duties.</p>')+'</details></section>'
}

export function firstRoomHTML(n,manual=''){
  const s=n.sim
  if(s.rooms)return ''
  if((n.firstRoom||manual)&&(s.buildTo||residents(s).some(a=>doing(a,'dig'))))
    return '<p class="detail">'+chamberStatus(s)+'</p>'
  if(!n.firstRoom)return manual
  return '<p class="detail">First chamber on Auto · an idle General digs for 1 sugar at full capacity with 2 workers and 8 sugar. Send colony or severe weather pauses this.</p>'+
    '<button data-act="manualRoom:'+n.id+'">Leave the first chamber to me</button>'
}

export function delegateHTML(w,n){
  if(!w.unlocked||n.owner!=='us'||!n.sim||n.sim.over)return ''
  const legacy=n.delegated===true
  const status=legacy?(n.id===w.active?'on standby':'while away'):n.delegated?'delegated':'your orders'
  const scope=legacy?'Older order · works only while away. Stop and delegate again for continuous care.':
    'Care continues during visits. Send colony pauses new care orders. Restore balance to resume them.'
  return '<section class="habitat"><small>Nest care · '+status+'</small>'+firstRoomHTML(n)+
    '<p class="detail">'+scope+' Free workers on Auto can feed larvae, dig the first two chambers and spend food on weather protection. You direct flights and shipments.</p>'+
    '<button data-act="delegate:'+n.id+'">'+(n.delegated?'Stop delegated care':'Delegate care')+'</button></section>'
}
