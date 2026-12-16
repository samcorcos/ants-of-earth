import {onRelay} from './staffing.js'
import {strong} from './descent.js'
// One named carrier, one source or scent. Keep the standing role for later.
// Colony priorities and the other carriers are deliberately untouched.
const busy=(s,a,redirect=false)=>a.rival||a.visiting||a.errand||a.afterDrop&&!(redirect&&queuedPatch(a))||
  s.group?.members.some(m=>m.id===a.id)||onRelay(s,a)

// The first chamber is a stop on the same outing. An anonymous scent
// promises only an attempt. A failed pickup cannot pay for a chamber.
export function firstDigRun(s,a){
  if(s.habitat!=='home'||s.mode!=='oak'||s.issued!==1||s.rooms||s.searchNest||s.over||
     !a?.haul||!a.auto||a.rival||a.number!==1||a.id!==s.player||a.visiting||a.errand||
     a.nextJob||a.afterDrop||a.grip||a.inspecting||a.haul.nurseTrip||a.haul.feedOnce)return false
  const id=a.haul.source,f=s.foods[id]
  if(!f||f.seen&&f.heavy)return false
  if(a.load)return a.source===id&&(a.task==='deposit'||a.job==='deposit'&&['home','tunnel'].includes(a.task))
  const task=a.task==='tunnel'&&a.job==='exit'?a.outbound?.job:a.task
  return task==='move'&&a.scentId===id||task==='forage'&&a.source===id||
    a.task==='idle'&&f.seen&&!!f.amount
}

// The nursery and the first dig site share a tunnel. Let a carrier
// spend the extra time there without giving up her proven route.
export function nurseryDig(s,a){
  if(!a?.haul||!a.auto||a.rival||a.afterDrop||a.visiting||s.over||s.searchNest||
      s.habitat!=='home'||s.rooms)return false
  if(a.haul.digOnce)return true
  return !!(a.haul.feedOnce&&!!a.load||a.task==='feed'||a.task==='tunnel'&&a.job==='feed')
}

// A new field click may replace another patch, never a protected job.
export function queuedPatch(a){
  const q=a.afterDrop
  return q?.type==='move'&&q.queue===true&&Number.isInteger(q.scentId)?q:null
}
export function patchLabel(s,q){
  const f=s.foods[q.scentId]
  return f?.seen?f.name+' #'+(f.id+1):f?.kind==='protein'?'savory scent':'sweet scent'
}
export function queueBlock(s,a){
  if(a.haul?.feedOnce||a.haul?.digOnce||a.nextJob||a.afterDrop&&!queuedPatch(a))
    return 'Finish the queued job first'
  if(busy(s,a,true))return 'Another assignment needs her'
  if(!(a.task==='deposit'||a.job==='deposit'&&['home','tunnel'].includes(a.task)))
    return 'Return the current load first'
}
export function queuePatch(s,a,c,notify){
  const f=s.foods[c.scentId]
  if(!f||f.x!==c.x||f.y!==c.y)return notify(s,'Choose a food scent')
  const why=queueBlock(s,a)
  if(why)return notify(s,why)
  if(f.seen&&(!f.amount||c.repeat&&f.alarm>s.time))
    return notify(s,f.amount?'Alarm on the trail':'Patch empty')
  // Retain the current entrance, route, unloading progress and cargo.
  // Recheck actual availability at the pantry, with no free observation.
  releaseRoute(s,a,'New patch after delivery')
  a.auto=false
  a.afterDrop={type:'move',queue:true,scentId:c.scentId,x:c.x,y:c.y,repeat:c.repeat===true}
  notify(s,'After delivery · '+patchLabel(s,a.afterDrop)+(c.repeat?' · Repeat if safe':' · Once'))
}
export function repeatBlock(s,a,f){
  if(!f?.seen||!f.amount)return 'Patch empty'
  if(f.heavy&&!strong(a))return 'A beetle may need a partner'
  if(f.alarm>s.time||a.task==='flee')return 'Alarm on the trail'
  if(busy(s,a))return 'Another assignment needs her'
  if(a.health<.8)return 'Rest at the nest'
  if(a.load&&a.source!==f.id)return 'Return the current load first'
  return ''
}

// Only free haulers or workers already servicing this beetle can be
// delegated remotely. Leave chosen roles, protected tasks and cargo intact.
export function soloCarrier(s,f){
  if(!f?.heavy)return
  return s.ants.find(a=>a.id!==s.player&&a.auto&&!a.haul&&strong(a)&&
    ['general','carrier'].includes(a.role)&&
    (a.task==='idle'||a.source===f.id&&(a.task==='forage'||a.load))&&!repeatBlock(s,a,f))
}

const repeating=f=>'Repeating the '+f.name+' run'

export function releaseRoute(s,a,reason){
  if(!a?.haul)return
  const {source,loads}=a.haul
  s.lastHaul={worker:a.number,source,loads,time:s.time,reason}
  // Stopping a repeat leaves the current leg intact, including the
  // destination stored while walking out through a tunnel.
  const trip=a.outbound||a,f=s.foods[source]
  if(f&&trip.reason===repeating(f))trip.reason='Finishing the '+f.name+' trip'
  delete a.haul
}

// Reserve the worker on the walk, without reading the hidden patch's
// contents. Once she or a sister discovers it, apply normal safety rules.
export function followScent(s,a,f,surface,notify){
  if(a.load)return notify(s,'Return the current load first')
  if(a.task==='flee')return notify(s,'Alarm on the trail')
  if(a.health<.8)return notify(s,'Rest at the nest')
  if(busy(s,a))return notify(s,'Another assignment needs her')
  if(['dig','shaft','feed'].includes(a.task)||a.task==='tunnel'&&a.job!=='exit')
    return notify(s,'Finish the current job first')
  releaseRoute(s,a,'New route')
  a.haul={source:f.id,loads:0}
  a.auto=true
  a.source=-1
  surface(s,a,f,'move','Following a food scent')
  a.scentId=f.id
  notify(s,'Worker '+a.number+' · repeating if she can carry it safely')
}

export function startBlock(s,a,f){
  const busyInside=!a.load&&['dig','shaft','feed','tunnel'].includes(a.task)
  return repeatBlock(s,a,f)||(busyInside?'Finish the current job first':'')
}

export function startRoute(s,a,f,harvest,notify,announce=true){
  if(a.haul&&a.haul.source===f?.id){
    releaseRoute(s,a,'Released')
    return notify(s,'Worker '+a.number+' · back to colony work after this trip')
  }
  const block=startBlock(s,a,f)
  if(block)return notify(s,block)
  releaseRoute(s,a,'New route')
  a.haul={source:f.id,loads:0}
  a.auto=true
  if(!a.load&&!(f.heavy&&a.task==='forage'&&a.source===f.id))harvest(s,a,f,repeating(f))
  if(announce)notify(s,'Worker '+a.number+' · repeating '+f.name+' alone')
}

export function haulStep(s,a,harvest,notify,discovery=false){
  const job=a.haul,f=s.foods[job.source]
  const block=repeatBlock(s,a,f)
  if(block){
    releaseRoute(s,a,block)
    // A heavy find can still get its original, single pickup attempt.
    // Preserve the time to call a helper and resume work when it ends.
    if(discovery&&f?.amount&&f.heavy&&!strong(a)&&!(f.alarm>s.time)&&a.health>=.8&&!busy(s,a)){
      a.auto=false
      a.resumeWork=true
      harvest(s,a,f,'Heavy prey · one trip')
      notify(s,s.ants.some(b=>b!==a&&!b.rival&&!b.visiting)?
        'Repeat ended · call a sister to help with the beetle':'Too heavy alone · C to backtrack or choose another scent')
      return true
    }
    notify(s,'Worker '+a.number+' · '+block+' · back to colony work')
    return false
  }
  harvest(s,a,f,repeating(f))
  return true
}

// A learned stop belongs to this particular run. Taking over or
// changing the source releases it. A pause never cancels work in progress.
export function setMealStops(s,id,next){
  const a=s.ants.find(b=>b.id===id&&!b.rival)
  if(!a||s.over||!a.auto||typeof a.haul?.meals!=='boolean'||typeof next!=='boolean'||next===a.haul.meals)
    return 'The job changed. Check Orders.'
  a.haul.meals=next
  if(!next)delete a.haul.feedOnce
  const serving=a.task==='feed'||a.task==='tunnel'&&a.job==='feed'
  return next?'02 will check the nursery from her next pickup.':
    serving?'02 finishes this meal, then just hauls.':'02 will just haul. Her trail stays on.'
}

function loadCount(n){return n+(n===1?' load':' loads')}
export function routeReport(s){
  const rows=s.ants.filter(a=>a.haul&&!a.rival).map(a=>{
    const f=s.foods[a.haul.source]
    const patch=f?.seen?f.name+' #'+(f.id+1):'Following a scent'
    const status=f?.seen?loadCount(a.haul.loads)+' stored · '+f.amount+' left':'Repeat if safe to carry alone'
    return '<div class="list"><span>Worker '+String(a.number).padStart(2,'0')+' · '+patch+
      '<span class="detail">'+status+(a.haul.meals?' · Checks brood':a.haul.feedOnce?' · Feeding after delivery':'')+(a.haul.digOnce?' · Dig queued':'')+'</span></span>'+
      '<button data-act="watch:'+a.id+'">Follow</button>'+
      (a.haul.meals===undefined?'':'<button data-act="mealStops:'+a.id+':'+(a.haul.meals?'off':'on')+'">'+
        (a.haul.meals?'Just haul':'Check brood')+'</button>')+
      '<button data-act="releaseHaul:'+a.id+'">Release</button></div>'
  })
  const last=s.lastHaul
  if(last&&s.time-last.time<90)rows.push('<p>Worker '+String(last.worker).padStart(2,'0')+' · '+loadCount(last.loads)+' · '+last.reason+'</p>')
  return rows.join('')
}
