import {mealPortions} from './mechanics/index.js'
import {digTime} from './tunnels.js'
import {handOff} from './hand-off.js'
import {upkeepDue} from './economy.js'
import {spentSugar} from './sugar.js'
import {eggWindow} from './brood.js'

// Guided regular flights use the same cost, family roll and contested
// arrival as a delegated flight. The entrance belongs to the winner before
// the first worker emerges. No worker can forage during chamber construction.
export const chamberTicks=360, clutchTime=140

export function guide(w,t){
  t.guided=true
  w.journey={from:t.from,to:t.to,seed:t.seed,start:t.start,duration:t.duration,scout:0}
}

export function leaveJourney(w){
  const j=w.journey
  if(!j)return
  const flight=w.trips.find(t=>t.guided&&t.seed===j.seed&&t.to===j.to)
  if(flight)delete flight.guided
  delete w.journey
}

export function seal(s,w,t){
  const first=s.ants.find(a=>a.id===s.player)
  s.ants=s.ants.filter(a=>a!==first)
  s.issued=0
  s.protein=0
  s.pupae++
  s.brood.unshift({stage:'pupa',progress:.95,atLanding:true})
  s.founding.adults=0
  s.founding.brood=s.brood.length
  s.incubation={at:w.tick,first,scout:w.journey?.scout??0}
  s.lay=100-clutchTime
  s.firstClutch={sugar:false,protein:false}
}

export function chamberStep(w,n,forced=false){
  const s=n.sim,c=s.incubation
  const ticks=w.tick-c.at
  s.brood[0].progress=.95+.05*Math.min(1,ticks/chamberTicks)
  if(!forced&&ticks<chamberTicks)return false
  const control=w.journey?.seed===s.seed&&w.journey.to===n.id&&w.active===w.journey.from
  s.brood.shift()
  s.pupae--
  const a=c.first
  a.auto=!control
  a.career.brood='founding'
  s.ants.unshift(a)
  s.issued=1
  s.founding.emerged++
  s.foods[c.scout].seen=true
  s.firstClutch.scout=c.scout
  delete s.incubation
  if(control){
    const source=w.nodes.find(b=>b.id===w.active)?.sim
    const worker=source?.ants.find(a=>a.id===source.player)
    handOff(worker)
    w.active=n.id
    delete w.journey
  }
  return true
}

// Only deliveries at this site count. A remote supply shipment cannot
// substitute for discovering a patch and carrying the first portion home.
export function pioneerReceipt(s,a){
  const c=s.firstClutch
  if(!c||c.batch||s.time>clutchTime||a.visiting||!s.foods[a.source])return
  if(a.load==='sugar'||a.load==='protein')c[a.load]=true
}

export function layClutch(s,free){
  const c=s.firstClutch
  const fed=c.protein&&c.fed
  const possible=fed?1+Number(c.sugar):0
  const extra=Math.max(0,Math.min(free,possible,s.sugar-1))
  for(let i=0;i<extra;i++){
    s.brood.push({stage:'egg',progress:0})
    spentSugar(s,'egg')
  }
  s.sugar-=extra
  s.founding.eggs+=extra
  c.batch=1+extra;c.at=s.time
  return c.batch
}

// One worker, one chamber and a meal delivered. Compare buying another
// room with going back outside. Use her current total cost, including
// size and weather. A seed reserve can cover meals without spending sugar.
function digChoice(s,a){
  const wait=clutchTime-s.time
  if(!s.firstClutch.fed||!a.inside||a.auto||a.task!=='idle'||
    s.incoming||s.buildTo>s.rooms||s.lineage?.species==='seed'||
    s.ants.some(b=>b!==a&&!b.rival&&!b.visiting))return
  const due=upkeepDue(s,1,wait),left=s.sugar-due
  const cost='At this pace upkeep takes '+due+' sugar by laying. '
  if(left<2)return cost+'Bring sugar now for a second egg. Keep 3 sugar for 3 eggs.'
  if(s.rooms!==1||wait<=digTime(s))return
  const risk=left===2?'Another dig risks egg 2. ':'Sugar covers a dig and egg 2. '
  const rain=s.habitat==='garden'&&s.foods[0].seen&&s.foods[0].amount&&s.ecology?.age<105
  const when=rain?'before rain ('+(105-s.ecology.age)+'s)':'now'
  return cost+risk+'Bring sugar '+when+' for 3 eggs.'
}

export function clutchHint(s,a){
  const c=s.firstClutch
  if(!c)return
  if(c.batch){
    if(s.time-c.at<20)return ['Second batch · '+c.batch+(c.batch===1?' egg':' eggs'),
      c.batch===3?'Both food trails and a new chamber paid off.':
      !s.rooms?'This chamber had room for one egg. Dig to house more.':
      !c.protein||!c.fed?'An early protein delivery and a meal could have supported another egg.':
      c.batch===1?'Meal delivered. Egg 2 also needs a free space and 2 sugar at laying.':
      c.sugar?'Sugar delivered. Egg 3 also needs a free space and 3 sugar at laying.':
      'A sugar delivery and enough reserves could have supported a third egg.']
    return
  }
  const time=Math.ceil(Math.max(0,clutchTime-s.time))
  if(!time)return ['Second batch ready',s.sugar?'Dig a room for the waiting eggs.':'Bring sugar home so the queen can lay.']
  const title='Second batch · '+time+'s'
  // Keep the laying deadline in view, but prioritize the job under way.
  // The regular lift instructions take over once there is another worker.
  if(a.task==='waiting'){
    if(s.ants.some(b=>!b.rival&&b!==a))return
    return [title,'This beetle takes two. Press C to return to the entrance and try another savory scent.','help']
  }
  if(!s.stats.fed&&s.larvae){
    const feeding=a.task==='feed'||(a.task==='tunnel'||a.task==='home')&&a.job==='feed'
    if(feeding)return [title,a.haul?'Feeding a larva, then back to the trail.':'Feeding a larva for the next batch.']
    if(a.load==='protein'&&mealPortions(s)){
      if(a.afterDrop)return [title,a.afterDrop.type==='feed'?'Meal queued. She will feed the larva after unloading.':'She has a job after unloading. Feed the larva before the next batch.']
      if(a.haul?.feedOnce)return [title,'Meal queued. She will feed after unloading, then repeat. Press N to skip the meal.','feed']
      return [title,a.haul?'Press N to feed one larva after unloading, then resume Repeat.':'Press N to feed the larva after unloading this protein.','feed']
    }
  }
  if(!c.protein&&a.load==='sugar')
    return [title,'She is bringing sugar for a possible third egg. Next, find protein and feed the larva.']
  if(!c.protein&&a.task==='move'&&a.scentId!=null&&s.foods[a.scentId]?.kind==='protein')
    return [title,'Following a savory scent for the larva. She can carry small prey alone.']
  if(!c.protein&&a.task==='forage'&&s.foods[a.source]?.seen){
    const f=s.foods[a.source]
    return [title,'Going to '+f.name+'. '+(f.kind==='sugar'?'A third egg needs sugar. You still need a meal for the second.':'Bring protein home to feed the larva.')]
  }
  if(a.inside&&!c.protein)return [title,'Find a savory scent and feed the larva for a larger batch.']
  if(!c.protein)return [title,a.load==='protein'?'Return to feed your larva. One meal and a chamber can earn a second egg.':'Find protein. A meal and a chamber earn a second egg. Bring sugar too for a third.']
  if(!s.stats.fed)return [title,'Feed the hungry larva in the nursery. Press N to send her now.']
  if(!s.rooms){
    if(s.ants.some(b=>!b.rival&&(b.task==='dig'||b.job==='dig'&&['tunnel','home'].includes(b.task))))
      return [title,'A worker is making room for extra eggs. The chamber costs one sugar when she finishes.']
    if(time<=digTime(s))return [title,'Too late for a new chamber this batch. Save sugar for the next brood.']
    if(!s.sugar)return [title,'Bring sugar home. The first chamber costs one sugar.']
    if(a.haul&&!a.load&&!s.buildTo&&s.sugar>1&&!(a.inside&&a.job==='exit'&&a.task==='tunnel'))
      return [title,'K ends Repeat to dig a chamber for extra eggs. It costs 1 sugar and '+digTime(s)+'s plus travel.','dig']
    return [title,'Dig a chamber for the extra eggs · 1 sugar, '+digTime(s)+'s.']
  }
  const room=eggWindow(s)
  if(room.free<3){
    const held=s.incoming?'Arrivals hold '+s.incoming+(s.incoming===1?' place. ':' places. '):''
    const space=room.full?'No egg space. ':'Room for '+room.free+(room.free===1?' egg. ':' eggs. ')
    const fruit=s.incoming&&!room.full&&s.rooms===1&&c.fed&&!c.sugar&&!a.auto&&!a.haul&&
      s.habitat==='garden'&&s.foods[0]?.seen&&s.foods[0].amount>0&&!a.load
    const need=!s.sugar?'Bring sugar so the queen can lay.':
      room.working?'Chamber underway · '+room.dig+'.':
      s.rooms===4?'All chambers open. Brood and workers share the nest.':
      !room.full&&clutchTime-s.time<digTime(s)?'Too late to start another dig before laying.':
      s.sugar===1?'A dig takes your last sugar. Bring more for the queen.':
      s.incoming&&!room.full&&!a.auto&&!a.haul&&a.load==='sugar'?'K now queues a dig after unloading · 1 sugar.':
      fruit?'Fetch fruit for upkeep. K while carrying queues a dig · 1 sugar.':
      'Dig for more space · 1 sugar, '+digTime(s)+'s plus travel.'
    return [title,held+space+need]
  }
  if(!c.sugar)return [title,digChoice(s,a)||'Bring sugar home before laying for a third egg.']
  return [title,'Keep three sugar in reserve. Each extra egg costs one.']
}
