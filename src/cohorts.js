import {releaseShift} from './opening.js'
import {fungalMeals} from './tips.js'

// The Oak opening starts with an older pupa and a hungry larva. Food in
// transit or on the shelf does not start a clock. A full nest stops laying
// new eggs but each of these two brood already has her own place.
export function openingBrood(s){
  if(s?.mode!=='oak'||s.habitat!=='home'||s.over||s.founding||s.firstClutch||s.searchNest||
    s.incubation||s.stats?.lost||!s.issued||s.issued>3)return
  const crew=s.ants.filter(a=>!a.rival&&!a.visiting)
  if(crew.length!==s.issued||crew.some(a=>a.origin)||!crew.some(a=>a.number===1))return
  const starter=s.issued===1?s.brood[0]:null
  if(s.issued===1&&(starter?.stage!=='pupa'||starter.nurses?.length))return
  const time=(b,span)=>Math.max(1,Math.ceil((1-b.progress)*span-1e-7))
  const firstSeconds=starter?time(starter,240):null
  const birth=crew.find(a=>a.number===3)
  const result=(next,b,seconds=null,remaining=0,worker)=>{
    const record=b.nurses?.at(-1)
    return {sister:'03',next,firstSeconds,seconds,remaining,actor:worker?.number??null,
      feeder:record?.number??null,hand:record?.hand??null,trip:!!record?.trip,
      large:!!(b.major||b.extra||b.frame?.raised)}
  }
  if(birth)return result('emerged',birth.career)
  // A later, ordinary larva can reach pupation while a major is growing.
  // Compare progress before attributing a nurse's work to Worker 03.
  const other=s.brood.filter(b=>b!==starter)
  const pupa=other.filter(b=>b.stage==='pupa').sort((a,b)=>b.progress-a.progress)[0]
  if(pupa)return result('pupa',pupa,time(pupa,240))
  const growing=other.find(b=>b.stage==='growing')
  const larva=other.find(b=>b.stage==='larva')
  if(growing){
    const left=time(growing,45)
    const uncertain=larva||other.some(b=>b.stage==='egg'&&time(b,55)<left)
    return result('growing',growing,uncertain?null:left+240)
  }
  if(!larva)return
  const hungry=(next,a)=>result(next,larva,null,larva.extra&&!larva.nurses?.length?2:1,a)
  if(!fungalMeals(s))return hungry('fungus')
  const serving=crew.find(a=>a.task==='feed'||a.job==='feed'&&['home','tunnel'].includes(a.task))
  if(serving)return hungry('feeding',serving)
  const queued=crew.find(a=>a.haul?.feedOnce||a.afterDrop?.type==='feed'||a.nextJob==='feed')
  if(queued)return hungry('queued',queued)
  if(s.protein)return hungry('stored')
  const carrier=crew.find(a=>a.load==='protein')
  return carrier?hungry('carrying',carrier):hungry('protein')
}

// Worker lifespan and job-related exposure run on a compressed game clock.
// The particular rates are tuning choices. They represent the extra hazards
// of field work, not a lifespan measured for any of the playable species.
const warning=720
const fieldRate=1.6
const specialists=['carrier','scout','nurse','guard']
const label=role=>role[0].toUpperCase()+role.slice(1)
const name=a=>'Worker '+String(a.number??a.id+1).padStart(2,'0')
const age=(s,a)=>Math.max(0,s.time-(a.career?.born??s.time))
const exposed=a=>!a.inside&&a.task!=='idle'&&a.task!=='tunnel'

// Fixed spacing in the draw sequence keeps sisters born together from all
// dying on the same day. Persist the draw across moves to other nests.
function lifespan(s,a){
  const draw=(Math.imul(s.seed,2654435761)+Math.imul(a.id+1,1640531527))>>>0
  const span=4800+Math.floor(2400*draw/4294967296)
  // Older saves can already have centuries on the game clock. Give those
  // workers a staggered transition with enough time to raise replacements.
  return Math.max(span,age(s,a)+Math.floor(span*.3))
}

// A worker can leave before her first whole-second age sample. Record
// the same draw here without charging her any extra time in the field.
export function retainLifespan(s,a){
  const c=a.career??={born:s.time}
  c.life??=lifespan(s,a)
  return c
}

const limits=left=>({early:Math.floor(left/fieldRate),late:Math.ceil(left)})
export function ageInfo(s,a){
  const life=a.career?.life??lifespan(s,a)
  const field=a.career?.fieldSeconds||0
  const left=Math.max(0,life-age(s,a)-field*(fieldRate-1))
  return {age:age(s,a),field,left,...limits(left),elder:left<=warning}
}

// A trip can end between age samples. Do not board an expired worker
// again. A legacy worker with no recorded clock is still eligible.
export const canLeaveByAge=(s,a)=>a.career?.life==null||ageInfo(s,a).left>0

function forecast(info){
  if(!info.late)return '0s'
  if(info.late<=120)return info.early+'–'+info.late+'s'
  return Math.floor(info.early/60)+'–'+Math.ceil(info.late/60)+' min'
}

// Travel advances age but does not add field exposure. The worker’s
// assignment after arrival determines how fast the remaining time goes.
export function lifeAfterTravel(info,seconds){
  if(info.left<=seconds)return forecast(info)+' left now · may die on arrival'
  return forecast(limits(info.left-seconds))+' left on arrival'
}

// One sample per game second. Only actual surface work adds wear. A nurse
// sent to forage and a carrier resting in a tunnel both age by their actions.
export function ageWorkers(s,lose,notify){
  for(const a of [...s.ants]){
    if(a.visiting)continue
    const c=retainLifespan(s,a)
    if(exposed(a))c.fieldSeconds=(c.fieldSeconds||0)+1
    const info=ageInfo(s,a)
    if(!info.elder)continue
    if(info.left>0){
      if(!a.rival&&!c.warned){
        c.warned=true
        notify(s,name(a)+' aging · '+forecast(info)+' left · '+advice(s,info),'alarm')
      }
      continue
    }
    const colony=a.rival?s.rival:s
    releaseShift(s,a,'Died of old age')
    colony.ageLosses=(colony.ageLosses||0)+1
    if(!a.rival&&a.auto&&specialists.includes(a.role)&&s.succession!=='general'){
      const waiting=s.vacancies??=[]
      if(!waiting.includes(a.role))waiting.push(a.role)
    }
    lose(s,a,colony,'old age')
  }
}

// Keep a post on the list until a recruit emerges. Another Auto worker
// can cover it in the meantime, even one from a different nest.
function posts(s,born){
  const crew=s.ants.filter(a=>!a.rival&&a.auto&&a!==born)
  const has=role=>crew.find(a=>a.role===role)
  const open=s.vacancies.filter(role=>!has(role))
  const covered=s.vacancies.map(has).filter(Boolean)
  const i=open.findIndex(role=>
    (has('general')||has('carrier')||role==='carrier')&&
    (has('general')||has('nurse')||role==='nurse'))
  return {open,covered,i}
}

// Fill a missing specialty only if independent feeding and food collection
// will still be possible. The new recruit has to emerge from real brood.
export function succeedWorker(s,born){
  if(born.rival||!s.vacancies?.length||s.succession==='general')return
  const {open,i}=posts(s,born)
  s.vacancies=open
  if(i<0)return
  born.role=s.vacancies.splice(i,1)[0]
  born.reason='Filling a vacant '+born.role+' post'
}

export function cohortOrder(s,mode){
  if(!['general','replace'].includes(mode))return 'Unknown succession policy'
  s.succession=mode
  if(mode==='general')s.vacancies=[]
  return mode==='general'?'All new workers will start as General':'New workers can replace retiring specialists'
}

function advice(s,info){
  // Only pupae have a fixed emergence time. Eggs need an actual meal later.
  const next=Math.min(...s.brood.filter(b=>b.stage==='pupa').map(b=>Math.ceil((1-b.progress)*240)))
  if(Number.isFinite(next)){
    const title='Next worker in '+next+'s'
    if(next<info.early)return title+' · ahead of turnover'
    return next>info.late?title+' · expect a gap':title+' · sheltered duty buys time'
  }
  if(!s.protein)return 'Bring protein for new brood'
  if(s.larvae)return 'Feed the next generation'
  if(s.brood.length)return 'Keep a General on duty while brood develops'
  if(!s.sugar)return 'Bring sugar so the queen can lay'
  const used=s.ants.filter(b=>!b.rival).length+(s.incoming||0)+(s.outgoing||0)
  if(used<s.capacity)return 'Room ready · the queen can lay in '+Math.max(0,Math.ceil(100-s.lay))+'s'
  if(s.rooms<4)return 'Dig a chamber to raise young workers now'
  return 'Hold protein for replacement brood'
}

export function cohortHTML(s,a){
  if(a){
    const info=ageInfo(s,a)
    return '<div class="worker-history"><b>'+Math.floor(info.age/60)+' min old · '+forecast(info)+' of life left</b>'+
      '<br>'+Math.floor(info.field/60)+' min on field duty. On this game clock, surface work ages her 60% faster. '+
      'The shorter estimate assumes constant field work, the longer one sheltered nursery duty. Hunger and injuries can cut her life short.</div>'
  }
  const crew=s.ants.filter(b=>!b.rival)
  if(!crew.length)return ''
  const byAge=crew.map(b=>({b,info:ageInfo(s,b)})).sort((x,y)=>x.info.left-y.info.left)
  const {b,info}=byAge[0]
  if(s.time<1800&&!info.elder&&!s.ageLosses)return ''
  const general=s.succession==='general'
  const plan=!general&&s.vacancies?.length?posts(s):null
  const covered=plan?.covered.map(a=>name(a)+' covers '+label(a.role)+'. ').join('')
  const detail=general?'Every new worker can forage and nurse.':
    plan?covered+'If staffing holds, the next worker starts as '+label(plan.open[plan.i]||'general')+'.':
      'After an age loss, new workers fill missing jobs if the colony can still forage and nurse.'
  const choice=(id,title,on)=>'<button data-act="succession:'+id+'" class="'+(on?'active':'')+'" aria-pressed="'+on+'">'+title+'</button>'
  return '<div class="'+(info.elder?'labor-tip':'worker-history')+'"><b>'+name(b)+' · '+forecast(info)+' of life left</b>'+
    '<br>'+advice(s,info)+'. Each replacement needs one protein and about five minutes from egg to worker.'+
    (s.ageLosses?'<br>Lost to age · '+s.ageLosses:'')+
    (plan?.open.length?'<br>Open posts · '+plan.open.map(label).join(', '):'')+'</div>'+
    '<div class="row">'+choice('replace','Replace specialists',!general)+choice('general','All General',general)+'</div>'+
    '<div class="detail">'+detail+'</div>'
}
