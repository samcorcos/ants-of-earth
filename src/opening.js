// A single voluntary job for one sister. Progress belongs to the ordinary
// simulation, so it follows the nest through saves and changes of camera.
import {daughterCard} from './daughter.js'
import {borderCard} from './border.js'
import {contactHTML,contactOrder} from './contact.js'
import {pantryTime} from './economy.js'
import {planRoute} from './trail.js'
import {dist,exposed} from './terrain.js'

const period=120
const team=s=>s.ants.filter(a=>!a.rival)
const name=number=>'Worker '+String(number).padStart(2,'0')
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

export function openingOrder(s,arg,command){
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
  const choice=openingChoice(s)
  const [role,worker,source]=arg.split('-')
  if(role==='scout'&&!s.sugar)return 'Bring sugar home before scouting'
  if(s.opening?.ended!=null||!choice||choice.a.id!==Number(worker)||choice.fruit.id!==Number(source)||!['scout','carrier'].includes(role))
    return 'The route or staffing changed. Review Orders.'
  const {a,fruit}=choice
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
export const inboundLift=(s,a)=>s.ants.find(b=>b!==a&&b.rival===a.rival&&!b.load&&b.source===a.source&&
  (b.task==='forage'||b.task==='tunnel'&&b.outbound?.job==='forage'))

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
    !s.group?.members.some(m=>m.id===a.id)&&a.id!==s.satellite?.outer&&a.id!==s.satellite?.inner&&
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
    return '<small>'+name(o.number)+' · '+(o.role==='scout'?'Scout':s.foods[o.fruit].name)+' · <time>'+remaining+'</time></small>'+close+
      '<p>'+summary(o)+' · '+s.sugar+' sugar in store</p><div>'+
      (!panel&&a&&a.id!==s.player?'<button data-act="watch:'+a.id+'">Follow her</button>':'')+button('end','End shift')+'</div>'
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
  return '<small>'+name(a.number)+' · Two minutes</small>'+close+
    '<p>'+fruit.name+' · '+count(fruit.amount,'load')+' · ~'+roundTrip(s,fruit)+'s trip. Stores last '+label(fuel)+' at this size.</p>'+
    '<p>'+risk+'Scout for a backup or haul fruit now. She’ll skip nursing either way.</p><div>'+
    (s.sugar?button('scout'+ids,'Scout'):'')+button('carrier'+ids,'Haul '+fruit.name.toLowerCase())+'</div>'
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

export function drawOpening(s,w,hidden){
  const root=document.getElementById('opening')
  const html=hidden||document.getElementById('handoff')?'':
    s.habitat==='home'?contactHTML(s)||card(s,false)||borderCard(s):daughterCard(w,s)
  if(root._html===html)return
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
