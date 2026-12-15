// The player can mark one personally provisioned patch before Worker 02
// emerges. Her first run uses the ordinary outbound and return path.
import {pantryTime,sugarPerLoad} from './economy.js'
import {fungalMeals} from './tips.js'
import {planRoute} from './trail.js'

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

export function chooseTrip(s,id){
  if(!available(s))return 'Worker 02 is unavailable'
  if(id===-1){
    delete s.firstTrip
    return 'Worker 02 will follow colony priorities'
  }
  const f=s.foods[id]
  if(!safe(s,f))return 'Pick an active trail you have already supplied'
  s.firstTrip={source:id,name:f.name}
  return tripNotice(s)||'Worker 02 · '+f.name+' once, then colony duties'
}

// Brood sets one destination. Orders can change the path for everyone.
export function firstTripGoal(s,a,inside){
  const notice=tripNotice(s)
  if(notice)return ['Change her first trip',notice,'stores']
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
    return 'Sugar is tight. Bring fruit'+(options.some(f=>f.kind==='sugar')?' yourself or send her for it':' before she emerges')+'. At zero sugar she skips protein.'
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

export function firstTripHTML(s){
  if(!available(s))return ''
  const options=s.foods.filter(f=>safe(s,f))
  if(!options.length&&!s.firstTrip)return ''
  const emerge=Math.ceil(Math.min(...s.brood.filter(b=>b.stage==='pupa').map(b=>1-b.progress))*240)
  const choice=s.firstTrip?.source
  const buttons=options.map(f=>{
    const time=planRoute(s,f,f.planned?.points).seconds
    return '<button data-act="errand:'+f.id+'" class="'+(choice===f.id?'active':'')+'">'+
      f.name+' #'+(f.id+1)+' · '+reward(f)+' · ~'+time+'s</button>'
  })
  buttons.push('<button data-act="errand:-1" class="'+(choice==null?'active':'')+'">Let her choose</button>')
  const rule=s.focus>=0?'One safe trip comes before colony orders.':'Pick one destination for a single trip.'
  return '<div class="first-trip" style="margin-bottom:14px"><small>WORKER 02 · EMERGES IN '+emerge+'s</small>'+
    '<span class="detail">'+rule+' '+(tripNotice(s)||tripAdvice(s,emerge,options))+'</span>'+
    '<div class="row" style="flex-wrap:wrap">'+buttons.join('')+'</div></div>'
}

export function firstDeparture(s,a,harvest){
  if(a.number!==2||a.rival||!s.firstTrip)return
  const r=s.firstTrip,f=s.foods[r.source]
  const reason=blocked(s,f)
  if(reason)r.blocked=reason
  else harvest(s,a,f,'First trip · following your '+f.name+' trail')
}

export function firstReceipt(s,a,f,units,packed){
  if(a.number!==2||s.habitat!=='home'||a.career?.delivered!==1||!f)return
  a.career.firstTrip={source:f.id,patch:f.name.toLowerCase(),load:a.load,units,packed:!!packed,manual:!a.auto}
}
