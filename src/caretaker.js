// Independent branches have their own pantry and natural worker AI. A keeper
// occasionally sends one free generalist on a specific job, or pays for local
// protection. It never controls kin through the player's active nest.
import {chamberStatus,onRelay} from './staffing.js'
import {mismatch} from './culture.js'
import {timeLeft} from './trip-time.js'
import {releaseQueen} from './queens.js'
import {gardenDuty} from './garden-labor.js'
import {fungalMeals} from './tips.js'
import {command} from './sim.js'
import {deliveredReport} from './recruit.js'
import {searchTarget} from './search.js'
import {hidingJam} from './kitchen.js'
import {ecologyOrder} from './ecology.js'
import {seasonForecast,seasonOrder} from './seasons-long.js'
import {grainRelief,millOnce,sugarBeforeLoss,ticksToLoss} from './grain-relief.js'
import {failedStop} from './shipment.js'
import {pantryTime,reserveTarget,normalReserve,lowSugarTime,sugarCarriers,sugarStatus} from './economy.js'
import {beach} from './locality.js'
import {dist} from './terrain.js'

const residents=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
const review=9
const scoutInterval=75
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const workerName=a=>'Worker '+String(a.number).padStart(2,'0')
const doing=(a,job)=>a.afterDrop?.type===job||a.task===job||(['home','tunnel'].includes(a.task)&&a.job===job)
const standing=n=>n.owner==='us'&&n.delegated==='standing'
const whole=w=>Math.floor(w.time+1e-6)
const ordinary=(s,a,role='general')=>a.auto&&!a.haul&&a.role===role&&!a.load&&!a.errand&&!a.afterDrop&&
  !onRelay(s,a)&&
  !s.group?.members.some(m=>m.id===a.id)&&!(s.opening?.active&&s.opening.id===a.id)&&
  (a.task==='idle'||a.task==='scout'||a.task==='forage'&&!s.foods[a.source]?.heavy)
const free=(s,a,role)=>a.health>=.8&&ordinary(s,a,role)

function dispatch(s,a,task){
  // Use the normal path, capacity, payment and handling timers. A one-off
  // order chooses no new permanent role and returns to Auto on completion.
  command({...s,player:a.id},task)
  a.auto=true
}

function restoreReserve(s,c){
  if(c.stocking&&s.reserve===32)delete s.reserve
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

// Switching control during the same nine-second review should not
// reschedule a paid order. An explicit reserve order clears stocking.
function resumes(c,time,delegated,standingOrder){
  return c?.active===false&&c.delegated===delegated&&c.standing===standingOrder&&
    Number.isInteger(c.next)&&c.next>time&&c.next<=time+review
}
export function resumeCaretaking(w,n){
  const s=n.sim,c=s?.care,time=whole(w)
  if(!resumes(c,time,n.owner==='us',standing(n)))return
  // Keep earlier reports only if work done during the break could not
  // be mistaken for a delivery, meal, new room or death under care.
  if(c.outcome!==changes(s,c))Object.assign(c,begin(s,time))
  c.active=true
  delete c.outcome
  if(c.stocking){
    if(s.reserve==null)s.reserve=32
    else c.stocking=false
  }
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
  const helper=team.find(a=>a.task==='idle'&&free(s,a)&&!gardenDuty(s,a))
  if(!helper)return
  dispatch(s,helper,{type:'dig'})
  if(doing(helper,'dig'))log(w,n.name+' · '+workerName(helper)+' started the first chamber · nursery full',n.id)
}

// An independent daughter can inherit a whole workforce posted to an
// ordinary bed that cannot grow. Preserve a viable crop and ongoing jobs.
function stalledGarden(s,team){
  if(s.lineage?.species!=='fungus'||!team.length||team.some(a=>a.role!=='nurse'))return
  const e=s.lineage.economy
  if(!e||e.deep)return
  if(!e.garden)return 'the garden needs leaves'
  if(team.length===1&&mismatch(s))return 'one Nurse can only tend moisture here'
}

// At the last two reviews before a loss, give a visible load or damp
// shelf one more chance. A local worker's travel time is uncertain
// until she is unloading.
function emergencyMill(w,n){
  const s=n.sim
  const g=grainRelief(s)
  if(!g?.risk||g.thin||g.loss>2*review)return
  // Trust only a dispatched, connected sugar party addressed to this
  // branch. A protein trade going the other way cannot feed her.
  if(w.trips?.some(t=>t.kinEndpoint===n.id&&t.to===n.id&&!t.interrupted&&
    t.cargo!=='protein'&&['reunite','exchange','supply'].includes(t.kind)&&
    t.route?.length&&!failedStop(w,t)&&sugarBeforeLoss(s,t)))return
  const incoming=sugarCarriers(s)
  if(g.loss>review&&(incoming.length||s.lineage.economy.tray))return
  if(incoming.some(a=>a.task==='deposit'&&sugarBeforeLoss(s,a)))return
  return millOnce(s,g.key)
}

export function releaseAdvice(w,n){
  if(n.owner!=='us')return ''
  return releaseCare(w,n)+releaseQueen(w,n)
}
function releaseCare(w,n){
  const s=n.sim
  if(s.lineage?.species==='seed'){
    const g=grainRelief(s)
    if(!g?.risk)return ''
    const tray=s.lineage.economy.tray
    // A first review follows local growth at the next whole second.
    // Returning to the same kin before their next check keeps it due.
    const time=Math.floor(w.tick/30)
    const check=resumes(s.care,time,false,false)?s.care.next:time+1
    const late=check*30-w.tick>=ticksToLoss(s)
    const advice=g.thin?'Upkeep can take the last dry seed immediately. '+
      (tray?'In Lineage, Return seeds then Mill now before release. Setup sugar stays spent.':'Check incoming sugar before release.'):
      late?'The first check could be too late. Mill now before release.':
      s.focus>=0?'The chosen trail pauses nest care. Mill now or restore Balance before release.':
      'Independent kin may mill '+g.amount+' dry seeds before heat. They keep Weather reserve.'
    return '<p class="alarm">Without food a worker could be lost in '+g.loss+'s. '+advice+'</p>'
  }
  if(s.lineage?.species!=='fungus')return ''
  const trip=w.trips.find(t=>t.kind==='move'&&t.to===n.id&&t.destSeed===s.seed)
  if(trip){
    return '<p class="alarm">Workers still crossing cannot settle after independence. Wait about '+timeLeft(trip)+'s for this party to arrive.</p>'
  }
  const reason=stalledGarden(s,residents(s))
  if(!reason||s.focus>=0)return ''
  const offer=s.lineage.economy.garden?(s.rooms?'Send a Nurse':'Dig a chamber and send a Nurse')+' before release to grow this crop. ':''
  return '<p>'+offer+'After independence an idle Nurse can switch to General because '+reason+'.</p>'
}

export function caretakerStep(w,n,log,enabled=n.owner==='kin'||n.owner==='us'&&n.delegated){
  const s=n.sim
  if(n.firstRoom)firstChamber(w,n,s,log)
  if(!enabled||!s||s.over||(w.active===n.id&&!standing(n)))return endCaretaking(n)
  const time=Math.round(w.time)
  if(!s.care?.active)resumeCaretaking(w,n)
  if(!s.care?.active){
    const searchAt=s.care?.searchAt
    s.care={...begin(s,time),delegated:n.owner==='us',standing:standing(n)}
    // One scouting leg per interval even across a change in policy.
    if(Number.isInteger(searchAt)&&searchAt>time&&searchAt<=time+scoutInterval)s.care.searchAt=searchAt
  }
  const c=s.care
  if(time<c.next)return
  c.next=time+review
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
    c.stocking=false
    note('Returned to the usual sugar target · demand eased')
  }

  if(s.focus>=0){
    c.priority='Keeping the assigned food trail'
    return
  }
  if(n.owner==='kin'){
    const milled=emergencyMill(w,n)
    if(milled)return note('Milled '+milled.amount+' dry seed'+(milled.amount===1?'':'s')+
      ' to avoid a loss · '+milled.left+' left in Weather reserve',true)
    const why=stalledGarden(s,team)
    const grower=why&&team.find(a=>a.inside&&a.task==='idle'&&!a.grip&&free(s,a,'nurse'))
    if(grower){
      command(s,{type:'role',role:'general',id:grower.id})
      if(grower.role==='general')return note(workerName(grower)+' became a General · '+why,true)
    }
  }
  // An emergency grower is physically at the garden even while her
  // movement task is idle. Leave that shift intact for ordinary orders.
  const candidates=team.filter(a=>free(s,a))
  const grower=candidates.find(a=>gardenDuty(s,a))
  const spare=grower?candidates.filter(a=>!gardenDuty(s,a)):candidates
  const helper=spare.find(a=>a.task==='idle')||spare.find(a=>a.task==='scout')||spare[0]
  const inbound=team.some(a=>a.load==='sugar'||a.task==='forage'&&s.foods[a.source]?.kind==='sugar')
  const shortage=fuel<50||s.sugar<=2
  if(!helper&&!grower){
    c.priority=shortage?'Low sugar · waiting for a free generalist':'Workers committed to existing jobs'
    return
  }

  // Remote quantities in local recruitment modes are intentionally stale.
  // Leave the carriers in charge of interpreting those scent reports.
  const local=s.recruit&&s.recruit.mode!=='classic'
  const fruit=s.foods.filter(f=>f.kind==='sugar'&&f.seen&&!(f.alarm>s.time)&&
    !(f.id===0&&hidingJam(s))&&
    (local?f.taught:f.amount>0))
  if(shortage&&!inbound&&!local&&fruit.length){
    const runner=helper||grower
    const source=fruit.sort((a,b)=>dist(a,runner)-dist(b,runner))[0]
    dispatch(s,runner,{type:'food',id:source.id})
    return note(workerName(runner)+' diverted to '+source.name+' · '+s.sugar+' sugar left',true)
  }
  if(!helper){
    c.priority=workerName(grower)+' tending an emergency crop'
    return
  }
  if(!shortage&&s.larvae&&s.protein&&fungalMeals(s)&&!team.some(a=>doing(a,'feed')||a.role==='nurse'&&a.auto&&!a.haul)){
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
      c.searchAt=time+scoutInterval
      return note(workerName(helper)+' scouting for fruit · '+probe.why,!fruit.length)
    }
  }
  c.priority=shortage?'Checking sugar routes':c.stocking?'Building a sugar reserve':'Balancing stores and brood'
}

// A keeper decides every nine seconds. Read loads at display time, including
// when opening an older save between decisions. An outward trip can fail.
export function carePriority(s){
  const priority=s.care.priority
  if(priority==='Balancing stores and brood'||priority==='Building a sugar reserve'){
    if(pantryTime(s,residents(s).length)>lowSugarTime)return priority
  }else if(priority!=='Checking sugar routes'&&priority!=='Waiting for a returning carrier')return priority
  return sugarStatus(s)
}

// Ground marks can still attract a forager after an empty report reaches
// the gate. Only use delivered news, including when viewing a distant nest.
export function trailConflict(n){
  const s=n.sim,r=s?.recruit
  if(n.owner!=='us'||!s?.care?.active||s.over||s.focus>=0||!r||r.mode==='classic')return ''
  const team=residents(s)
  if(pantryTime(s,team.length)>lowSugarTime||sugarCarriers(s).length)return ''
  let best
  for(const a of team){
    if(a.task!=='forage'||!ordinary(s,a)||a.source===s.pledge?.source||gardenDuty(s,a))continue
    const f=s.foods[a.source],report=deliveredReport(s,f)
    if(f?.kind!=='sugar'||report?.amount!==0)continue
    const age=s.time-report.time
    if(age>=0&&(!best||age<best.age))best={a,f,age}
  }
  if(!best)return ''
  const {a,f,age}=best
  return '<p class="detail">'+workerName(a)+' is heading to '+escape(f.name)+' #'+(f.id+1)+
    '. A report at the nest says it was empty '+Math.floor(age)+'s ago. Follow to look for other food, or use Retreat (R) and then Auto (T) after she rests.</p>'+
    '<button data-act="watchScout:'+n.id+':'+a.id+'">Follow '+workerName(a)+'</button>'
}

function changes(s,c){
  const loads=s.stats.delivered-c.delivered,rooms=s.rooms-c.rooms,lost=s.stats.lost-c.losses
  return loads+(loads===1?' load':' loads')+' · '+(s.stats.fed-c.fed)+' fed · '+
    rooms+(rooms===1?' chamber':' chambers')+' added · '+lost+(lost===1?' death':' deaths')
}

export function caretakerHTML(w,n){
  const s=n.sim,c=s?.care
  if(!c)return n.owner==='kin'?'<p class="detail">Independent workers are checking their stores.</p>':''
  const cue=trailConflict(n)
  const aid=cue&&w.nodes.some(other=>other.id!==n.id&&other.owner==='us'&&other.sim&&!other.sim.over)?
    '<button data-act="pantries::'+n.id+'">Review sugar aid</button>':''
  const items=c.history.map(e=>'<li>'+clock(e.time)+' · '+escape(e.text)+'</li>').join('')
  const summary=c.standing?(c.active?'Delegated care':'Last delegated period'):c.delegated?(c.active?'While you are away':'Last time away'):
    c.active?'Independent decisions':'Last independent period'
  const left=c.next-whole(w)
  const next=c.active&&Number.isInteger(left)&&left>0&&left<=review?' · check in '+left+'s':''
  return '<section class="habitat"><small>'+summary+next+'</small>'+
    (c.active?'<b>'+escape(carePriority(s))+'</b><p class="detail">'+clock(pantryTime(s,residents(s).length))+
      ' of sugar at current staffing · target '+reserveTarget(s)+'</p>'+cue+aid:'')+
    '<details><summary>Since '+clock(c.start)+' · '+(c.outcome||changes(s,c))+'</summary>'+
    (items?'<ul>'+items+'</ul>':'<p>Workers kept their existing duties.</p>')+'</details></section>'
}

export function firstRoomHTML(n,manual=''){
  const s=n.sim
  if(s.rooms)return ''
  if((n.firstRoom||manual)&&(s.buildTo||residents(s).some(a=>doing(a,'dig'))))
    return '<p class="detail">'+chamberStatus(s)+'</p>'
  if(!n.firstRoom)return manual
  const garden=s.ants.some(a=>gardenDuty(s,a))?' Generals tending the emergency crop stay with it.':''
  return '<p class="detail">First chamber on Auto · an idle General digs for 1 sugar at full capacity with 2 workers and 8 sugar. Send colony or severe weather pauses this.'+garden+'</p>'+
    '<button data-act="manualRoom:'+n.id+'">Leave the first chamber to me</button>'
}

export function delegateHTML(w,n){
  if(!w.unlocked||n.owner!=='us'||!n.sim||n.sim.over)return ''
  const legacy=n.delegated===true
  const status=legacy?(n.id===w.active?'on standby':'while away'):n.delegated?'delegated':'your orders'
  const scope=legacy?'Older order · works only while away. Stop and delegate again for continuous care.':
    'Care continues during visits. Send colony pauses new care orders. Restore balance to resume them.'
  const garden=n.sim.lineage?.species==='fungus'?' Nest care interrupts an emergency crop only for urgent sugar. It looks for another free General first.':''
  return '<section class="habitat"><small>Nest care · '+status+'</small>'+firstRoomHTML(n)+
    '<p class="detail">'+scope+' Free workers on Auto can feed larvae, dig the first two chambers and spend food on weather protection.'+garden+' You direct flights and shipments.</p>'+
    '<button data-act="delegate:'+n.id+'">'+(n.delegated?'Stop delegated care':'Delegate care')+'</button></section>'
}
