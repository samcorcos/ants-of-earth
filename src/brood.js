import {digTime} from './tunnels.js'
import {pantryTime} from './economy.js'
import {nurseryProvision,fungalMeals} from './tips.js'
// One commitment on a particular egg or larva. A second meal comes out of
// ordinary stores only when a nurse reaches her. No persistent breeding order.
export function nutrition(s,key){
  if(s.over||s.lineage?.species!=='fungus')return 'Only leafcutters can plan a second meal here'
  const pending=s.brood.find(b=>b.extra)
  if(key==='ordinary'){
    if(!pending)return 'No extra meal planned'
    delete pending.extra
    if(pending.nurses?.length){
      pending.stage='pupa'
      pending.progress=0
      s.stats.fed++
      s.larvae--
      s.pupae++
    }
    return 'One meal per larva'
  }
  if(pending)return 'Already raising a large sister'
  const b=s.brood.find(b=>b.stage==='larva')||s.brood.find(b=>b.stage==='egg')
  if(!b||key!=='large')return 'Wait for an egg or hungry larva'
  b.extra=true
  return 'Feed the marked larva twice'
}
// Career counts portions served. Colony history counts completed larvae.
export function meal(c,a,b){
  if(!a.rival){
    const nurse={number:a.number,hand:!a.auto}
    if(a.haul?.nurseTrip)nurse.trip=a.haul.nurseTrip
    ;(b.nurses??=[]).push(nurse)
  }
  if(b.extra&&b.nurses?.length===1)return 'First meal · feed again for a large sister'
  c.stats.fed++
  b.stage=b.extra?'growing':'pupa'
  b.progress=0
  if(b.extra){
    delete b.extra
    b.major=true
    return 'Second meal · 45s of larval growth before pupation'
  }
  return 'Larva fed · pupation begins'
}
export function rememberMeal(a,b){
  if(!b.nurses)return
  a.career.nurses=b.nurses
  if(b.major)a.career.frame={...a.career.frame,raised:true,size:1}
}

export function fedBy(record){
  if(!record?.nurses?.length)return ''
  const ids=[...new Set(record.nurses.map(n=>String(n.number).padStart(2,'0')))]
  return 'Fed by '+(ids.length===1?'Worker ':'Workers ')+ids.join(' & ')
}

// Both clocks are local to this nest. grow() resets laying at this batch,
// then takes at least 100s to lay again, 55s to hatch and 240s to pupate.
// Feeding, a second meal or a queen on the move can only add time. Omit
// borderline births and late sisters rather than guessing from worker IDs.
export function batchHistory(s,a){
  const c=s.firstClutch,r=a.career
  if(!c||s.founding?.adults!==0||!(s.founding.local>0)||!(s.founding.eggs>=c.batch)||
    a.rival||a.visiting||a.origin||r?.brood!=='local'||r.homeSeed!=null||r.originNumber!=null||
    !Array.isArray(r.nurses)||r.nurses.length!==(r.frame?.raised?2:1)||
    !r.nurses.every(n=>Number.isInteger(n?.number)&&n.number>0))return
  if(![1,2,3].includes(c.batch)||typeof c.sugar!=='boolean'||typeof c.protein!=='boolean'||
    c.batch>1&&(!c.protein||c.fed!==true)||c.batch===3&&!c.sugar)return
  if(![c.at,r.born,s.time].every(Number.isFinite)||c.at<=0||r.born>s.time)return
  const elapsed=Math.round((r.born-c.at)*30)
  const development=55+240
  // The first growth tick can coincide with laying or feeding. Leave
  // a full second before the next possible batch, even on a tie.
  if(elapsed<(development+(r.frame?.raised?45:0))*30||elapsed>=(100+development-1)*30)return
  return c.batch===1?'Raised here · Only egg in the second batch':
    c.batch===2?'Second batch here · 2 eggs after a meal · 1 sugar for the extra egg':
    'Second batch here · 3 eggs after both food runs · 2 sugar for the extra eggs'
}

// Match grow() in sim.js. A reserved place can block laying, a visitor
// cannot. The clock keeps running at capacity, but only one egg waits.
export function eggWindow(s){
  const crew=s.ants.filter(a=>!a.rival&&!a.visiting)
  const held=(s.incoming||0)+(s.outgoing||0)+(s.refuge?.places||0)+(s.welcome||s.harvestSeat?1:0)
  const used=crew.length+s.brood.length+held
  const full=used>=s.capacity
  const places=used+'/'+s.capacity
  const active=crew.find(a=>a.task==='dig')
  const walking=crew.some(a=>(a.task==='home'||a.task==='tunnel')&&a.job==='dig')
  const queued=crew.some(a=>a.id===s.player&&a.afterDrop?.type==='dig'||
    a.haul?.digOnce&&!a.haul.feedOnce&&a.task!=='feed'&&!(a.task==='tunnel'&&a.job==='feed'))
  const afterMeal=crew.some(a=>a.id===s.player&&a.nextJob==='dig'||
    a.haul?.digOnce&&(a.haul.feedOnce||a.task==='feed'||a.task==='tunnel'&&a.job==='feed'))
  const working=!!active||walking||queued||afterMeal
  const seconds=active?Math.max(1,Math.ceil((1-active.progress)*digTime(s)-1e-7)):digTime(s)
  const dig=active?seconds+'s left':walking?'On the way':queued?'After delivery':afterMeal?'After feeding':''
  // A fresh 100s cycle can need one extra 30 Hz tick at the threshold.
  // Never show a waiting egg while the simulation still has time left.
  const ready=s.lay>=100
  const due=Math.max(1,Math.ceil(100-s.lay-1e-7))
  const wait=Math.floor(s.lay-100+1e-7)
  const clock=ready?'Egg delayed '+wait+'s':'Egg due in '+due+'s'
  const expandable=full&&s.rooms<4
  const label=places+(full?' · '+(expandable?clock:'Nest full'):' spaces')
  const plan=active?'Digging · '+dig+'.':walking?'On the way to dig.':queued?'Dig after delivery.':afterMeal?'Dig after feeding.':'Press K in either view. Dig takes '+seconds+'s plus travel.'
  let tip
  if(!s.sugar)tip='Bring sugar so the queen can lay.'
  else if(expandable)tip=clock+' · no space. '+plan+(s.sugar===1?' Bring more sugar.':'')
  else if(full)tip='All chambers full. The queen waits for a free place.'
  else tip=(ready?'Egg ready':'Next egg in '+due+'s')+'. Workers and brood share this space.'
  // Only warn about discretionary expansion. Count reserved beds, and
  // project from current staffing without assuming a successful delivery.
  const free=s.capacity-used
  const afterDig=s.rooms>0&&s.rooms<4&&free>=2&&!working&&s.sugar>0?
    pantryTime({...s,sugar:s.sugar-1},crew.length):Infinity
  const caution=afterDig<120?free+' free · save sugar':''
  const detail=tip+(caution?' You have '+free+' free spaces. After digging, current stores cover about '+afterDig+'s at this size.':'')+(held?' Places reserved · '+held+'.':'')+
    (expandable?' Allow about five minutes from egg to worker with prompt feeding.':'')
  return {label,tip,dig,detail,full,free,working,caution}
}

// Count emergence events, not today's roster. Migration, losses and a
// change of queen cannot turn an existing pupa into a newly laid egg.
export function foundingStatus(s){
  const r=s.founding
  if(!r)return ''
  const start=r.adults+(r.adults===1?' adult':' adults')+' at landing'
  const early=r.emerged+'/'+r.brood+' founding brood emerged'
  const local=r.eggs+(r.eggs===1?' egg':' eggs')+' laid here · '+r.local+' reached adulthood'
  return start+' · '+early+'<br>'+local
}

export function foundingGoal(s){
  if(!s.founding||s.founding.eggs||!s.sugar)return
  const room=eggWindow(s)
  if(!room.full||s.rooms>=4)return
  if(room.working)return ['Making room for eggs',room.tip]
  return ['First egg needs space',room.label+'. Brood keep their places as adults. Open Brood to dig.']
}

export function nurseryHTML(s,row){
  const marked=s.brood.find(b=>b.extra)
  const hungry=s.brood.find(b=>b.stage==='larva')
  const option=s.lineage?.species==='fungus'&&(hungry||s.brood.some(b=>b.stage==='egg'))
  const list=s.brood.map(b=>{
    const title=b.major?(b.stage==='growing'?'Growing larva':'Large pupa'):
      b.stage==='egg'?'Egg':b.stage==='pupa'?'Pupa':'Larva'
    const remaining=Math.ceil((1-b.progress)*(b.stage==='egg'?55:b.stage==='growing'?45:240))
    const next=b.stage==='egg'?' to hatch':b.stage==='growing'?' to pupate':' to emerge'
    const label=b.stage==='larva'?(b.nurses?.length?'1 more meal':b.extra?'2 meals':!fungalMeals(s)?'Needs fungus':'Needs protein'):remaining+'s'+next
    return row(title+(b.atLanding?' · founding brood':'')+(b.extra?' · extra meal':'')+(b.nurses?.length?'<br>'+fedBy(b):''),label)
  }).join('')
  const room=eggWindow(s)
  const worker=s.ants.find(a=>a.id===s.player&&!a.visiting)
  const dig=worker&&s.founding&&room.full&&!room.working&&s.rooms<4&&s.sugar?
    '<button data-act="dig:brood">Dig with Worker '+worker.number+' · 1 sugar</button>'+(worker.auto?'<p class="detail">Use Auto after digging to return her to work.</p>':''):''
  return '<h2>Nursery</h2>'+(s.founding?'<p>'+foundingStatus(s)+'</p>':'')+
    nurseryProvision(s)+'<p>'+room.detail+'</p>'+dig+list+
    (hungry&&s.protein&&fungalMeals(s)?'<button data-act="feed">Feed '+(marked===hungry&&marked.nurses?.length?'again':'a larva')+' · 1 protein</button>':'')+
    (option?'<p>In leafcutters, larval nutrition helps determine worker size. Here a second meal adds 45s of growth. A large sister lifts beetles alone but needs 22% more sugar.</p>'+
      (marked?'<p>'+(marked.nurses?.length?'One meal served. Keep it at one to pupate now.':'Auto or Feed will serve both meals when food is ready.')+'</p><button data-act="nutrition:ordinary">Keep to one meal</button>':
      '<button data-act="nutrition:large">Raise a large sister · 2 meals</button><p>The same two protein could feed two larvae. A second meal changes her size, never her genes.</p>'):
    '<p>Larvae need protein. Pupae develop without eating.</p>')
}
