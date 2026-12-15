import {freeTender} from './staffing.js'
import {ledge,sweep,drawSunrise} from './sunrise.js'
import {pullStep,dropLeaf,drawLitter,vent} from './litter.js'
import {watchStep,drawWatch} from './mesquite.js'
import {pacificWatch} from './pacific-pace.js'
import {biasOf} from './worker-traits.js'
import {kitchenStep,kitchenExposure,kitchenOrders,kitchenOrder,drawKitchen} from './kitchen.js'
import {roseStatus,roseStep,roseCommunity,tendRose,drawRose} from './rose.js'
// Deliberately compressed ecological cycles. Patches retain their simulation
// IDs so discovery, competition, carrying and orders use ordinary worker AI.
import {beach,drawTide,drawRiver,riverWet,onBridge} from './locality.js'
import {dist, point, route} from './terrain.js'

const cycle = 150
const bank = vent
const titles = {
  garden:'The rose stem', house:'Kitchen traffic', creek:'American River bend',
  desert:'Dry wash', forest:'Damp litter', coast:'Monterey Bay'
}
const policies = {
  garden:['Protect aphids','Release tender'],
  house:['Hide at breakfast','Risk the counter'],
  creek:['Staff the high bank','Release porter'],
  desert:['Rest at noon','Work in the sun'],
  forest:['Vent the nest','Seal vents'],
  coast:['Recall at high tide','Forage through tide']
}
const valid = id => Object.hasOwn(titles,id)
const group = s => s.ants.filter(a=>!a.rival)
const phase = (s,t) => {
  switch(s.habitat){
    case 'garden': return t>=105?'Rain':s.ecology?.rose?.beetle?'Ladybirds':'Bloom'
    case 'house': return t<65?'Quiet':t<115?'Breakfast':'Crumbs'
    case 'creek': return t<65?'Low water':t<100?'Water rising':'Flood'
    case 'desert': return t<45?'Dawn':t<115?'Noon':'Dusk'
    case 'forest': return t<50?'Dew':t<105?'Spore bloom':'Dry air'
    case 'coast': return t<60?'Low tide':t<90?'Tide rising':'High tide'
  }
}

function report(s,text,kind='info'){
  s.message=text
  s.events.push({time:s.time,text,kind})
  if(s.events.length>40) s.events.shift()
}

function achieve(s,text){
  if(s.ecology.success)return
  s.ecology.success=true
  report(s,text)
}

function spill(s,kind,count,text){
  const lost=Math.min(s[kind],count)
  s[kind]-=lost
  if(!lost)return
  s.ecology.loss+=lost
  report(s,text+' · lost '+lost+' '+kind,'alarm')
}

function replenish(f,count){
  f.amount=Math.max(f.amount,count)
  f.max=Math.max(f.max,f.amount)
}

// The returning worker must actually have unloaded. Sampling once per second
// is sufficient as pantry handling alone takes three seconds.
function receipts(e,ants){
  const delivered=[],inbound={}
  for(const a of ants){
    const prev=e.inbound[a.id]
    if(prev&&a.career?.delivered>prev.delivered) delivered.push(prev.id)
    if(a.load)inbound[a.id]={id:a.source,delivered:a.career?.delivered||0}
  }
  e.inbound=inbound
  return delivered
}

export function prepareHabitat(s,id){
  s.habitat=id
  if(!valid(id)) return
  if(s.ecology?.id===id)return
  const e=s.ecology={id,age:0,phase:phase(s,0),fraction:0,policy:false,loss:0,
    success:false,inbound:{},staff:null,exposure:0,harvest:0,secured:false,
    swept:false,dues:0,breakfast:0,fed:s.stats.fed,dew:false}
  const fruit=s.foods[0]
  if(id==='garden'){
    Object.assign(s.foods[3],{name:'Honeydew',amount:2,max:6})
    fruit.amount=fruit.max=7
  }
  if(id==='house'){
    fruit.name='Jam'
    fruit.amount=fruit.max=36
  }
  if(id==='creek'){
    e.policy=true
    // Keep the far-bank cricket accessible via the log on every new board.
    Object.assign(s.foods[11],{x:810,y:1840})
  }
  if(id==='desert'){
    fruit.amount=fruit.max=5
    e.policy=true
  }
  if(id==='coast') {
    e.policy=true
    s.foods[2].name='Stranded beetle'
  }
}

// Reserve an actual available worker, never an abstract fraction of labor.
// Give way immediately to player intervention, a change of job or a retreat.
function release(s){
  const e=s.ecology
  const a=s.ants.find(b=>b.id===e.staff)
  if(a?.errand && a.reason===a.errand&&a.auto){
    Object.assign(a,{task:'idle',wait:0,path:[],target:null,reason:'Released from habitat duty'})
  }
  if(a) delete a.errand
  e.staff=null
}

function staff(s,ants,target,description){
  const e=s.ecology
  let a=ants.find(b=>b.id===e.staff)
  if(a&&(!a.auto||a.reason!==a.errand)){
    delete a.errand
    a=null
    e.staff=null
  }
  if(!e.policy||ants.length<2&&!(s.habitat==='forest'&&e.practice&&s.sugar>=5)){
    release(s)
    return false
  }
  if(!a){
    a=ants.find(freeTender)
    if(!a)return false
    e.staff=a.id
    Object.assign(a,{source:-1,task:'move',target:point(target),path:route(s,a,target),
      progress:0,reason:description,errand:description})
  }
  if(dist(a,target)<18){
    Object.assign(a,{task:'guard',wait:3,path:[],target:null,moving:false})
    return true
  }
  return false
}

export function ecologyOrder(s,action){
  const e=s.ecology
  if(!valid(s.habitat)||!e||s.over)return false
  const id=typeof action==='string'?action:action?.id
  if(s.habitat==='house'&&kitchenOrder(s,id,report))return true
  if(s.habitat==='garden'&&id==='thin'){
    const r=roseCommunity(e)
    r.thin=!r.thin
    report(s,r.thin?'Free haulers will collect at four drops unless focused elsewhere':'Honeydew left to ordinary demand')
    return true
  }
  if(id==='policy'){
    if(s.habitat==='forest'){
      e.ventChoice=true
      if(e.policy){
        if(e.pull!=null)dropLeaf(s)
        delete e.hand
      }
    }
    e.policy=!e.policy
    if(!e.policy) release(s)
    report(s,policies[s.habitat][Number(!e.policy)])
    return true
  }
  if(id==='wall'&&s.habitat==='coast'&&!e.secured&&s.sugar>=3&&e.phase!=='High tide'){
    e.secured=true
    s.sugar-=3
    report(s,'Shell breakwater up for one tide · beach loads protected')
    return true
  }
  if(id==='levee'&&s.habitat==='creek'&&s.sugar>=2&&!e.secured&&e.phase!=='Flood'){
    s.sugar-=2
    e.secured=true
    release(s)
    report(s,'Earth dam raised for the next flood')
    return true
  }
  if(id==='hide'&&s.habitat==='house'&&!e.swept&&s.sugar>=2&&e.exposure>0){
    s.sugar-=2
    e.exposure=0
    report(s,'Kitchen scent masked')
    return true
  }
  return false
}

// Local alarm scent discourages new journeys while leaving existing routes
// and explicit player instructions intact. Never erase a longer rival alarm.
function warn(s,f){
  f.alarm=Math.max(f.alarm||0,s.time+2)
}

function garden(s,e,ants,delivered,t){
  const stem=s.foods[3], fruit=s.foods[0]
  // Generic fruit falls can reuse a depleted sugar patch after 30 minutes.
  // A rose stem remains an aphid site, never a 20-load peach.
  if(stem.max!==6)Object.assign(stem,{amount:2,max:6})
  staff(s,ants,stem,'Protecting aphids')
  const r=roseCommunity(e)
  const guarding=ants.filter(a=>!a.inside&&!a.load&&dist(a,stem)<90).length
  const contested=s.ants.some(a=>a.rival&&!a.inside&&dist(a,stem)<110)
  r.guards=contested?0:guarding
  e.guarded=r.guards>0
  roseStep(s,t,stem,report)
  e.phase=phase(s,t)
  if(t===0){
    replenish(fruit,7)
    replenish(stem,Math.min(2,r.aphids))
    e.harvest=0
  }
  // Aphids feed on plant sap, with or without ants. Unattended dew
  // dries quickly here. A guard keeps more aphids alive and the ants
  // can gather a larger store. These collection rates are game rules.
  r.fresh=Math.min(stem.amount,r.fresh||0)
  if(!e.guarded&&r.aphids&&t<105&&!stem.amount){
    r.exposed=(r.exposed||0)+r.aphids
    if(r.exposed>=180){
      stem.amount=1
      r.exposed=0
    }
  }else r.exposed=0
  if(e.guarded&&r.aphids&&t<105){
    const adapted=!['seed','fungus'].includes(s.lineage?.species)
    if((e.dues+=r.aphids)>=(adapted?60:120)){
      e.dues=0
      if(stem.amount<6){
        e.dew=true
        r.fresh++
        stem.amount++
      }
    }
  }
  r.lastDrops=stem.amount
  if(r.beetle&&!r.beetle.retreat&&!e.guarded)warn(s,stem)
  if(t===105){
    if(s.focus===fruit.id)s.focus=-1
    report(s,'Rain washed away the peach. Honeydew can last until bloom.','alarm')
  }
  if(t>=105){fruit.amount=0;warn(s,fruit)}
  e.harvest+=delivered.filter(id=>id===fruit.id).length
  if(r.banked)achieve(s,'Fresh honeydew reached the nest from a guarded rose')
  if(e.harvest>=4&&t<105) achieve(s,'Four fruit loads secured before the rain')
}

function kitchen(s,e,ants,delivered,t){
  const jam=s.foods[0]
  const active=t>=65&&t<115
  if(t===0){
    e.exposure=0
    e.swept=false
    e.harvest=0
    e.breakfast=0
    replenish(jam,36)
  }
  kitchenStep(s,ants,t,report)
  if(e.swept)jam.amount=0
  if(active&&e.policy)warn(s,jam)
  if(active&&!e.swept){
    e.exposure=Math.min(100,e.exposure+kitchenExposure(s,ants))
    if(e.exposure>=100){
      e.swept=true
      jam.amount=0
      if(s.focus===jam.id)s.focus=-1
      s.trails=[]
      e.loss++
      report(s,'Footsteps! The jam was wiped away until the next quiet spell.','alarm')
    }
  }
  const loads=delivered.filter(id=>id===jam.id).length
  if(loads&&!e.swept){
    // Condensed sugar is worth an extra unit, even outside breakfast.
    s.sugar+=loads
    e.harvest+=loads
    if(active)e.breakfast+=loads
  }
  if(t===115&&!e.swept&&(e.harvest>=3||e.breakfast>0)){
    achieve(s,'A safe jam trail survived breakfast')
  }
}

// Assess the line a worker would follow from the nest. A player can keep
// a flooded route open by drawing bends at both ends of the driftwood.
function crossesWater(s,f){
  const planned=f.planned&&f.planned.placed>=(f.fell||0)
  const path=planned?f.planned.path:f.taught&&f.line?.length?[s.home,...f.line]:[s.home,...route(s,s.home,f)]
  for(let i=1;i<path.length;i++){
    const a=path[i-1], b=path[i], count=Math.ceil(dist(a,b)/12)
    for(let j=1;j<=count;j++){
      const p={x:a.x+(b.x-a.x)*j/count,y:a.y+(b.y-a.y)*j/count}
      if(riverWet(p)&&!(s.sunrise&&ledge(p)))return true
    }
  }
  return false
}

function creek(s,e,ants,t){
  if(t===0)e.secured=false
  if(t<100&&!e.secured){
    if(staff(s,ants,bank,'Moving stores to high ground')){
      e.secured=true
      report(s,'Porter secured the high bank before the flood')
    }
  }
  if(t===100){
    release(s)
    if(!e.secured)spill(s,'sugar',Math.ceil(s.sugar/2),'Flood reached the lower pantry')
    else if(!s.sugar&&!e.success)report(s,'The high bank is empty · bring sugar or send a convoy before the flood recedes','alarm')
  }
  if(t>=100){
    // One protected sugar is the smallest useful success. With half of
    // stores lost, rounded up, that last unit would otherwise be gone.
    if(e.secured&&s.sugar>0)achieve(s,t===100?'The pantry stayed dry through a flood':'The high bank sheltered fresh supplies')
    for(const f of s.foods)if(f.seen&&f.amount&&crossesWater(s,f))warn(s,f)
    for(const a of ants){
      if(s.sunrise)sweep(s,a,report)
      // Sample both sides of the log. Turning round at the midpoint
      // never counts as a safe crossing.
      if(a.load&&onBridge(a)&&a.y>=1500)a.onLog=true
      if(a.onLog&&onBridge(a)&&a.y<=1320)a.bridgeLoad=true
      if(!a.load||!onBridge(a))delete a.onLog
    }
  }
}

function desert(s,e,ants,t){
  const heat=t>=45&&t<115
  if(heat){
    if(e.policy)for(const f of s.foods)if(f.x>1250)warn(s,f)
    const outside=ants.filter(a=>!a.inside&&a.x>1250)
    // Additional worker-seconds of upkeep in exposed ground.
    for(const a of outside)s.energy+=Math.max(.5,2-biasOf(s,a))
  }
  if(t===115&&s.sugar>=5&&ants.length>=3)achieve(s,'The colony made it to dusk with five sugar in reserve')
}

const ventTime=10
function forest(s,e,ants,t){
  if(t===0){
    e.secured=false
    e.fed=s.stats.fed
    e.vented=0
    delete e.salvage
    delete e.leaf
    delete e.hand
  }
  // A demonstrated shift can position a worker before the next bloom.
  // It gives no credit until the spores arrive, and still needs actual labor.
  if(t>=(e.practice?40:50)&&t<105&&e.policy&&!(e.vented>=ventTime)){
    staff(s,ants,bank,'Clearing damp leaf litter')
  }
  if(t===105){
    release(s)
    if(e.pull!=null)dropLeaf(s)
    if(e.vented>=ventTime&&(e.policy||e.hand)){
      // Ventilation protects the existing pantry at every stock level.
      // Passive salvage uses the usual Auto target. It cannot reduce a
      // saved surplus, cancel a delivery or limit deliberate foraging.
      const l=s.lineage
      if(l?.species==='fungus'){
        const space=l.economy.garden<12
        if(space)l.economy.garden++
        e.salvage=space?'One clipping for the fungus bed':'Leaf stores full · clipping left behind'
      }else{
        const needed=s.protein<6
        if(needed)s.protein++
        e.salvage=needed?'One prey meal stored':'Six meals covered · prey escaped'
      }
      achieve(s,'Mold avoided · '+e.salvage)
    }else if(s.protein) spill(s,'protein',Math.ceil(s.protein/2),'Mold spoiled the stores')
    else if(s.stats.fed-e.fed>=2)achieve(s,'Brood fed before mold could spoil the stores')
  }
}

function coast(s,e,ants,delivered,t){
  if(t===0){
    e.harvest=0
    replenish(s.foods[2],8)
    e.secured=false
  }
  pacificWatch(s,e,t)
  if(t>=60&&e.policy&&!e.secured)for(const f of s.foods)if(beach(f))warn(s,f)
  if(t>=90&&!e.secured){
    for(const a of ants)if(!a.inside&&a.load&&beach(a)){
      a.load=null
      a.job='enter'
      a.reason='Returning empty after high tide'
      e.loss++
      report(s,'A wave swept a load off the wrack line','alarm')
    }
  }else{
    const loads=delivered.filter(id=>beach(s.foods[id])).length
    if(loads){
      s.sugar+=loads
      e.harvest+=loads
      if(e.harvest>=2)achieve(s,'Beach harvest secured · one extra sugar per dry load')
    }
  }
}

function advance(s){
  const e=s.ecology, t=++e.age%cycle
  const ants=group(s)
  if(s.habitat==='creek')for(const a of ants){
    if(a.bridgeLoad&&a.career?.delivered>e.inbound[a.id]?.delivered){
      s.sugar++
      e.harvest++
      report(s,'Dry crossing · a load over the log earned one extra sugar')
      if(t>=100)achieve(s,'A load crossed the log and reached the pantry during the flood')
    }
    if(!a.load)delete a.bridgeLoad
    if(t<100||!a.load)delete a.onLog
  }
  const delivered=receipts(e,ants)
  if(s.mesquite)watchStep(s,delivered,report)
  e.phase=phase(s,t)
  switch(s.habitat){
    case 'garden':return garden(s,e,ants,delivered,t)
    case 'house':return kitchen(s,e,ants,delivered,t)
    case 'creek':return creek(s,e,ants,t)
    case 'desert':return desert(s,e,ants,t)
    case 'forest':return forest(s,e,ants,t)
    case 'coast':return coast(s,e,ants,delivered,t)
  }
}

export function tickHabitat(s,dt=1/30){
  if(!valid(s.habitat)||!s.ecology||s.over)return
  // Enter the guard task before a normal move completes and clears its
  // reason. This keeps the porter available through the entire danger window.
  const e=s.ecology
  if(e.staff!=null){
    const a=s.ants.find(b=>b.id===e.staff)
    if(!a?.auto||a.reason!==a.errand||a.inside) release(s)
    if(a?.errand&&a.reason===a.errand&&a.task==='move'&&a.target&&dist(a,a.target)<18){
      Object.assign(a,{task:'guard',wait:3,path:[],target:null,moving:false})
    }
    if(a?.errand&&a.reason===a.errand&&a.task==='guard'&&a.auto){
      a.wait=3
      if(s.habitat==='garden')tendRose(s,a,dt)
      // Give credit only for time physically at the vent. Interrupted shifts
      // can resume in this bloom. Once cleared, free the worker for other jobs.
      if(s.habitat==='forest'&&e.policy&&e.phase==='Spore bloom'&&dist(a,bank)<18){
        e.vented=(e.vented||0)+dt
      }
    }
  }
  if(s.habitat==='forest'&&e.phase==='Spore bloom'&&!e.secured){
    if(e.pull!=null)pullStep(s,dt)
    if(e.vented>=ventTime-1e-8){
      e.vented=ventTime
      e.secured=true
      release(s)
      if(e.pull!=null)dropLeaf(s)
      report(s,'Vent cleared · keep it open until the bloom ends')
    }
  }
  s.ecology.fraction+=dt
  while(s.ecology.fraction>=1-1e-8){
    s.ecology.fraction-=1
    advance(s)
  }
}

export function ecologyView(s){
  if(!valid(s.habitat)||!s.ecology)return null
  const e=s.ecology,t=e.age%cycle
  const actions=[{id:'policy',label:policies[s.habitat][Number(e.policy)]}]
  let detail
  switch(s.habitat){
    case 'garden':
      actions.push({id:'thin',label:e.rose?.thin?'Stop extra harvesting':'Collect at 4 drops'})
      detail=roseStatus(e)+' · '+s.foods[3].amount+'/6 drops. '+
        (e.success?'':'Bank 4 peach loads before 105s ('+e.harvest+'/4) or deliver fresh honeydew from the guarded stem. '+
          (s.ants.some(a=>a.roseDrop&&a.load)?'Fresh drop on the way. ':
            s.satellite?.loads.some(d=>d.roseDrop)?'Fresh drop at relay. ':
            e.rose?.fresh?'Fresh drop ready. Look for a white ring. ':
            s.foods[3].amount===6?'Take one to make room for fresh dew. ':
            t>=105?'Wait for bloom. ':'Guard the stem until a drop gains a ring. '))+
        (e.rose?.thin?(s.focus>=0?'Food focus overrides extra collecting.':'Free haulers collect at 4 drops.'):
          e.rose?.beetle?.pair?'An extra hand can save the aphids.':'A full stem attracts more ladybirds.')
      break
    case 'house':
      detail=kitchenOrders(s,actions)
      actions.push({id:'hide',label:'Mask scent · 2 sugar',disabled:e.swept||s.sugar<2||!e.exposure})
      break
    case 'creek':
      detail=t<100?(e.secured?'High bank ready. ':'Use a porter or dam to save half your sugar. ')+
        'Protect at least 1 sugar at 100s. ':
        e.success?'Flooded trails slow recruitment. ':
        e.secured?'Empty high bank. Bring fruit or send sugar before 150s. ':
        'No dam or porter. Deliver across the log before 150s or prepare for the next flood. '
      detail+='Mark both ends of the log west of home. Deliver northbound loads during the flood for +1 sugar each.'
      actions.push({id:'levee',label:'Build dam · 2 sugar',disabled:s.sugar<2||e.secured||t>=100})
      break
    case 'desert':
      detail='Open sand east costs extra energy at noon (45–115s). Rest shifts free workers west. Reach dusk at 115s with 3 workers and 5 sugar.'
      break
    case 'forest':
      detail='Vent work '+Math.floor(e.vented||0)+'/'+ventTime+'s. '+
        (e.practice?'Taught shift · workers head out at 40s, even alone with 5 sugar. ':'During bloom (50–105s), pull the leaf yourself or send a spare worker. ')+
        (e.salvage?'Mold avoided · '+e.salvage+'.':
          'Clear the vent to protect protein. '+(s.lineage?.species==='fungus'?
            'Save a clipping if there’s room for one. ':'Keep a prey meal if fewer than six remain. ')+
          'Or feed 2 larvae and empty the stores before mold strikes.')
      break
    case 'coast':
      detail=(e.secured?'Shells protect this tide. ':'Carry loads above the seaweed before high tide at 90s. ')+'Bank 2 beach loads ('+e.harvest+'/2) for 1 extra sugar each.'+(e.secured?'':' Recall diverts new trips inland at 60s.')
      actions.push({id:'wall',label:'Breakwater · 3 sugar',disabled:s.sugar<3||e.secured||t>=90})
      break
  }
  return {title:titles[s.habitat]+' · '+e.phase+' '+t+'s / 150s',detail,actions}
}

// Coordinates are in the same local atlas as the transport simulation.
// Called over terrain and food, before ants and labels.
export function drawHabitat(ctx,s,screen,zoom){
  if(!s.ecology||!valid(s.habitat))return
  const e=s.ecology,t=e.age%cycle
  ctx.save()
  const origin=screen({x:0,y:0})
  ctx.translate(origin.x,origin.y)
  ctx.scale(zoom,zoom)
  if(s.mesquite)drawWatch(ctx,s)
  const oval=(x,y,rx,ry,color,angle=0)=>{
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,angle,0,2*Math.PI)
    ctx.fillStyle=color
    ctx.fill()
  }
  const line=(x,y,u,v,width,color)=>{
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(u,v)
    ctx.lineWidth=width
    ctx.strokeStyle=color
    ctx.stroke()
  }
  if(s.habitat==='garden'){
    drawRose(ctx,s)
    if(e.phase==='Rain')for(let i=0;i<460;i++){
      const x=(i*431+3200-s.time*50%3200)%3200,y=(i*137+s.time*320)%2200
      line(x,y,x-4,y+21,1.5,'#cff6ff55')
    }
  }
  if(s.habitat==='house'){
    ctx.fillStyle=e.phase==='Breakfast'?'#ffd26966':'#dce0e536'
    ctx.fillRect(1210,1000,220,280)
    for(let i=0;i<=4;i++)line(1210+55*i,1000,1210+55*i,1280,2,'#43271355')
    for(let i=0;i<=5;i++)line(1210,1000+i*56,1430,1000+i*56,2,'#43271355')
    const f=s.foods[0]
    if(f.amount){
      oval(f.x,f.y,50,39,'#522519')
      oval(f.x,f.y,48,36,'#9f1f34')
      for(let i=0;i<15;i++)oval(f.x+Math.cos(i*2)*32,f.y+Math.sin(i*3)*22,4,2,'#ee8967',i)
    }
    drawKitchen(ctx,s,zoom)
  }
  if(s.habitat==='desert'){
    const sand=ctx.createLinearGradient(1230,0,1370,0)
    sand.addColorStop(0,'#ffcd7a00')
    sand.addColorStop(1,e.phase==='Noon'?'#ffcd7a69':'#ffcd7a29')
    ctx.fillStyle=sand
    ctx.fillRect(1230,0,1970,2200)
    for(let i=0;i<100;i++){
      const x=1270+i*373%1880,y=i*183%2200
      line(x,y,x+29,y+6,2,'#ffecb488')
    }
  }
  if(s.habitat==='creek'||s.habitat==='forest'){
    oval(bank.x,bank.y,72,49,'#301d13a3')
    oval(bank.x,bank.y-8,70,47,e.secured?'#819355':'#93663e')
    for(let i=0;i<14;i++){
      const x=bank.x+Math.cos(i*2)*53,y=bank.y+Math.sin(i*2)*35-10
      oval(x,y,15,8,i%2?'#cfa865':'#594021',i*.8)
    }
    if(s.habitat==='forest'){
      for(let i=0;i<4;i++){
        const x=bank.x+Math.sin(i*4)*26,y=bank.y+i*6-24
        line(x,y,x-3,y+16,5,'#e2c7a1')
        oval(x,y,12,7,'#ad5b42',.3)
        oval(x-3,y-2,6,2,'#f2b899',.3)
      }
      drawLitter(ctx,s)
      if(e.phase==='Spore bloom')for(let i=0;i<36;i++){
        oval(bank.x+Math.sin(i)*110,bank.y-((i*49+s.time*18)%150),1.7,1.7,'#fffac988')
      }
    }
  }
  if(s.habitat==='coast')drawTide(ctx,s,Math.min(1,Math.max(0,(t-60)/30)))
  if(s.habitat==='creek')drawRiver(ctx,s,Math.min(1,Math.max(0,(t-65)/35)))
  if(s.sunrise)drawSunrise(ctx)
  ctx.restore()
}
