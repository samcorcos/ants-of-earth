import {onCacheWatch} from './relay-duty.js'
import {watchCache} from './cache-watch.js'
import {cropOrder,cropHTML} from './crop.js'
import {stand,onWatch,watchOrder,watchPanel} from './mesquite.js'
// Wood ants can retain routes to productive trees. A named guard and the
// conditions for releasing her are game abstractions. Contact, harvesting,
// movement and the Patrol / Shelter rewards are still ordinary worker rules.
import {dist,point,route} from './terrain.js'
import {gate} from './entrances.js'

const wood=s=>s.lineage?.species==='guard'
const safe=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;')
const label=f=>f.name+' '+(f.id+1)
const rosette=(s,f)=>s.habitat==='garden'&&f===s.foods[3]
const known=(s,f)=>f?.kind==='sugar'&&!f.perennial&&f.seen&&(rosette(s,f)||f.taught&&f.amount)
const eligible=(s,a)=>a&&!a.rival&&a.role==='guard'&&a.auto&&!a.errand&&!onWatch(s,a)&&!onCacheWatch(s,a)&&
  !s.group?.members.some(m=>m.id===a.id)
const name=a=>'Worker '+String(a.number).padStart(2,'0')
// One more lost contact costs .35 health. The ordinary entrance recovery
// clock in step() is the only source of healing. Live raids take priority.
const vulnerable=(s,a)=>s.wood?.id===a?.id&&eligible(s,a)&&a.health<=.35&&!(s.incursion?.ends>s.time)
export function patrolAlert(s,a){
  if(!vulnerable(s,a))return ''
  return ' · '+name(a)+' at '+Math.round(100*a.health)+'% · '+
    (s.wood.relief?'Will rest at the entrance':'Workers → Delegate relief')
}
export function patrolRest(s,a){
  if(!s.wood?.relief||!vulnerable(s,a)||a.load||!['idle','escort'].includes(a.task))return ''
  return a.inside||dist(a,gate(s,a))<70?'Resting at the entrance':'Returning to rest'
}
export function patrolAdvice(s,a){
  if(!vulnerable(s,a)||a.load||!['idle','escort','flee'].includes(a.task))return ''
  const seconds=Math.max(1,Math.ceil((.35-a.health)*25))
  return 'Another hit could kill her. '+(s.wood.relief?'She needs':'Delegate relief to rest for')+
    ' about '+seconds+'s at the entrance. Her next carrier may travel alone.'
}

function duty(s){
  const chosen=s.ants.find(a=>a.id===s.wood?.id)
  if(eligible(s,chosen))return chosen
  return s.ants.find(a=>eligible(s,a)&&!a.load&&a.task!=='flee')
}

export function woodOrder(s,action){
  if(!wood(s)||s.over)return 'Choose an active wood ant colony'
  if(action.startsWith('wood-watch-'))return watchOrder(s,action.slice(11))
  if(action==='wood-crop')return cropOrder(s)
  if(action==='wood-roam'){
    delete s.wood
    return 'Guards follow foragers across the yard'
  }
  if(action==='wood-relief'&&s.wood){
    s.wood.relief=!s.wood.relief
    const guard=duty(s)
    if(s.wood.relief&&patrolAdvice(s,guard))return name(guard)+' will rest before returning to '+label(s.foods[s.wood.source])
    return s.wood.relief?'Patrol can answer calls':'Patrol stays on its trail'
  }
  if(!/^wood-\d+$/.test(action))return 'Choose a taught fruit trail'
  const f=s.foods[Number(action.slice(5))]
  if(!known(s,f))return 'Teach a fruit trail or find the aphid stem'
  const guard=duty(s)
  if(!guard)return 'Assign a Guard on Auto first'
  s.wood={id:guard.id,source:f.id,fell:f.fell||0,relief:!!s.wood?.relief,calls:0}
  return name(guard)+' assigned to '+label(f)
}

function report(s,text){
  s.message=text
  s.events.push({time:s.time,text,kind:'info'})
  if(s.events.length>40)s.events.shift()
}

function release(s,a,text){
  const p=s.wood
  s.lastWood={at:s.time,worker:a.number,source:p.source,calls:p.calls,last:p.last}
  delete s.wood
  report(s,text)
  return false
}

function relief(s,team,home){
  if(s.incursion?.ends>s.time)return {goal:s.incursion.entry,reason:'Answering the entrance alarm'}
  const rose=s.ecology?.rose,stem=s.foods[3]
  // A tender physically at the stem signals an approaching second hunter.
  // Stay until the hunters retreat, including when the guard arrives.
  if(rose?.beetle?.pair&&!rose.beetle.retreat&&team.some(b=>b.id===s.ecology.staff&&
    !b.inside&&b.errand&&!b.load&&dist(b,stem)<90))
    return {goal:stem,reason:'Helping the tender against two ladybirds'}
  const danger=team.find(b=>!b.inside&&b.load&&b.source!==home.id&&
    s.ants.some(v=>v.rival&&v.visible&&!v.inside&&dist(v,b)<250))
  if(danger)return {goal:danger,ward:danger,reason:'Helping '+name(danger)+' near Red'}
}

// Called by the existing Guard decision, including on normal escort refresh.
export function woodEscort(s,a,surface,harvest){
  if(watchCache(s,a,surface))return true
  if(s.mesquite&&stand(s,a,surface))return true
  const p=s.wood
  if(!p||!wood(s)||!eligible(s,a)||duty(s)!==a)return false
  p.id=a.id
  const f=s.foods[p.source]
  if(!f||(f.fell||0)!==p.fell){
    return release(s,a,'Old trail gone · guard released to roving patrol')
  }
  const team=s.ants.filter(b=>!b.rival&&b!==a)
  const loads=team.filter(b=>!b.inside&&b.load&&b.source===p.source)
  const near=!a.inside&&dist(a,f)<90
  if(near&&!f.amount&&!loads.length&&!rosette(s,f)){
    return release(s,a,label(f)+' empty · '+name(a)+' returns to roving patrol')
  }
  const rest=patrolRest(s,a)
  const alarm=rest?{goal:gate(s,a),reason:rest}:p.relief&&relief(s,team,f)
  const food=p.relief&&!alarm&&near&&f.amount&&s.sugar<=4
  const call=alarm?.reason||(food?'Hauling fruit for a low pantry':'')
  if(call!==p.call){
    p.call=call
    if(call&&!rest){
      p.last=call
      p.calls++
      report(s,name(a)+' · '+call)
    }
  }
  if(rest&&a.inside){
    a.escortId=null
    a.reason=rest
    a.wait=.4
    return true
  }
  if(food){
    a.escortId=null
    harvest(s,a,f,call)
    return true
  }
  // Stay with a laden sister, otherwise return to the tree along the
  // player's chosen route when setting out from the entrance.
  const ward=alarm?alarm.ward:loads.find(b=>b.id===a.escortId)||
    loads.sort((b,c)=>dist(a,b)-dist(a,c))[0]
  const target=alarm?.goal||ward||f
  // Stand on the second leaf, clear of the tender. The ordinary escort
  // stops up to 25 units short, still inside the 90-unit defense radius.
  const goal=rosette(s,target)?{x:target.x-62,y:target.y+6}:target
  a.escortId=ward?.id??null
  const why=call||(ward?'Escorting '+name(ward)+' from '+label(f):'Standing watch at '+label(f))
  if(a.task!=='escort'||!a.target||dist(a.target,goal)>6||a.reason!==why){
    const path=f.planned?.placed>=(f.fell||0)?f.planned.path:null
    const via=target===f&&path?.length&&(a.inside||dist(a,s.home)<90)?
      (a.inside?[]:route(s,a,s.home)).concat(path.slice(1).map(point),goal===f?[]:route(s,f,goal)):null
    surface(s,a,goal,'escort',why,via)
  }
  a.refresh=s.time+.4
  return true
}

export function woodHTML(s){
  if(!wood(s))return ''
  const p=s.wood,guard=duty(s)
  const button=(id,text,chosen=false)=>'<button data-act="lineage:wood-'+id+'" aria-pressed="'+chosen+'">'+text+'</button>'
  const sites=s.foods.filter(f=>known(s,f))
  const stem=s.habitat==='garden'
  const care=patrolAdvice(s,guard)
  const old=s.lastWood
  const history=!p&&old&&s.time-old.at<360?'<p>Last patrol · '+label(s.foods[old.source])+' emptied. '+
    name({number:old.worker})+' returned to roaming.'+(old.calls?' Last call · '+safe(old.last)+'.':'')+'</p>':''
  return cropHTML(s)+watchPanel(s)+'<h2>Tree patrol</h2><p>Wood ants revisit familiar trees for aphid honeydew. Post one Guard to escort a single fruit trail.</p>'+
    (!guard?'<button data-act="workers">'+(s.mesquite?.posts?'Assign another Guard for tree patrol':'Assign a Guard on Auto in Workers')+'</button>':
    '<p>'+name(guard)+' · '+Math.round(guard.health*100)+'% · '+(p?label(s.foods[p.source])+' · '+(p.relief?'Answering calls':'Holding trail')+'<br>'+safe(guard.reason):'Roving patrol')+'</p>')+history+
    (guard?'<div class="choices">'+button('roam','Roam',!p)+sites.map(f=>button(f.id,label(f),p?.source===f.id)).join('')+'</div>':'')+
    (care?'<p>'+care+'</p>':'')+
    (p?'<div class="choices">'+button('relief',p.relief?'End relief':'Delegate relief',p.relief)+
      (guard?'<button data-act="watch:'+guard.id+'">Watch guard</button>':'')+'</div>'+
      '<p>Relief leaves the trail for raids, '+(stem?'a tender facing two ladybirds, ':'')+
      'or a loaded sister near visible Red. At four sugar or less she may carry fruit home herself.'+
      (care?'':' At 35% strength or less she rests before resuming patrol.')+
      (p.calls?' Calls answered · '+p.calls+'. Latest · '+safe(p.last):'')+'</p>':
      !sites.length?'<p>Deliver a fruit load to teach the trail'+(stem?' or find the aphid stem':'')+'.</p>':'')
}

export default {
  id:'wood',species:'guard',applies:wood,escort:woodEscort,alert:patrolAlert
}
