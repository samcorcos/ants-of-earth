import {dist,point} from './terrain.js'
import {autoForager} from './staffing.js'
// After the opening, a small group of insects colonizes fallen fruit. If
// at least one remains with the same fermenting host a second group emerges.
// Game clocks and yields stand in for many insect lifecycles.
export function aphidHost(s,f){
  return !!(s.hunt&&s.habitat==='garden'&&f?.id===3&&s.ecology?.rose?.aphids>=4)
}
const protectedSite=(s,f)=>s.ants.some(a=>a.source===f.id&&
  (a.load||a.task==='forage'||a.task==='waiting'||a.outbound?.job==='forage'))
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')

export function preyStep(s,now){
  if(s.player===-1||now<4500||now%30)return
  const p=s.hunt??={strategy:'circuit',reports:{},visits:0}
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
  for(const key in p.reports)if(s.time-p.reports[key].time>3600)delete p.reports[key]
  if(p.last&&s.time-p.last.time>3600)delete p.last
}

export function settlePrey(s,f,ripe,now){
  const d=host=>Math.hypot(host.x-f.x,host.y-f.y)
  const host=ripe.reduce((best,item)=>!best||d(item)<d(best)?item:best,undefined)
  const fertile=host&&d(host)<800
  if(!s.hunt)return fertile?3:1
  f.disperse=now+1200
  if(!fertile)return 1
  f.clutch={host:host.id,at:now+210,fell:host.fell||0,rose:aphidHost(s,host)}
  // The location alternates east and west. Keep the same arrival size
  // for both halves of each pair, avoiding a systematic advantage.
  return 1+Math.floor(now/1200)%2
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
  if(clue&&(a.inside||dist(a,f)>=180))return clue.restUntil>s.time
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

function breedingReport(s){
  if(!s.recruit||s.protein<2||s.hunt.strategy!=='circuit')return ''
  // The projected hatch can outlast the count. Keep a short reminder
  // to check the site. Neither a hatch nor the fate of the host is known.
  for(const f of s.foods){
    const note=s.recruit.reports[f.id]
    if(!(note?.restUntil>s.time-45)||!f.seen||note.time<(f.fell||0)||
       s.ants.some(a=>!a.rival&&!a.inside&&dist(a,f)<180))continue
    const left=Math.ceil(note.restUntil-s.time)
    const near=s.rival.seen&&dist(f,s.rival)<Math.min(dist(f,s.home),s.shaft?dist(f,s.shaft):Infinity)
    return '<p>One insect reported at #'+(f.id+1)+' · '+clock(Math.floor(s.time-note.time))+' ago. '+
      (near?'Red’s entrance is closer on the map. ':'')+
      (left>0?'Possible hatch in '+clock(left)+'. Check then or harvest immediately to race Red.':
        'A hatch may be due. Check the site before counting on it.')+'</p>'
  }
  return ''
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
