import {terrain} from './terrain.js'
import {seasonForecast} from './seasons-long.js'
import windfall from './windfall.js'

// A nest owns its workers, stores, memories and orders. Only wild food at
// the same real slot on the generated board survives a change of residents.
// Scripted dishes, aphids, caches, moved sources and hopper drops do not.
const matches=(f,b)=>f?.name===b.name&&f.x===b.x&&f.y===b.y&&f.kind===b.kind
function samples(foods,offset){
  return foods.map(f=>{
    if(!f.kind)return null
    const p={amount:f.amount,max:f.max}
    if(f.fell!=null)p.fell=Math.round(f.fell)+offset
    if(f.disperse!=null)p.disperse=f.disperse+offset
    const c=f.clutch,host=c&&foods[c.host]
    if(c&&!c.rose&&host?.kind==='sugar'&&(host.fell||0)===c.fell)
      p.clutch={host:c.host,at:c.at+offset}
    return p
  })
}

// Fresh workers and reports use local time. Translate fall identity and
// deadlines back to that clock, preserving even a fall just before landing.
function restore(foods,plots,offset){
  for(const f of foods){
    const p=plots[f.id]
    if(!p||!f.kind)continue
    f.amount=p.amount
    f.max=p.max
    if(p.fell!=null)f.fell=p.fell-offset
    if(p.disperse!=null)f.disperse=p.disperse-offset
    const c=p.clutch
    if(c&&foods[c.host].kind==='sugar'){
      const fell=plots[c.host].fell
      f.clutch={host:c.host,at:c.at-offset,fell:fell==null?0:fell-offset,rose:false}
    }
  }
}

export function leaveGround(w,n,s){
  const seed=n.groundSeed??=s.groundSeed??s.seed,offset=s.groundAge||0
  const foods=terrain(seed).foods.map(b=>matches(s.foods[b.id],b)?s.foods[b.id]:{id:b.id})
  const age=offset+Math.floor(s.tick/30)
  n.vacantGround={seed,age,tick:Math.max(0,w.tick-s.tick%30),plots:samples(foods,offset)}
}

// An empty patch is as exposed as an unsheltered Red outpost. Use the
// regional boundary, never the old colony's shelter, energy or workers.
export function exposure(w,n,s){
  // Vacant clocks can tick between whole world seconds. Do not apply
  // tomorrow's peak early on a clock that rounds to the nearest second.
  const time=Math.floor(w.tick/30)
  const f=seasonForecast({time,climateStart:w.climateStart},{id:n.id})
  if(!f.level||f.phase==='calm'){
    delete s.climate
    return 0
  }
  const closed=f.level===2&&!f.peakIn&&f.peakLeft>0
  s.climate={closed}
  const cap=closed?0:f.level===2&&f.peakIn?3:14
  for(const fruit of s.foods)if(fruit.kind==='sugar')fruit.amount=Math.min(cap,fruit.amount)
  return f.level
}

// Called by the ordinary campaign tick, before trips land. Replay the same
// windfall and prey mechanism once per second even with both gates empty.
export function advanceGround(w,n){
  const g=n.vacantGround
  if(!g)return
  const due=w.tick-g.tick>=30
  if(!due&&w.tick%30)return
  const foods=terrain(g.seed).foods.map(f=>g.plots[f.id]?f:{id:f.id})
  restore(foods,g.plots,0)
  const field={foods,habitat:n.id,ants:[],events:[],player:-1}
  exposure(w,n,field)
  if(due){
    g.tick+=30
    field.time=++g.age
    if(windfall.applies(field))windfall.afterAging(field)
  }
  g.plots=samples(foods,0)
}

export function inheritGround(w,n,s){
  const g=n.vacantGround
  if(!g)return
  delete n.vacantGround
  if(g.seed!==s.groundSeed)return
  const foods=terrain(g.seed).foods.map(b=>matches(s.foods[b.id],b)?s.foods[b.id]:{id:b.id})
  const first=foods[0].max
  s.groundAge=g.age
  restore(foods,g.plots,g.age)
  // The Garden and Desert have a smaller opening peach. Never enlarge
  // their starter by inheriting a Red peach, or refill an empty one.
  if(g.plots[0]?.fell==null&&(n.id==='garden'||n.id==='desert')){
    foods[0].max=Math.min(first,foods[0].max)
    foods[0].amount=Math.min(first,foods[0].amount)
  }
  if(s.player===-1)exposure(w,n,s)
}
