import {guardReserve} from '../server/gate-rules.js'
import {riverLocator} from './frontier-locator.js'
import {landmarks,landmark,approach,occupiedBanks} from './frontier-landmarks.js'
import {rememberRepeat} from './frontier-rotation.js'
import {rememberWillow} from './frontier-crossing.js'
import {yardHabit} from './first-route.js'
import {recommendation,branchAdvice} from './frontier-practice.js'
// A local memory for the flight screen. Keep raw saves out of network code.
const names={trail:'Pavement ant',guard:'Red wood ant',seed:'Red harvester',fungus:'Leafcutter'}
export function departure(realm){
  const s=realm?.nodes?.find(n=>n.id==='home')?.sim
  const first=s?.history?.firsts?.store?.time
  if(s?.over||!Number.isFinite(first)||first<0||!Object.hasOwn(names,realm.species))return null
  const minute=Math.floor(first/60)+':'+String(Math.floor(first%60)).padStart(2,'0')
  const role=recommendation(realm)
  const habit=s.history.won&&yardHabit(s)
  return rememberRepeat(realm,rememberWillow(realm,{...(habit?{habit}:{}),...(role?{role}:{}),species:realm.species,label:names[realm.species],minute,summer:!!s.history.won}))
}

export function invitation(flight,scene,button){
  return `<article class="f-intro"><div class="f-scene">${scene}</div>
    <small>${flight.label} · FIRST DELIVERY AT ${flight.minute}</small>
    <h2>Beyond your yard</h2>
    <p>${branchAdvice(flight.role)||(flight.summer?'Your workers made it through the heat.':'Your workers found their way home.')} Your yard stays safe and paused here. Shared nests can fall even while you’re away.</p>
    <p>This experiment plays at site level. Choose a landing, then manage guards and supplies between nests.</p>
    <p>Join or resume. Your crew can forage once, post two guards, nurse three times and choose the ${flight.label} charter. An established colony keeps its charter.</p>
    ${button('join','Connect and send nursery orders',true)}
    ${button('manual','Connect and choose orders myself')}
    <p class="f-brief">The server saves progress with a browser cookie. Other players see your colony name and public actions. Your solo save, stores and location stay private.</p></article>`
}

// Recommendations only use visible neighbors. A hidden guard count never
// turns into a claim that a rival is weak or that a landing is safe.
export function options(s,role){
  const sites=s.nodes.filter(n=>n.region===s.region&&!n.owner).map(n=>{
    const near=s.nodes.filter(m=>n.links.includes(m.id))
    const rivals=near.filter(m=>m.owner).length
    const room=near.length-rivals
    const gate=role==='relay' && near.find(m=>m.region!==n.region)
    return {n,room,rivals,...(gate?{gate}:{})}
  })
  const patches=sites.filter(x=>x.n.patch).sort((a,b)=>b.n.yield-a.n.yield)
  const approaches=sites.filter(x=>landmark(x.n))
  const alternative=sites.filter(x=>!x.n.patch&&!landmark(x.n)).sort((a,b)=>
    Number(!!b.gate)-Number(!!a.gate)||Number(b.n.id===s.me?.landing?.id)-Number(a.n.id===s.me?.landing?.id)||a.rivals-b.rivals||b.room-a.room||b.n.yield-a.n.yield)[0]
  return [...patches,alternative,...approaches].filter(Boolean)
}

// Only describe the part of another colony's journey visible on this patch.
// A bend does not identify the crop. A worker can be recalled before pickup.
export function cropRace(s,field){
  if(!field?.cover)return ''
  const main=field.crops[0]
  let soon=Infinity,moving=false
  for(const [i,a] of field.workers.entries()){
    const leg=a?.leg
    if(!leg||!a.away||a.owner===s.me.id||a.load||leg.end<=s.tick||leg.blocked)continue
    if(leg.wait)return 'Rival waiting at '+main.name.toLowerCase()
    const at=p=>leg.to.x===p.x&&leg.to.y===p.y
    if(at(main))soon=Math.min(soon,leg.end)
    else if(!at(field.gates[i])&&!field.crops.some(at))moving=true
  }
  if(soon<Infinity)return 'Rival to '+main.name.toLowerCase()+' · '+(soon-s.tick)+'s'
  return moving?'Rival moving':''
}

// A turn can become a race only after a public leg points at the
// actual seed. Its destination is visible, its later waypoints are not.
export function seedRace({f,i,tick}){
  const here=f.workers[i]
  const heading=a=>a?.away&&!a.load&&a.leg?.end>tick&&!a.leg.blocked&&!a.leg.wait
  if(!heading(here)||here.returning)return
  const same=(a,p)=>Math.hypot(a.leg.to.x-p.x,a.leg.to.y-p.y)<1
  const seed=f.crops.find((p,j)=>j>0&&same(here,p))
  if(!seed||seed.until>tick)return
  const ours=here.leg.end
  let theirs=Infinity
  for(const a of f.workers)if(heading(a)&&a.owner!==here.owner&&same(a,seed))
    theirs=Math.min(theirs,a.leg.end)
  if(!Number.isFinite(theirs)||seed.ready>Math.min(ours,theirs))return
  const where=seed.x<450?'West seed':'East seed'
  const times=where+' · You in '+(ours-tick)+'s · Rival in '+(theirs-tick)+'s. '
  if(ours===theirs)return times+'Tied approach. Pickup priority rotates.'
  if(ours>theirs)return times+(here.auto?'Recall stops repeats.':'Home calls her back.')+
    ' Teach keeps a detour if she delivers.'
  return times+'First pickup empties the cache, even if the load is lost later.'
}

export function conditions(n){
  if(!n.footing)return ''
  const {cover,occupied}=n.footing
  const title={marsh:'Nectar · Floods in rain',roots:'Fruit · Skirt the stumps',scrub:'Seed head · Heat closes shortcuts'}[cover]
  return title+' · '+(occupied?occupied+' other '+(occupied===1?'nest':'nests'):'First nest here')
}

export function landings(s,esc,button,role,willow=false){
  const items=options(s,role)
  const region=s.regions.find(r=>r.id===s.region)
  const suggested=s.me.landing
  const next=!items.length && suggested && suggested.region!==region.id?suggested.region:(region.id===4?0:4)
  const other=s.regions.find(r=>r.id===next)
  const cards=items.map(({n,rivals,room,gate})=>{
    const food=n.patch==='shore'?'salmonberry':'fig'
    const water=approach(n,s.tick)
    const goal=gate?'Trade across the border with '+esc(gate.name)+' once both ends are friendly.':n.patch?'Lead a worker to the '+food+' or collect a nearby seed.':'Guide a worker to the stores for relief, or forage against other nests.'
    return `<section><small>${water?'MAPPED WATER':gate?'TRADE CROSSING':n.patch?'WORKER TRAIL':'REGIONAL STRATEGY'}</small>
      <h3>${esc(n.name)} · +${n.yield} yield</h3>
      <div class="f-brief">${room} wild links · ${rivals} occupied links</div>
      ${n.footing?'<div class="f-brief">'+conditions(n)+'</div>':''}
      ${water||'<p>'+goal+'</p>'}${button('settle:'+n.id,'Found at '+esc(n.name)+' · 8 stock',items.some(o=>o.gate)?!!gate:!!n.patch,s.me.stock<8)}</section>`
  })
  return `<article class="f-flight"><small>${esc(region.name)} · ${s.me.stock} STOCK</small>
    <h2>Choose your first trail</h2>
    <p>Each nest starts with five guards. Other colonies can attack here. Your old yard stays safe.</p>
    <div>${cards.join('')||(suggested?'<p>No wild sites left here. Try '+esc(suggested.name)+' in '+esc(other?.name)+'.</p>':'<p>No wild sites left here. Look for a new landing on the map.</p>')}</div>
    ${occupiedBanks(s,button)}
    ${riverLocator(s,button,true,willow)}
    <footer class="f-options">
    ${other&&!landmarks.some(l=>l.region===other.id)?button('region:'+other.id,'Explore '+esc(other.name)):''}
    ${button('browse','Choose on the map')}</footer></article>`
}

// Teach uses the last successful manual path. The latest attempt can
// have flooded, and a spilled ration does not change the seed site's path.
export function firstTrip(worker,field,guards,tick,race='',spare){
  const end=worker?.route?.at(-1)
  const crop=end&&field.crops.find(c=>Math.hypot(c.x-end.x,c.y-end.y)<1)
  const place=!crop?'last delivery site':crop===field.crops[0]?crop.name.toLowerCase():
    (crop.x<450?'left':'right')+' seed site'
  const reserve=guards<=guardReserve?
    'Auto needs a sixth guard to leave. '+guards+' here now.':''
  if(worker?.away&&spare?.length){
    const tip=spare.at(-1)
    const target=field.crops.find(c=>Math.hypot(c.x-tip.x,c.y-tip.y)<1)
    if(target){
      const where=target===field.crops[0]?target.name.toLowerCase():(target.x<450?'west':'east')+' seed site'
      const action=worker.returning?(worker.load?'Bringing a load home from':'Returning empty from'):'Heading to'
      return 'Spare trail · '+action+' the '+where+'. '+(worker.auto?'Primary trail · '+place+'.':'Repeats stopped.')
    }
  }
  if(worker?.auto){
    const next=!worker.away&&reserve?reserve:
      !worker.away&&!worker.wait&&!worker.duty&&crop?.ready>tick&&!(worker.retry>tick)?
        'Food returns in '+(crop.ready-tick)+'s.':'The trail stays active while you’re away.'
    return 'The crew knows the path to the '+place+'. '+next
  }
  if(worker?.returning)return worker.load?'She’s bringing the load home on her own. Then choose Teach trail to repeat her route.':
    'She’s returning empty. Only a successful delivery saves a new path.'
  if(worker?.away)return 'One guard is foraging. Steer around obstacles. She returns on her own after pickup.'
  if(end){
    const note=crop!==field.crops[0]||field.cover?(reserve||'Auto leaves at least five guards at home.'):field.coast?'Packing fruit is optional.':'Reserving a fig is optional.'
    return 'Delivered '+worker.trips+(worker.trips===1?' load':' loads')+'. Teach trail repeats her last successful path to the '+place+'. '+note
  }
  if(race){
    const food=field.crops[0],left=food.ready-tick
    const alternative=field.crops.slice(1).every(p=>p.ready<=tick)?'Click Seed for a short trip':'Check both seed sites'
    const choice=left>0?'The '+food.name.toLowerCase()+' returns in '+left+'s.':'First to the '+food.name.toLowerCase()+' gets it.'
    return 'First delivery · '+race+'. '+choice+' '+alternative+'.'
  }
  return 'First delivery · Click Seed for a short trip or race for the '+field.crops[0].name.toLowerCase()+'. She returns on her own. Teach trail repeats the path.'
}
