// A common trail gives adoptees and residents a finite harvest. Measure
// ordinary deliveries, never award food or infer a worker's speed from genes.
import {relayPicker,onRelay} from './relay-duty.js'
import {cost} from './lineage.js'
import {biasOf} from './worker-traits.js'
import {workerSeconds} from './economy.js'
import {available,readiness} from './migration.js'
import {links} from './supply.js'
import {countReturn,pairHTML,pairOrder} from './branch-harvest.js'

const resident=a=>!a.rival&&!a.visiting
const local=(s,a)=>!a.origin||a.career.homeSeed===s.seed
const live=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const find=(w,id)=>w.nodes.find(n=>n.id===id)
const climate=(s,a,ground=s.habitat)=>cost(biasOf(s,a),ground)
const bite=(s,a)=>((1+climate(s,a)/100+.22*(a.career.frame?.size||0))*300/workerSeconds).toFixed(1)
const pct=v=>(v>0?'+':'')+v+'%'

export function pickedFruit(s,a,f){
  if(a.sharedPick)delete a.sharedPick
  if(f.kind!=='sugar'||!s.lineage||relayPicker(s,a))return
  if(a.origin||s.harvestPair||s.ants.some(b=>b.origin&&resident(b)))
    a.sharedPick={id:f.id,time:s.time,fall:f.fell||0}
}
export function weighFruit(s,a,units){
  const trip=a.sharedPick
  delete a.sharedPick
  const f=s.foods[a.source]
  if(!trip||a.load!=='sugar'||trip.id!==f?.id||trip.fall!==(f.fell||0)||s.satellite?.inner===a.id)return
  // Keep only the last active fruit for each worker. Careers migrate but
  // these local observations stay behind when a worker switches nests.
  const old=a.fruitRun
  const same=old?.id===trip.id&&old.fall===trip.fall
  a.fruitRun={id:f.id,fall:trip.fall,at:s.time,seconds:s.time-trip.time,sugar:units+(same?old.sugar:0)}
  if(s.harvestPair)countReturn(s,a,trip,units)
}

export function sharedPair(s,who){
  let best,latest=-1
  for(const guest of s.ants){
    const r=guest.fruitRun
    if(!r||!resident(guest)||local(s,guest)||s.time-r.at>240)continue
    const f=s.foods[r.id]
    if(!f||(f.fell||0)!==r.fall)continue
    for(const host of s.ants){
      const h=host.fruitRun
      if(!h||!resident(host)||!local(s,host)||who&&guest!==who&&host!==who)continue
      if(h.id!==r.id||h.fall!==r.fall||s.time-h.at>240)continue
      const route=s.harvestPair
      // The invitation belongs to the two workers the player chose, even
      // if another carrier happened to unload from this patch more recently.
      if(!who&&route?.source===r.id&&route.fall===r.fall&&route.host.id===host.id&&route.guest.id===guest.id)
        return {host,guest,f}
      const stamp=Math.min(h.at,r.at)
      if(stamp>latest){best={host,guest,f};latest=stamp}
    }
  }
  return best
}

export function harvestLink(s,a){
  const race=s.harvestPair
  if(race&&(!a||race.host.id===a.id||race.guest.id===a.id))return '<button data-act="welcome">Shared route · '+s.foods[race.source].name+'</button>'
  const pair=sharedPair(s,a)
  if(!pair&&!race&&(a?a.origin&&!local(s,a):s.ants.some(b=>resident(b)&&!local(s,b))))return '<button data-act="welcome">Share a fruit patch</button>'
  if(!pair&&!s.harvestSeat)return ''
  return '<button data-act="welcome">'+(pair?'Shared harvest · '+pair.f.name+' #'+(pair.f.id+1):'Reserved for a sister')+'</button>'
}

const neighbors=(n,a)=>n!==a&&links.some(p=>p.includes(n.id)&&p.includes(a.id))
const family=(s,b,r)=>resident(b)&&local(s,b)&&biasOf(s,b)===r.bias&&
  (b.career.inherited?.generation??s.lineage.generation)===r.generation
const free=b=>['general','carrier'].includes(b.role)&&b.shadowId==null&&b.task!=='trace'&&!b.afterDrop
const source=(w,n,g)=>w.nodes.find(a=>live(a)&&neighbors(n,a)&&a.sim.seed===g.career.homeSeed)
const request=(a,g)=>({from:a.id,seed:a.sim.seed,bias:g.career.inherited.climate,generation:g.career.inherited.generation})

export function harvestOrder(w,action){
  const n=find(w,w.active),s=n.sim
  if(!live(n))return 'This nest is no longer available'
  const notice=pairOrder(w,n,action)
  if(notice)return notice
  if(action==='release'){
    delete s.harvestSeat
    return 'The next egg can take the open place'
  }
  const g=sharedPair(s)?.guest
  const a=g&&source(w,n,g)
  if(!a||!g.career.inherited||s.harvestSeat||s.refuge||s.welcome)return 'The crossing has changed'
  const r=request(a,g)
  if(!a.sim.ants.some(b=>family(a.sim,b,r)&&free(b)))return 'No other forager of that family remains'
  s.harvestSeat={...r,until:w.time+300}
  return 'Waiting for one sister from '+a.name+' · close to continue'
}

// A voluntary hold blocks one egg until a real, named migrant departs.
// Control, health, sugar, space, travel, and scent rules remain in force.
export function sharedStep(w,n,order,log){
  const s=n.sim,r=s.harvestSeat,a=find(w,r.from)
  const active=live(n)&&live(a)&&a.sim.seed===r.seed&&neighbors(n,a)&&w.time<r.until&&!s.refuge&&!s.welcome
  if(!active||!a.sim.ants.some(b=>family(a.sim,b,r)&&free(b))){
    delete s.harvestSeat
    if(live(n))log(w,n.name+' · shared harvest invitation ended. The nursery is open.',n.id)
    return
  }
  const away=a.sim,shift=away.opening?.active?away.opening.id:null
  const b=available(away).find(b=>family(away,b,r)&&free(b)&&b.id!==shift&&
    !onRelay(away,b))
  r.wait=readiness(a,n,1)||(!b?'Waiting for a free forager':away.sugar<3?'Keep two sugar behind':'')
  if(r.wait)return
  const count=w.trips.length
  order({...w,active:a.id},'chooseMigrant',n.id,b.id)
  if(w.trips.length>count)delete s.harvestSeat
}

function line(s,a,label){
  const r=a.fruitRun
  return '<div class="list"><span><strong>'+label+' #'+a.number+'</strong> · '+r.sugar+' sugar'+
    '<br>Last return '+Math.round(r.seconds)+'s · '+Math.round(a.health*100)+'% strength'+
    '<br>'+bite(s,a)+' sugar / 5 min · climate '+pct(climate(s,a))+'</span>'+
    '<button data-act="watch:'+a.id+'">Follow</button></div>'
}
export function harvestHTML(w,n){
  const s=n.sim,r=s.harvestSeat,p=sharedPair(s)
  const route=pairHTML(w,n)
  const pending=r?'<p>'+find(w,r.from).name+' · priority for '+Math.max(0,Math.ceil(r.until-w.time))+'s. '+(r.wait?.startsWith('Reserve ')?'Dig here or wait for a vacancy.':r.wait||'')+'</p>'+
    '<button data-act="harvest:release">Leave room for local brood</button>':''
  if(!p)return route+pending
  const {host,guest,f}=p,a=source(w,n,guest)
  const remote=a?'<p>On '+a.name+' ground, climate would cost the local worker '+pct(climate(s,host,a.id))+' and the visitor '+pct(climate(s,guest,a.id))+'.</p>':''
  const canInvite=a&&guest.career.inherited&&!r&&!s.refuge&&!s.welcome&&a.sim.ants.some(b=>family(a.sim,b,request(a,guest))&&free(b))
  const same=s.harvestPair?.host.id===host.id&&s.harvestPair.guest.id===guest.id&&s.harvestPair.source===f.id
  return route+'<section>'+(same?'':'<small>SHARED HARVEST · '+f.name+' #'+(1+f.id)+' · '+f.amount+' left</small>'+
    line(s,host,'Local')+line(s,guest,guest.origin)+
    '<p>Returns include unloading. Estimated upkeep includes size and climate, before weather.</p>')+remote+
    (f.amount?'<button data-act="focus:'+f.id+'">Focus carriers here</button>':'')+
    pending+(canInvite?'<p>'+a.name+' has '+a.sim.ants.filter(resident).length+' workers and '+a.sim.sugar+' sugar. Hold the next place for up to 5 min instead of an egg. One free General or Carrier of her family moves permanently, leaving at least two workers and two sugar.</p>'+
      '<button data-act="harvest:invite">Invite from '+a.name+' · 1 sugar there</button>':'')+'</section>'
}
