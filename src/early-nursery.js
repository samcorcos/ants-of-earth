// Keep the older pupa distinct from the larva whose meal the player can change.
import {openingBrood} from './cohorts.js'
import {firstDigRun,nurseryDig} from './haul.js'

const number=n=>String(n).padStart(2,'0')
function line(name,text){
  return '<div class="eta nursery-clock">'+name+'<strong>'+text+'</strong></div>'
}

export function nurseryReadout(s,clock,inside=false){
  const b=openingBrood(s)
  if(!b||b.next==='emerged')return
  // The nest already labels the pupa in its chamber.
  const first=inside||b.firstSeconds==null?'':line('Pupa 02',clock(b.firstSeconds))
  if(b.seconds!=null){
    const meal=b.feeder?'03 fed by '+number(b.feeder):'03 developing'
    return first+line(meal,clock(b.seconds))
  }
  if(b.next==='growing')return first+line('Large larva','Growing')
  if(b.next==='feeding'||b.next==='queued')
    return first+line('Larva 03',b.next==='feeding'?number(b.actor)+' feeding':'Meal queued')
  if(b.next==='fungus')return first+line('Larva 03','Needs fungus')
  const word=b.next==='stored'?'Meal ready':b.next==='carrying'?'On the way':b.remaining>1?'Two meals':'Needs protein'
  return first+line('Larva 03',word)
}

// Keep the original meal on the carrier and make the time cost real.
// A skipped meal can leave a dig queued on its own.
export function returningDig(s,a){
  if(!a.haul?.digOnce||a.load||!firstDigRun(s,a))return
  const f=s.foods[a.haul.source]
  const patch=f.seen?f.name:f.kind==='sugar'?'sweet scent':'savory scent'
  return ['Chamber queued','Try the '+patch+' first. After delivery, dig for 1 sugar and repeat. K skips digging. Returning empty ends Repeat.',
    'returnDig:'+f.id]
}

export function chamberGoal(s,a){
  if(!nurseryDig(s,a)||!a.haul.digOnce&&s.sugar<=1)return
  if(!a.load&&a.haul.digOnce&&firstDigRun(s,a))return returningDig(s,a)
  const price='1 sugar for three spaces. '
  if(a.haul.digOnce){
    if(a.load&&!a.haul.feedOnce&&a.load==='protein'&&s.larvae)
      return ['Chamber queued','Unload, dig for 1 sugar, then repeat. N adds a meal before digging. K skips the dig.','dig']
    const step=a.load?(a.haul.feedOnce?'Unload, feed, then dig. ':'Unload, then dig. '):'Finish feeding, then dig. '
    return ['Chamber queued',step+price+'K skips the dig. Repeat stays on.','dig']
  }
  if(!a.load)return ['Feeding one larva',price+'Press K to dig for 5s plus travel before the next pickup. Repeat stays on.','dig']
}

// Briefly prioritize an actionable, already-carried meal. A single trip can
// end at the nursery. Repeat makes this a stop on a longer route.
export function earlyMealGoal(s,a){
  if(s.issued>2||s.mode!=='oak'||s.habitat!=='home'||s.stats.lost)return
  if(a.load==='protein'&&a.afterDrop?.type==='feed')
    return ['Nursery stop queued','She’ll unload, feed a larva and wait for your next order.']
  const b=openingBrood(s)
  if(!b||b.next!=='stored'||a.load||a.haul||a.task!=='idle'||a.auto)return
  return [b.remaining>1?'Feed the growing larva':'Raise Worker 03',
    'Press N to use one protein. '+(b.remaining>1?'She needs two meals to grow large.':'Her development starts when she eats.'),'feed']
}
