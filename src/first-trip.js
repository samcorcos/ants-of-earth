// The player can mark one personally provisioned patch before Worker 02
// emerges. Her first run uses the ordinary outbound and return path.
import {pantryTime,sugarPerLoad} from './economy.js'
import {fungalMeals} from './tips.js'
import {mealOption} from './meal-lesson.js'
import {lessonButton} from './first-shortcut.js'
import {firstDuration,rimLesson} from './first-duration.js'
import {firstReturn} from './old-trail.js'
import {planRoute} from './trail.js'
import {releaseRoute,startRoute} from './haul.js'

const available=s=>s.habitat==='home'&&!s.over&&s.issued===1&&s.brood.some(b=>b.stage==='pupa')
const safe=(s,f)=>f?.seen&&f.taught&&!f.heavy&&f.amount&&!(f.alarm>s.time)
const reward=f=>f.kind==='sugar'?sugarPerLoad+' sugar':'1 protein'

export function canTeachTrip(s){
  return available(s)&&(!!s.firstTrip||s.foods.some(f=>safe(s,f)))
}

function blocked(s,f){
  if(!safe(s,f))return !f?.amount?'empty':f.alarm>s.time?'alarmed':'faded'
  if(!s.sugar&&f.kind!=='sugar')return 'no sugar left'
}

export function tripNotice(s){
  const trip=s.firstTrip
  if(!trip)return ''
  const reason=blocked(s,s.foods[trip.source])
  if(!reason)return ''
  if(reason==='no sugar left')return 'Bring sugar before she emerges to keep her '+trip.name+' trip.'
  const recovery=s.foods.some(f=>safe(s,f))?'Pick another trail':'Deliver another load to teach a new trail'
  return trip.name+' #'+(trip.source+1)+' · '+reason+'. '+recovery+' or let her choose.'
}

// Only a route the first worker has run in person can be handed down.
// A one-off errand is still available on any safe, supplied trail.
function running(s){
  const teacher=s.ants.find(a=>!a.rival&&a.number===1)
  const job=teacher?.haul
  // A hand-steered trip has no Repeat counter. Only offer a delivered
  // trail from this worker, before any other forager could have taught it.
  if(!job&&teacher?.career?.delivered&&!teacher.auto&&teacher.task==='idle'&&
     !teacher.load&&!teacher.afterDrop&&available(s)){
    const marked=f=>f.planned?.path?.length>=2&&f.planned.placed>=(f.fell||0)
    const f=s.foods.filter(f=>safe(s,f)&&f.amount>=2&&(f.line?.length||marked(f)))
      .sort((l,r)=>r.fades-l.fades)[0]
    if(f)return f
  }
  if(!job?.loads||job.feedOnce||job.nurseTrip||job.digOnce)return
  const f=s.foods[job.source]
  if(safe(s,f)&&f.amount>=2)return f
}

export {running as teachingSource}

export function chooseTrip(s,id,repeat=false){
  if(!available(s))return 'Worker 02 is unavailable'
  if(id===-1){
    delete s.firstTrip
    return 'Worker 02 will follow colony priorities'
  }
  const f=s.foods[id]
  if(!safe(s,f))return 'Pick an active trail you have already supplied'
  if(repeat&&f!==running(s))return 'Repeat a safe trail with at least two loads left'
  s.firstTrip={source:id,name:f.name}
  if(repeat){
    s.firstTrip.repeat=true
    return tripNotice(s)||'Worker 02 will take the '+f.name.toLowerCase()+' run when she emerges'
  }
  return tripNotice(s)||'Worker 02 · '+f.name+' once, then colony duties'
}

// Orders can compare a scout's discovery with the route she taught.
// Keep the lesson intact and use only the choices already in that panel.
function secondFruit(s){
  if(!s.rooms||s.mode!=='oak'||s.habitat!=='home'||s.issued!==1||s.searchNest||
     !s.firstTrip?.repeat||s.foods[s.firstTrip.source]?.kind!=='sugar')return
  const f=s.foods.find(f=>f.seen&&f.kind==='sugar'&&f.id!==s.firstTrip.source&&
    !f.heavy&&f.amount&&!(f.alarm>s.time))
  if(!f)return
  const first=s.firstTrip.name
  return [f.name+' #'+(f.id+1)+' · another fruit trail',
    '02 will start on '+first+' when she emerges. Compare both trips in Orders. You can bring home '+f.name+' yourself.','orders']
}

// Once a worker proves the run, keep the lesson visible even when the
// queen fills the last space. A personal meal or an actual dig still wins.
export function handoffGoal(s,a,inside){
  if(!available(s)||a.afterDrop||a.haul?.feedOnce||s.sugar<=1||s.rooms&&!a.haul)return
  const f=a.haul?s.foods[a.haul.source]:running(s)
  if(!f?.seen||a.haul&&!a.haul.loads)return
  // Give the first meal precedence over setting a future protein trip.
  if(f.kind!=='sugar'&&(a.haul||s.larvae&&!s.stats.fed))return
  if(s.firstTrip?.repeat&&s.firstTrip.source===f.id){
    if(tripNotice(s))return firstTripGoal(s,a,inside)
    if(!s.larvae||s.protein){
      const fruit=secondFruit(s)
      if(fruit)return fruit
    }
    const next=!s.protein&&s.larvae?'Pick a savory scent near home to feed the larva.':
      !s.rooms?'Press K to dig room for brood.':'Scout for a second fruit trail.'
    return ['She’ll repeat '+f.name,next+' She takes over at emergence if any is left.','stores']
  }
  if(!running(s))return
  if(!s.firstTrip&&!a.haul){
    const walk=f.planned||s.mode==='oak'&&f.line?.length&&f.fades>=s.time+
      Math.min(...s.brood.filter(b=>b.stage==='pupa').map(b=>(1-b.progress)*240))
    return ['Teach your '+f.name.toLowerCase()+' trail',
      'You brought this load home. Let Worker 02 '+(walk?'follow your path':'work this patch')+' when she emerges.','teachFirst:'+f.id]
  }
  if(!s.firstTrip&&s.mode==='oak'&&f.kind==='sugar'&&a.id===s.player&&a.number===1&&
    a.auto&&!a.errand&&!a.nextJob&&!a.inspecting&&!a.visiting&&!s.searchNest){
    const stock=f.amount===2?'Only two portions left. ':''
    return ['Give her the '+f.name.toLowerCase()+' run',
      stock+'02 will repeat your trail when she emerges if food remains. Keep picking or switch jobs now.','teachFirst:'+f.id]
  }
  if(!s.firstTrip)return ['Give her the '+f.name.toLowerCase()+' run',
    'Open Brood to teach Worker 02 this trail. Then '+(s.protein?'dig or explore':'follow a savory scent for protein')+' while she grows.','stores']
  if(!s.firstTrip.repeat&&s.firstTrip.source===f.id)
    return ['One trip or the whole run?','Open Brood to let her repeat this trail. You can switch jobs now.','stores']
}

// Brood sets one destination. Orders can change the path for everyone.
export function firstTripGoal(s,a,inside){
  const notice=tripNotice(s)
  if(notice)return ['Change her first trip',notice,'stores']
  if(s.firstTrip?.repeat){
    if(a.task==='dig'||a.task==='tunnel'&&a.job==='dig')
      return ['Room for three',a.haul?'Digging costs one sugar. She’ll go back to her food run as soon as the chamber opens.':
        'Digging costs one sugar. When the chamber opens, press E to surface and scout.']
    const fruit=secondFruit(s)
    if(fruit)return fruit
    return ['02 will repeat '+s.firstTrip.name,
      'She starts when she emerges if the trail stays safe and stocked. '+(s.rooms?'Scout for another source of sugar.':'You can scout or dig now.'),'stores']
  }
  const patch=(!s.rooms||a.haul)&&running(s)
  if(!s.firstTrip&&patch)return ['Give her the '+patch.name.toLowerCase()+' run',
    'Open Brood to let your sister take over Repeat when she emerges. You’ll be free to explore.','stores']
  if(!s.firstTrip)return ['Her first pickup','Pick one destination in Brood, or leave it to her and look for more food.','stores']
  const title=s.firstTrip.name+' · one trip set'
  const needProtein=s.larvae&&!s.protein&&s.foods[s.firstTrip.source].kind!=='protein'
  const next=a.task==='dig'||a.task==='tunnel'&&a.job==='dig'?'After digging, scout for a backup fruit.':
    !s.rooms&&inside&&a.inside?'Press K to dig space for three more while she develops.':
    (a.inside?'Press E to surface. ':inside?'Press Tab to see the yard. ':'')+
      (needProtein?'Look for protein to feed the next larva.':'Scout for a backup before the fruit runs out.')
  return [title,next,'stores']
}

// Compare two clocks before assigning her. No future delivery is assumed.
function tripAdvice(s,emerge,options){
  const dig=s.ants.some(a=>!a.rival&&(a.task==='dig'||a.task==='tunnel'&&a.job==='dig'))
  const stores=dig?{...s,sugar:s.sugar-1}:s
  // Roughly 30s for two workers covers a typical nearby trip.
  if(pantryTime(stores,1)<=emerge+60)
    return 'Sugar is tight. Bring fruit'+(options.some(f=>f.kind==='sugar')?' yourself or send her for it':' before she emerges')+'. At zero sugar she drops the protein lesson.'
  if(!fungalMeals(s))return 'The brood needs fungus too. Gather leaves to grow another crop.'
  const egg=s.brood.find(b=>b.stage==='egg')
  const hatch=egg?Math.ceil((1-egg.progress)*55):Infinity
  const prey=options.some(f=>f.kind==='protein')
  if(!s.larvae&&hatch>emerge)return s.protein?'Protein stored for the next larva. Pupae need no meals.':
    prey?'Send her for protein while you gather sugar, or bring a meal yourself before the next larva hatches.':
    'Deliver protein before she emerges to teach her that trail.'
  if(s.protein)return 'Protein stored. Let her choose so she can nurse first, or send her out and feed the larva yourself.'
  const need=s.larvae?'A larva needs protein.':'An egg hatches in '+hatch+'s, before her first trip.'
  return need+' Bring protein now so she can nurse'+(prey?', or send her for it.':'.')
}

// Teaching the return changes both directions for future carriers. Keep
// this separate from the choice to send Worker 02 once or on Repeat.
function firstTurns(n,options,emerge){
  if(!n||n.id!=='home'||n.sim?.rooms)return ''
  return options.map(f=>{
    if(f.planned)return '<div class="first-bend"><span class="detail">'+f.name+' #'+(f.id+1)+' · Marked both ways</span>'+
      '<button data-act="forgetBend:'+f.id+'">Clear trail</button></div>'
    const d=firstReturn(n,f.id)
    if(!d)return ''
    const time=firstDuration(n.sim,f,emerge,d.points)
    const lesson=time?f.name+' #'+(f.id+1)+' · ~'+time+'s with your bend. ':d.title+'. '
    return '<div class="first-bend"><span class="detail">'+lesson+'From the next pickup, carriers use it to return. Future trips use it both ways.</span>'+
      '<button data-act="teachBend:'+f.id+'">Teach this bend</button></div>'
  }).join('')
}

export function firstTripHTML(s,n){
  if(!available(s))return ''
  const options=s.foods.filter(f=>safe(s,f))
  if(!options.length&&!s.firstTrip)return ''
  const emerge=Math.ceil(Math.min(...s.brood.filter(b=>b.stage==='pupa').map(b=>1-b.progress))*240)
  const choice=s.firstTrip?.source,loop=s.firstTrip?.repeat
  const offer=loop?s.foods[choice]:running(s)
  const buttons=options.map(f=>{
    const time=firstDuration(s,f,emerge)??planRoute(s,f,f.planned?.points).seconds
    return '<button data-act="errand:'+f.id+'" class="'+(!loop&&choice===f.id?'active':'')+'">'+
      f.name+' #'+(f.id+1)+' · '+(offer?'Once · ':'')+reward(f)+' · ~'+time+'s</button>'
  })
  if(offer)buttons.unshift('<button data-act="errand:'+offer.id+':repeat" aria-pressed="'+!!loop+'" class="'+(loop?'active':'')+'">'+
    'Repeat '+offer.name+' #'+(offer.id+1)+' · '+offer.amount+' left</button>')
  buttons.push('<button data-act="errand:-1" class="'+(choice==null?'active':'')+'">Let her choose</button>')
  const rim=offer&&rimLesson(s,offer,emerge)
  const meals=loop&&s.firstTrip.meals
  const pending=choice!=null&&s.ants.some(a=>a.revisit?.source===choice)&&!tripNotice(s)
  const rule=meals?'After each protein delivery she’ll feed one hungry larva if needed, then repeat.':
    rim?rim+' On Repeat, you handle feeding.':
    offer?'Choose one destination. On Repeat, she works until it’s empty or unsafe. You handle feeding and scouting.':
    s.focus>=0?'One safe trip comes before colony orders.':'Pick one destination for a single trip.'
  // A carrier on Repeat cannot nurse at the same time. If the offer
  // comes from a finished hand trip, still explain the default choice.
  const runningJob=offer&&(loop||s.ants.some(a=>!a.rival&&a.haul?.source===offer.id))
  const advice=tripNotice(s)||(meals?'You can leave to scout. Each stop delays the next pickup.':
    !runningJob||!s.larvae?tripAdvice(s,emerge,options):
    pantryTime(s,1)<=emerge+60?'Sugar is tight. Bring fruit before she emerges.':
    s.protein?'Feed from the pantry, or let her choose so she can nurse first.':
    offer.kind==='protein'?'Feed the larva when protein arrives.':'Find protein for the hungry larva.')
  return '<div class="first-trip" style="margin-bottom:14px"><small>WORKER 02 · EMERGES IN '+emerge+'s</small>'+
    '<span class="detail">'+rule+' '+(pending?'02 uses the previous trail until 01 stores this load. ':'')+advice+'</span>'+
    '<div class="row" style="flex-wrap:wrap">'+buttons.join('')+lessonButton(s)+mealOption(s,n)+'</div>'+firstTurns(n,options,emerge)+'</div>'
}

export function firstDeparture(s,a,harvest,notify){
  if(a.number!==2||a.rival||!s.firstTrip)return
  const r=s.firstTrip,f=s.foods[r.source]
  const meals=r.meals
  if(meals)delete r.meals
  const reason=blocked(s,f)
  if(reason)r.blocked=reason
  else if(r.repeat){
    const teacher=s.ants.find(b=>!b.rival&&b.number===1)
    const taking=teacher?.haul?.source===r.source
    // A queued nursery stop owns the current load and its return record.
    if(taking&&teacher.haul.digOnce){
      r.blocked='chamber queued'
      return
    }
    if(taking&&(teacher.haul.feedOnce||teacher.haul.nurseTrip)){
      r.blocked='finishing a meal'
      return
    }
    // The live inset already announces this assignment. Keep any refusal.
    startRoute(s,a,f,harvest,notify,false)
    if(a.haul&&meals&&f.kind==='protein')a.haul.meals=true
    if(a.haul&&taking)releaseRoute(s,teacher,'Passed to Worker 02')
  }
  else harvest(s,a,f,'First trip · following your '+f.name+' trail')
}

export function firstReceipt(s,a,f,units,packed){
  if(a.number!==2||s.habitat!=='home'||a.career?.delivered!==1||!f)return
  a.career.firstTrip={source:f.id,patch:f.name.toLowerCase(),load:a.load,units,packed:!!packed,manual:!a.auto}
}
