import {inboundLift} from './lift-call.js'
// A single voluntary job for one sister. Progress belongs to the ordinary
// simulation, so it follows the nest through saves and changes of camera.
import {daughterCard} from './daughter.js'
import {borderCard} from './border.js'
import {contactHTML,contactOrder} from './contact.js'
import {pantryTime} from './economy.js'
import {planRoute} from './trail.js'
import {dist,exposed} from './terrain.js'
import {gateWarning} from './recruit.js'
import {repeatBlock} from './haul.js'
import {onErrand,onRelay} from './staffing.js'

const period=120
const team=s=>s.ants.filter(a=>!a.rival)
const number=n=>String(n).padStart(2,'0')
const name=n=>'Worker '+number(n)
const label=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
const button=(act,text)=>'<button data-act="opening:'+act+'">'+text+'</button>'
const count=(n,word,plural=word+'s')=>n+' '+(n===1?word:plural)
const lead=(s,o)=>s.ants.find(a=>a.id===o.id&&!a.rival)

function free(s,a){
  return a&&!a.haul&&a.auto&&!a.rival&&a.role==='general'&&!a.errand&&!a.afterDrop&&
    !s.group?.members.some(m=>m.id===a.id)&&
    (a.load||['idle','forage','scout'].includes(a.task)||a.task==='tunnel'&&a.outbound?.job==='forage')
}

export function openingChoice(s){
  if(s.over||s.habitat!=='home'||s.opening?.active||s.focus>=0)return
  const sisters=team(s)
  if(sisters.length<2)return
  const a=sisters.find(a=>a.number===2&&free(s,a))||sisters.find(a=>a.id!==s.player&&free(s,a))
  if(!a)return
  const fruit=s.foods.filter(f=>f.seen&&f.amount&&f.kind==='sugar'&&!(f.alarm>s.time))
    .sort((a,b)=>dist(a,s.home)-dist(b,s.home))[0]
  if(!fruit)return
  return {a,fruit,fuel:pantryTime(s,sisters.length)}
}

function finish(s,o,reason){
  const a=lead(s,o)
  // Return to normal on the next job. Preserve carried loads and any
  // route or manual steering the player issued during this assignment.
  if(a?.role===o.role)a.role='general'
  o.active=false
  o.reason=reason
  o.ended=s.time
  o.sugarAfter=s.sugar
  o.fed=s.stats.fed-o.fedBefore
}

// Transfers, permanent orders and group deployments should inherit only
// the standing duty, even if they happen between simulation ticks.
export function releaseShift(s,a,reason='Orders changed'){
  const o=s.opening
  if(o?.active&&o.id===a.id&&!a.rival)finish(s,o,reason)
}

export function advanceOpening(s){
  const o=s.opening
  if(!o?.active)return
  const a=lead(s,o)
  if(!a)return finish(s,o,'No longer at the nest')
  o.finds=(a.career?.finds||0)-o.foundBefore
  o.loads=(a.career?.delivered||0)-o.loadsBefore
  if(!a.auto||a.role!==o.role||s.focus>=0||a.errand||s.group?.members.some(m=>m.id===a.id))
    return finish(s,o,'Orders changed')
  if(o.role==='carrier'){
    const f=s.foods[o.fruit]
    if(f.alarm>s.time)return finish(s,o,'Alarm on the trail')
    if(!f.amount&&!a.load)return finish(s,o,'Fruit depleted')
  }
  if(o.role==='scout'&&!s.sugar)return finish(s,o,'Pantry empty')
  if(s.time>=o.start+period-1e-6)finish(s,o,'Shift complete')
}

// Offer the longer commitment only once a delivery has proved the route
// and the remaining loads could outlast the shift. Other carriers and Red
// can empty the fruit earlier. Recheck the same worker on the actual click.
function extension(s,o,a){
  if(!o?.active||o.role!=='carrier'||!o.loads||s.over||s.focus>=0||s.habitat!=='home'||
    !a?.auto||a.role!=='carrier'||a.haul||a.grip||a.inspecting||a.nextJob||a.cooldown>s.time)return
  const f=s.foods[o.fruit]
  if(!f?.taught||repeatBlock(s,a,f))return
  const trip=a.source===f.id&&(a.load||a.task==='forage'||a.outbound?.job==='forage')
  if(!trip&&a.task!=='idle')return
  const left=o.start+period-s.time
  if(left>0&&f.amount*roundTrip(s,f)>left)return f
}
const keepKey=(a,f)=>'extend-'+a.id+'-'+f.id
const swapKey=(a,f,b)=>'swap-'+a.id+'-'+f.id+'-'+b.id
const staffed=s=>s.ants.some(b=>!b.rival&&!b.visiting&&b.auto&&!b.haul&&!onErrand(b)&&
  (b.role==='general'||b.role==='nurse'))

// The player's own Scout can relieve her sister. Never draft a distant
// specialist or silently leave another time-limited order unfinished.
function relief(s,f){
  if(staffed(s))return
  const b=s.ants.find(b=>b.id===s.player)
  if(b?.auto&&b.role==='scout'&&!b.haul&&!b.load&&!b.grip&&!b.inspecting&&!b.nextJob&&
    !b.resumeWork&&b.cooldown<=s.time&&['idle','scout'].includes(b.task)&&!repeatBlock(s,b,f))return b
}

// Do not turn earlier scouting into a lookup of remote fruit. Only
// offer a visible, recently reached patch within ordinary scent range.
function closeFind(s,a){
  const o=s.opening
  if(!o?.active||o.id!==a.id||o.role!=='scout'||s.issued!==1||s.mode!=='oak'||
    s.habitat!=='home'||s.player!==a.id||s.over||s.searchNest||!s.firstTrip?.repeat||
    !a.auto||a.role!=='scout'||a.haul||a.load||a.inside||a.afterDrop||a.nextJob||
    a.task!=='scout'&&a.task!=='idle')return
  return s.foods.filter(f=>f.seen&&!f.taught&&!f.heavy&&f.id!==s.firstTrip.source&&
    dist(f,a)<300&&!repeatBlock(s,a,f)).sort((f,g)=>dist(a,f)-dist(a,g))[0]
}

// A route already handed to 02 frees her teacher to scout sooner. Use
// the same paid shift as the later Orders panel. Merely seeing a scent
// cannot teach it. A sister can have learned a separate meal stop.
function soloScout(s,a){
  if(s.mode!=='oak'||s.habitat!=='home'||s.over||s.issued!==1||!s.rooms||
     s.stats.lost||!s.stats.fed||s.sugar<3||s.focus>=0||s.searchNest||s.larvae||
     s.opening?.active||s.opening?.ended!=null||s.opening?.hidden||
     !s.firstTrip?.repeat||s.firstTrip.blocked||!a?.haul?.loads||a.id!==s.player||
     a.number!==1||a.haul.feedOnce||a.haul.digOnce||a.haul.nurseTrip||
     a.nextJob||a.afterDrop||a.role!=='general'||a.health<.8||a.errand||!a.auto)return
  const f=s.foods[a.haul.source],lesson=s.foods[s.firstTrip.source]
  if(!f?.seen||!f.taught||f.heavy||f.alarm>s.time||
     !lesson?.taught||!lesson.amount||lesson.alarm>s.time)return
  // A learned meal buys the teacher the same freedom on the other run.
  // The pantry still has to carry both workers until somebody brings fruit.
  if(lesson.kind==='sugar'){
    if(f.kind!=='protein')return
  }else if(!s.firstTrip.meals||f.kind!=='sugar'||pantryTime(s,2)<period)return
  const loaded=a.source===f.id&&a.load===f.kind&&
    (a.task==='deposit'||a.job==='deposit'&&(a.task==='home'||a.task==='tunnel'))
  const out=!a.load&&f.amount&&(a.task==='forage'||a.task==='idle'||
    a.task==='tunnel'&&a.job==='exit'&&a.outbound?.job==='forage')
  if(loaded||out)return f
}
export function scoutGoal(s,a,sweetInView){
  if(s.issued!==1||s.habitat!=='home'||s.mode!=='oak'||!s.firstTrip?.repeat)return
  const o=s.opening,nurse=s.firstTrip.meals
  if(o?.active&&o.id===a.id&&o.role==='scout'&&a.auto){
    const lesson=s.foods[s.firstTrip.source]
    if(!lesson?.amount||lesson.alarm>s.time||!lesson.taught)return ['Check 02’s run',
      'Her route is no longer clear. End this shift to gather food or choose a different run in Brood.','opening:end']
    const f=closeFind(s,a)
    if(f)return [f.name+' · '+f.amount+' left',
      nurse?'Start bringing '+f.kind+' home or keep looking. 02 can feed after her first '+s.firstTrip.name+' run.':
        'Bring home '+f.kind+' from here or keep scouting. Two workers on Repeat leave no one to feed the brood.',
      'opening:bring-'+a.id+'-'+f.id]
    const found=o.beetle!=null&&s.foods[o.beetle]?.amount>=2
    if(!nurse&&lesson.kind==='protein')return ['Worker 01 · Scouting',
      '02 will haul protein. End the shift to let 01 gather sugar and feed the brood.','opening:end']
    if(nurse)return [found?'A beetle for two':'Worker 01 · Scouting',
      found?'End the shift to let 01 forage. When 02 emerges, let her nurse or free her to help lift.':
        'Look for another fruit trail. End the shift to resume colony work or press T to steer.','opening:end']
    return [found?'A beetle for two':'Worker 01 · Scouting',
      found?'End the shift to let 01 forage. When 02 emerges, keep her on fruit or free her to help lift.':
        '02 will gather fruit when she emerges. End the shift to let 01 haul and feed again, or press T to steer.','opening:end']
  }
  const f=soloScout(s,a)
  if(!f)return
  const left=f.amount?f.amount+' left at '+f.name:'Last '+f.name.toLowerCase()+' load'
  // The yard can offer a second route while a carrier is heading home.
  // Only the client can tell whether the other badge is really usable.
  if(nurse&&a.load&&!a.inside&&sweetInView?.())return [left,
    'Click a sweet scent for the next trip. Scout to give up the fruit run and search for two minutes. This load comes home first.',
    'opening:early-'+a.id+'-'+f.id]
  const start=a.load?'01 stores this load first. ':'Leave this run. '
  if(nurse)return [left,start+'Scout for two minutes while the pantry lasts? 02 can haul and feed when she emerges. You give up the fruit run.',
    'opening:early-'+a.id+'-'+f.id]
  return [left,start+'Scout for two minutes. 02 has the fruit run when she emerges. 01 won’t haul or feed on this shift.',
    'opening:early-'+a.id+'-'+f.id]
}

export function openingOrder(s,arg,command){
  if(arg.startsWith('extend-')||arg.startsWith('swap-')){
    const o=s.opening,a=o&&lead(s,o),f=extension(s,o,a)
    const stale='The route or staffing changed. Review Orders.'
    if(!f)return stale
    if(arg.startsWith('swap-')){
      const b=relief(s,f)
      if(!b||arg!==swapKey(a,f,b))return stale
      command(s,{type:'repeat',id:f.id})
      if(b.haul?.source!==f.id)return stale
      finish(s,o,name(b.number)+' took over')
      return name(b.number)+' paused scouting · '+name(a.number)+' can nurse after this trip'
    }
    if(arg!==keepKey(a,f))return stale
    // This worker is already on the right trip. Retain the exact path,
    // cargo and unloading clock, with General as the duty to resume.
    finish(s,o,'Continuing on Repeat')
    a.haul={source:f.id,loads:0}
    const trip=a.outbound||a
    if(trip.reason?.startsWith('Your haul shift'))trip.reason='Repeating the '+f.name+' run'
    return name(a.number)+' · repeating '+f.name.toLowerCase()+' until empty or unsafe'
  }
  if(arg.startsWith('track-'))return contactOrder(s,arg.slice(6),command)
  if(arg==='pass'){
    if(s.opening?.active)s.opening.passed=true
    return 'Scouting continues'
  }
  if(arg==='hide'){
    if(!s.opening)s.opening={}
    s.opening.hidden=true
    return 'Open Orders → Standing orders for short shifts'
  }
  if(arg==='end'){
    if(s.opening?.active)finish(s,s.opening,'Recalled')
    return 'Back to general duties after this trip'
  }
  const [role,worker,source]=arg.split('-')
  if(role==='bring'){
    const a=s.ants.find(b=>b.id===s.player)
    const f=a&&closeFind(s,a)
    if(!f||arg!=='bring-'+a.id+'-'+f.id)return 'That find is out of reach. Check the yard.'
    command(s,{type:'repeat',id:f.id})
    return a.haul?.source===f.id?name(a.number)+' · repeating '+f.name.toLowerCase():s.message
  }
  if(role==='early'){
    const a=s.ants.find(b=>b.id===s.player)
    const f=soloScout(s,a)
    if(!f||arg!=='early-'+a.id+'-'+f.id)return 'The route changed. Check the nest.'
    return startShift(s,command,a,'scout')
  }
  const choice=openingChoice(s)
  if(role==='scout'&&!s.sugar)return 'Bring sugar home before scouting'
  if(s.opening?.ended!=null||!choice||choice.a.id!==Number(worker)||choice.fruit.id!==Number(source)||!['scout','carrier'].includes(role))
    return 'The route or staffing changed. Review Orders.'
  return startShift(s,command,choice.a,role,choice.fruit)
}

function startShift(s,command,a,role,fruit){
  command(s,{type:'role',id:a.id,role})
  s.opening={id:a.id,number:a.number,role,active:true,start:s.time,
    fruit:role==='carrier'?fruit.id:null,sugarBefore:s.sugar,fedBefore:s.stats.fed,
    foundBefore:a.career?.finds||0,loadsBefore:a.career?.delivered||0,finds:0,loads:0}
  return name(a.number)+(a.load?' · will unload first':' · two minutes on '+(role==='scout'?'scouting duty':fruit.name.toLowerCase()))
}

// One sighting belongs to the scout who actually made it. Keep it
// across a reload without introducing a new map of undiscovered patches.
export function shareFind(s,a,f){
  const o=s.opening
  if(o.role!=='scout'||a.id!==o.id||!f.heavy||f.amount<2)return
  if(o.beetle==null||s.foods[o.beetle].amount<2||dist(f,s.home)<dist(s.foods[o.beetle],s.home))
    o.beetle=f.id
}
// Read only the approach she is already walking. Estimate the moment she
// gets within lifting distance, using the same 75-unit reach as arrive().
export function liftHint(s,a){
  const b=inboundLift(s,a)
  if(!b)return
  if(b.inside)return name(b.number)+' is leaving the nest to help. Stay at the beetle.'
  let last=b,seconds=0
  for(const p of b.path){
    const heat=exposed((last.x+p.x)/2,(last.y+p.y)/2)?s.heat:0
    seconds+=dist(last,p)/((b.auto?70:94)*(1-.65*heat))
    last=p
  }
  return name(b.number)+' · about '+Math.max(1,Math.ceil(seconds-75/(b.auto?70:94)))+'s away. Stay here to lift together.'
}

export function pairedFind(s){
  const o=s.opening
  if(!o?.active||o.passed||o.role!=='scout'||o.beetle==null||s.over||s.focus>=0)return
  const food=s.foods[o.beetle],scout=lead(s,o)
  const here=s.ants.find(a=>a.id===s.player)
  if(!here||!scout)return
  if(!food?.seen||food.amount<2||!food.heavy||food.alarm>s.time||!scout.auto||scout.role!=='scout')return
  // A shift can outlast the founding pair. Keep carriers, specialists and
  // committed helpers on their jobs while the player follows the scout.
  const ready=a=>!a.rival&&!a.load&&!a.haul&&!a.visiting&&!a.errand&&!a.afterDrop&&!a.nextJob&&
    !a.inspecting&&!a.marker&&a.cooldown<=s.time&&a.health>=.8&&
    !s.group?.members.some(m=>m.id===a.id)&&!onRelay(s,a)&&
    (['scout','idle','forage','move'].includes(a.task)||a.task==='waiting'&&a.source===food.id)
  if(!ready(scout))return
  const partner=here===scout?s.ants.find(a=>a!==scout&&a.auto&&a.role==='general'&&ready(a)):here
  if(!partner||!ready(partner))return
  return {scout,partner,food}
}

export function pairedReceipt(s,a){
  const o=s.opening,lift=o.lift
  if(a.load!=='protein'||a.source!==lift.source||a.pairedAt!==lift.picked||lift.picked==null||a.id!==o.id&&a.id!==lift.partner)return
  if(!lift.back.includes(a.id)){
    lift.back.push(a.id)
    lift.received=s.time
  }
}

function summary(o){
  return o.role==='scout'?count(o.finds,'new patch','new patches'):count(o.loads,'delivery','deliveries')
}

// Use the same projected pantry circuit as the Orders map. Recalculate at
// most once per game second on the HUD, even at high rendering frame rates.
let estimate
function roundTrip(s,f){
  const sec=Math.floor(s.time)
  if(estimate?.food!==f||estimate.sec!==sec||estimate.plan!==f.planned)
    estimate={food:f,sec,plan:f.planned,seconds:planRoute(s,f,f.planned?.points).seconds}
  return estimate.seconds
}

function card(s,panel){
  const o=s.opening
  if(!panel&&o?.hidden)return ''
  const close=panel?'':'<button class="short-close" aria-label="Dismiss short shift" data-act="opening:hide">×</button>'
  if(o?.active){
    const a=lead(s,o)
    const remaining=label(Math.max(0,Math.ceil(o.start+period-s.time-1e-6)))
    const pair=pairedFind(s)
    const leaving=pair?.partner.task==='forage'&&pair.partner.source!==pair.food.id?' leaves '+s.foods[pair.partner.source].name.toLowerCase():' joins the lift'
    const offer=pair?'<p>Beetle #'+(pair.food.id+1)+' · 2 protein. End the search? '+name(pair.partner.number)+leaving+'.</p><div><button data-act="joinScout:'+pair.food.id+':'+pair.partner.id+'">Lift together · L</button>'+button('pass','Keep scouting')+'</div>':''
    if(offer)return '<small>'+name(o.number)+' · Found prey</small>'+close+offer
    const extra=extension(s,o,a)
    const b=extra&&relief(s,extra)
    const witness=extra&&gateWarning(s,extra)
    const details=extra?'<p>#'+(extra.id+1)+' · '+count(extra.amount,'load')+' left. '+
      (witness?'<strong>#'+witness+' saw Red here.</strong> ':'')+'Repeat until empty or unsafe.'+
      (staffed(s)?'':' <strong>'+(s.larvae?count(s.larvae,'hungry larva','hungry larvae')+' · no nurse.':'No automatic nurse.')+'</strong>')+
      (b?' Pause scouting so '+number(a.number)+' can feed.':'')+'</p>':''
    return '<small>'+name(o.number)+' · '+(o.role==='scout'?'Scout':s.foods[o.fruit].name)+' · <time>'+remaining+'</time></small>'+close+
      '<p>'+summary(o)+' · '+s.sugar+' sugar in store</p>'+details+'<div>'+
      (!panel&&a&&a.id!==s.player?'<button data-act="watch:'+a.id+'">'+(extra?'Follow':'Follow her')+'</button>':'')+
      button('end','End shift')+(extra?button(keepKey(a,extra),b?number(a.number)+' repeats':'Repeat'):'')+
      (b?button(swapKey(a,extra,b),'Use Scout '+number(b.number)):'')+'</div>'
  }
  if(o?.ended!=null){
    const inTransit=o.lift&&o.lift.back.length<2&&s.time<o.lift.until
    if(!panel&&!inTransit&&s.time-(o.lift?.received??o.ended)>45)return ''
    if(o.lift){
      const k=o.lift.back.length
      const here=s.ants.find(a=>a.id===s.player)
      const carrying=o.lift.picked!=null&&here?.load==='protein'&&here.source===o.lift.source&&here.pairedAt===o.lift.picked
      const status=k===2?'Both loads home':s.time>=o.lift.until?'Lift report':
        k?'One load stored':o.lift.picked!=null?'Lifted together':'Two workers called'
      const feed=s.larvae&&here&&!here.afterDrop&&(carrying||!here.load&&k&&s.protein&&here.task==='idle')
        ?'<button data-act="feed">'+(carrying?'Feed after delivery · N':'Feed a larva')+'</button>':''
      return '<small>'+name(o.number)+' · Beetle</small>'+close+
        '<p>'+status+' · '+k+'/2 protein delivered.</p>'+
        feed
    }
    return '<small>'+name(o.number)+' · Field report</small>'+close+
      '<p>'+o.reason+' · '+summary(o)+'.<br>Sugar '+o.sugarBefore+' → '+o.sugarAfter+' · '+count(o.fed,'larva','larvae')+' fed by the colony.</p>'+
      (panel?'':'<small>O · Review trails</small>')
  }
  if(!panel&&(!s.history?.handoff?.dismissed||!s.stats.delivered||team(s).length>5))return ''
  if(!panel&&s.ants.some(b=>b.id===s.player&&b.task==='waiting'))return ''
  const choice=openingChoice(s)
  if(!choice){
    const waiting=s.ants.find(a=>!a.rival&&a.auto&&a.number===2&&a.task==='waiting')
    if(waiting&&s.focus<0&&s.foods[waiting.source]?.heavy&&team(s).length<6)
      return '<small>Worker 02 · Paired lift</small>'+close+
        '<p>She needs a partner at the beetle. Join her there. Short shifts open after the lift when fruit is in reach.</p>'
    return ''
  }
  const {a,fruit,fuel}=choice
  if(!panel){
    // Offer when the first trip has borne fruit and an alternate patch
    // matters. Do not interrupt a handoff or pester a mature colony.
    if(fruit.amount>5&&s.foods.filter(f=>f.seen&&f.amount&&f.kind==='sugar').length>1)return ''
  }
  const ids='-'+a.id+'-'+fruit.id
  const risk=fuel<period?'<strong>Stores may run out during a scouting shift.</strong> ':''
  const witness=gateWarning(s,fruit)
  const choiceText=witness?'<strong>#'+witness+' saw Red here.</strong> Choose Haul to risk the trip.':
    'Scout for a backup or haul fruit now.'
  return '<small>'+name(a.number)+' · Two minutes</small>'+close+
    '<p>'+fruit.name+(witness?' #'+(fruit.id+1):'')+' · '+count(fruit.amount,'load')+' · ~'+roundTrip(s,fruit)+'s trip. Stores last '+label(fuel)+' at this size.</p>'+
    '<p>'+risk+choiceText+' She’ll skip nursing either way.</p><div>'+
    (s.sugar?button('scout'+ids,'Scout · '+number(a.number)):'')+button('carrier'+ids,'Haul '+fruit.name.toLowerCase()+' · '+number(a.number))+'</div>'
}

export function openingHTML(s){
  if(s.habitat!=='home')return ''
  const wrap=body=>body?'<div class="short-shift">'+body+'</div>':''
  const contact=wrap(contactHTML(s,true))
  const shift=wrap(card(s,true))
  const o=s.opening
  if(!shift||o?.active)return contact+shift
  const report=o?.ended!=null
  const fold=report?s.time-o.ended>45:team(s).length>5
  return contact+(fold?'<details><summary>'+(report?'Last shift report':'Assign a two-minute shift')+
    '</summary>'+shift+'</details>':shift)
}

// A short-lived chance to follow Red takes precedence, but it can
// coincide with the very end of a scouting shift. Keep the result visible
// until Pass reveals the full report. Never redisplay a dismissed shift.
export function fieldCard(s){
  const contact=contactHTML(s)
  if(!contact)return card(s,false)||borderCard(s)
  const o=s.opening
  if(!o?.hidden&&!o?.lift&&o?.ended!=null&&s.time-o.ended<=45)
    return contact+'<small class="shift-result">Field report · '+name(o.number)+'</small> '+summary(o)
  return contact
}

export function drawOpening(s,w,hidden){
  const root=document.getElementById('opening')
  const blocked=hidden||document.getElementById('handoff')
  const html=blocked?'':
    s.habitat==='home'?fieldCard(s):daughterCard(w,s)
  if(root._html===html)return
  // A nurse can become unavailable while the player aims at a shift.
  // Keep that offer's worker and patch until the pointer or focus moves.
  // openingOrder checks both IDs on activation. Never delay another alert.
  if(!blocked&&s.habitat==='home'&&(!html||html.includes('data-act="opening:carrier-'))){
    const held=root.querySelector('button:is(:hover,:focus)[data-act^="opening:scout-"],button:is(:hover,:focus)[data-act^="opening:carrier-"]')
    if(held&&!html.includes('data-act="'+held.dataset.act+'"'))return
  }
  const time=/<time>([0-9:]+)<\/time>/
  if(root._html&&html.includes('<time>')&&root._html.replace(time,'')===html.replace(time,'')){
    root.querySelector('time').textContent=html.match(time)[1]
    root._html=html
    return
  }
  root._html=html
  root.hidden=!html
  const act=root.contains(document.activeElement)&&document.activeElement.dataset.act
  root.innerHTML=html
  if(act)Array.from(root.querySelectorAll('button')).find(b=>b.dataset.act===act)?.focus({preventScroll:true})
}
