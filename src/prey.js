import {pantryTime} from './economy.js'
import {dist,point} from './terrain.js'
import {autoForager} from './staffing.js'
import {canInspect} from './recruit.js'
// After the opening, a small group of insects colonizes fallen fruit. If
// at least one remains with the same fermenting host a second group emerges.
// Game clocks and yields stand in for many insect lifecycles. Use the
// age of this yard even when the only colony here belongs to Red.
export const surfaceAge=(s,now=Math.round(s.time))=>now+(s.groundAge||0)
const mature=now=>now>=4500
export function aphidHost(s,f){
  return !!(mature(surfaceAge(s))&&s.habitat==='garden'&&f?.id===3&&s.ecology?.rose?.aphids>=4)
}
const protectedSite=(s,f)=>s.ants.some(a=>a.source===f.id&&
  (a.load||a.task==='forage'||a.task==='waiting'||a.outbound?.job==='forage'))
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const hostRange=800

export function preyStep(s,now){
  const age=surfaceAge(s,now)
  if(!mature(age)||age%30)return
  for(const f of s.foods){
    if(f.kind!=='protein'||f.hopper||s.habitat==='coast'&&f.id===2)continue
    // Stagger the departure of the original insects on old maps and saves.
    f.disperse??=now+540+210*(f.id%10)
    const crop=f.clutch
    if(crop&&now>=crop.at){
      const host=s.foods[crop.host]
      if(f.amount&&(crop.rose?aphidHost(s,host):host?.amount>=2&&(host.fell||0)===crop.fell)){
        f.amount+=2
        f.max=Math.max(f.max,f.amount)
      }
      delete f.clutch
    }
    if(f.amount&&f.disperse<=now&&!protectedSite(s,f)){
      f.amount=0
      if(s.focus===f.id)s.focus=-1
    }
  }
  // Wild prey can breed and disperse without a player's hunting policy.
  if(s.player===-1)return
  const p=s.hunt??={strategy:'circuit',reports:{},visits:0}
  for(const key in p.reports)if(s.time-p.reports[key].time>3600)delete p.reports[key]
  if(p.last&&s.time-p.last.time>3600)delete p.last
}

export function settlePrey(s,f,ripe,now){
  const d=host=>Math.hypot(host.x-f.x,host.y-f.y)
  const host=ripe.reduce((best,item)=>!best||d(item)<d(best)?item:best,undefined)
  const fertile=host&&d(host)<hostRange
  const age=surfaceAge(s,now)
  if(!mature(age))return fertile?3:1
  f.disperse=now+1200
  if(!fertile)return 1
  f.clutch={host:host.id,at:now+210,fell:host.fell||0,rose:aphidHost(s,host)}
  // The location alternates east and west. Keep the same arrival size
  // for both halves of each pair, avoiding a systematic advantage.
  return 1+Math.floor(age/1200)%2
}

export function huntReceipt(s,a){
  if(!s.hunt||a.rival||a.load!=='protein'||a.source<0)return
  const f=s.foods[a.source]
  if(!f||f.heavy)return
  s.hunt.reports[f.id]={x:f.x,y:f.y,time:s.time,worker:a.number,name:f.name+' #'+(f.id+1)}
}

export function restPrey(s,f,crew,a,clue){
  if(s.hunt?.strategy!=='circuit'||s.protein<2||f.kind!=='protein')return false
  // A remote hunt uses the same evidence as the rest of recruitment.
  // Colony map, or a worker on scene, can still count actual insects.
  if(clue&&!canInspect(s,a,f))return clue.restUntil>s.time
  return f.clutch?.at>s.time&&f.amount<=1+crew
}

// An old report can send a free carrier after prey Red has since taken.
// She can still spare the last breeder on arrival and carry the news home.
export function spareBreeder(s,a,f){
  if(!s.recruit||s.recruit.mode==='classic'||a.rival||!autoForager(a)||
     s.focus===f.id)return false
  const p=s.pledge
  if(p?.state==='packing'&&p.source===f.id&&p.packed<p.needed)return false
  return restPrey(s,f,0)
}

export function scouting(s,team){
  if(!s.hunt||s.searchPolicy==='fan')return false
  const limit=s.protein>=2?1:2
  return team.filter(b=>b.task==='scout'||b.outbound?.job==='scout').length>=limit
}

export function huntTarget(s,a){
  const p=s.hunt
  if(p?.strategy!=='circuit'||s.searchPolicy==='fan')return
  // While away, use the same short-range scent allowed to active scouts.
  // Only the entrance can dispatch another check on an old harvest report.
  if(!a.inside){
    const close=s.foods.filter(f=>f.kind==='protein'&&f.amount&&!f.seen&&dist(a,f)<530)
    const nearby=close.sort((f,g)=>dist(a,f)-dist(a,g))[0]
    if(nearby)return {point:point(nearby),why:'Following a savory scent'}
    if(dist(a,s.home)>90&&(!s.shaft||dist(a,s.shaft)>90))return
  }
  const r=Object.values(p.reports).filter(v=>s.time-v.time>=270&&s.time-(v.checked||v.time)>=140)
    .sort((u,v)=>(u.checked||u.time)-(v.checked||v.time))[0]
  if(!r)return
  r.checked=s.time
  p.visits++
  p.last={time:s.time,worker:a.number,guide:r.worker,name:r.name,from:r.time}
  return {point:{x:r.x,y:r.y},why:'Checking '+r.name+' again · Worker '+r.worker+' brought prey from here'}
}

export function huntOrder(s,choice){
  if(!s.hunt||!['circuit','harvest'].includes(choice))return 'Choose a hunting policy'
  s.hunt.strategy=choice
  return choice==='harvest'?'Collect prey as soon as possible':'Recheck productive ground and let insects breed'
}

// A possible hatch is dated news. Even if Red already took the last
// insect, only a fresh observation can correct the news at an entrance.
function hatchNotice(s){
  if(!s.recruit||!s.hunt)return
  for(const f of s.foods){
    const note=s.recruit.reports[f.id]
    if(!(note?.restUntil>s.time-45)||!f.seen||note.time<(f.fell||0)||
       s.ants.some(a=>!a.rival&&!a.inside&&dist(a,f)<180))continue
    const left=Math.ceil(note.restUntil-s.time),age=clock(Math.floor(s.time-note.time))
    const near=s.rival.seen&&dist(f,s.rival)<Math.min(dist(f,s.home),s.shaft?dist(f,s.shaft):Infinity)
    const name=f.name==='Moth'||f.name==='Cricket'?f.name:'Prey'
    const label=name+' #'+(Number(f.id)+1)
    const estimate=left>0?'Possible hatch in '+clock(left):'A hatch may be due'
    return {f,note,left,age,near,label,estimate}
  }
}

function breedingReport(s){
  const r=hatchNotice(s)
  if(!r)return ''
  return '<p>One insect reported at #'+(Number(r.f.id)+1)+' · '+r.age+' ago. '+
    (r.near?'Red’s entrance is closer on the map. ':'')+r.estimate+
    '. Check the site before counting on it.</p>'
}

// A nearby fruit is a lead, not proof. The map knows the positions the
// player has seen. Only the selected worker can count fruit on arrival.
function fruitClue(s,a,r){
  if(!a||a.rival||a.visiting||a.id!==s.player||!r||r.left<=0)return
  const candidates=s.foods.filter(f=>f.seen&&f.kind==='sugar'&&f.name!=='Honeydew'&&dist(f,r.f)<hostRange)
    .sort((f,g)=>dist(f,r.f)-dist(g,r.f))
  if(!candidates.length)return
  const close=f=>!a.inside&&dist(a,f)<180
  const active=candidates.find(f=>f.id===s.focus)
  const fruit=active||candidates.find(close)||candidates[0]
  const other=candidates.find(f=>f!==fruit)
  const name=fruit.name==='Peach'||fruit.name==='Plum'?fruit.name:'Fruit'
  const label=name+' #'+(Number(fruit.id)+1)
  const possible=label+(other?(candidates.length===2?' or #'+(Number(other.id)+1):' or another fruit'):'')
  return {fruit,label,possible,here:close(fruit),focused:!!active}
}

function unavailable(s,a,r,target=r.f){
  if(!a||a.rival||a.visiting||a.id!==s.player)return 'Select your worker first.'
  if(a.load)return 'Unload before checking the report.'
  if(a.health<1||a.task==='flee'||a.cooldown>s.time)return 'Let your worker recover first.'
  if(target.alarm>s.time)return 'Trail alarm. Wait to check this site.'
  if(a.haul||a.resumeWork||a.grip||a.inspecting||a.errand||a.nextJob||a.afterDrop||
     s.satellite?.inner===a.id||s.satellite?.outer===a.id||
     s.group?.members?.some(m=>m.id===a.id)||s.group?.mode==='follow'&&s.group.lead===a.id||
     s.opening?.active&&s.opening.id===a.id||s.pledge?.state==='packing'&&s.pledge.emigrant===a.id||
     !['idle','scout','forage'].includes(a.task)||a.task==='forage'&&(!a.auto||a.source===r.f.id))
    return 'Finish the current trip or select a free worker.'
  return ''
}

export function hatchHint(s,a){
  if(!s.hunt||!s.recruit||!a||s.incursion||s.searchNest||s.group||
     s.pledge?.state==='packing'||s.protein<2||s.hungry)return
  const r=hatchNotice(s)
  if(!r||pantryTime(s,s.ants.filter(b=>!b.rival).length)<90)return
  if(!a.auto||s.focus>=0){
    const clue=fruitClue(s,a,r)
    if(!clue||unavailable(s,a,r,clue.fruit))return
    if(clue.here&&!a.auto&&a.task==='idle')
      return [clue.label+' · '+Number(clue.fruit.amount)+' left',clue.focused?
        'A hatch may need 2 loads. Restore balance in Orders to stop the rush.':
        'A hatch may need 2 loads. T returns you to Auto.','orders']
    if(clue.focused&&a.auto)
      return ['Possible host · '+clue.label,'The rush could cost a hatch. Leave 2 loads. Open Orders to inspect.','orders']
    return
  }
  if(unavailable(s,a,r)||s.time-r.note.time>45&&r.left>25)return
  return [r.estimate,r.label+' · one reported '+r.age+' ago. Open Orders to check once.','orders']
}

const tripKey=(s,a,r)=>['checkPrey',s.seed,a.id,r.f.id,r.note.time].join(':')
const inspectKey=(s,a,r,f)=>['inspectFruit',s.seed,a.id,r.f.id,r.note.time,f.id,s.focus+1].join(':')

export function hatchOrders(s,a,button){
  const r=hatchNotice(s)
  if(!r)return ''
  const block=unavailable(s,a,r)
  const warning=(r.near?'Red’s entrance is closer. ':'')+(s.protein>=6?'Auto has enough protein. ':'')
  const clue=fruitClue(s,a,r)
  const inspect=clue&&!clue.here&&!unavailable(s,a,r,clue.fruit)?
    button(inspectKey(s,a,r,clue.fruit),'Inspect #'+(Number(clue.fruit.id)+1),'map'):''
  const warningFruit=clue?'<span class="detail">'+(clue.here?
    clue.label+' · '+Number(clue.fruit.amount)+' left here. A hatch may need 2 loads.':
    'Possible host · '+clue.possible+'. Leave 2 loads.'+
    (inspect?' Inspect without picking up.':clue.fruit.alarm>s.time?' Fruit alarm.':''))+'</span>':''
  return '<div class="orderReport" data-hatch="'+Number(r.f.id)+'"><div><b>'+r.label+' · '+r.estimate+
    '</b><span class="detail">One insect reported '+r.age+' ago. '+warning+
    '</span><span class="detail">'+(block||'Takes one if found. New alarms won’t stop her. R retreats.')+'</span>'+warningFruit+'</div>'+inspect+
    (block?'':button(tripKey(s,a,r),'Check once','ant','primary'))+'</div>'
}

// Preserve an explicit trip even if the distant insect has gone. An
// ordinary click on an empty patch still has its original behavior.
export function checkPrey(s,a,key,harvest,notify,surface){
  const r=hatchNotice(s)
  const clue=fruitClue(s,a,r)
  if(clue&&!clue.here&&key===inspectKey(s,a,r,clue.fruit)){
    const block=unavailable(s,a,r,clue.fruit)
    if(block)return notify(s,block)
    a.auto=false
    a.source=-1
    return surface(s,a,clue.fruit,'move','Checking '+clue.label+' · no pickup')
  }
  if(!r||key!==tripKey(s,a,r))return notify(s,'Report or worker changed. Check Orders.')
  const block=unavailable(s,a,r)
  if(block)return notify(s,block)
  a.auto=false
  harvest(s,a,r.f,'Checking the insect report')
}

export function huntHTML(s){
  const p=s.hunt
  if(!p)return ''
  const last=p.last
  const name=String(last?.name).replace(/[^a-zA-Z0-9 #]/g,'')
  const old=last?'Worker '+Number(last.worker)+' set out to check '+name+' for fresh prey after Worker '+
    Number(last.guide)+' brought protein home from there '+clock(Math.max(0,Math.round(last.time-last.from)))+' earlier.':
    'Carriers remember catches for an hour. Scouts can revisit old patches even after the insects are gone.'
  const policy=p.strategy==='circuit'
  const local=s.foods.find(f=>f.amount&&f.clutch?.at>s.time&&f.seen&&
    s.ants.some(a=>!a.rival&&!a.inside&&dist(a,f)<180))
  const observed=local?'<p>Patch '+(local.id+1)+' · another hatch possible in '+clock(Math.ceil(local.clutch.at-s.time))+
    (local.clutch.rose?' if the aphids stay plentiful.':' if the fruit lasts.')+'</p>':''
  const heard=local?'':breedingReport(s)
  const show=local||heard||last&&s.time-last.time<90
  const fan=s.searchPolicy==='fan'&&policy?' Fan out takes priority over revisits.':''
  return '<details'+(show?' open':'')+'><summary>Hunting · '+(policy?'Rest and revisit':'Harvest immediately')+'</summary><p>'+old+'</p>'+
    observed+heard+'<p>'+(policy?'With two protein in reserve, free workers leave one insect to breed.':'Workers can take the last insect before it breeds.')+
    ' After 3:30 near ripe fruit'+(s.habitat==='garden'?' or a healthy aphid colony':'')+', two more can emerge. Red can take them too.'+fan+'</p>'+
    '<button data-act="hunt:'+(policy?'harvest':'circuit')+'">'+(policy?'Harvest immediately':'Rest and revisit')+'</button></details>'
}
