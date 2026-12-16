// Keep the older pupa distinct from the larva whose meal the player can change.
import {openingBrood} from './cohorts.js'
import {nurseryDig} from './haul.js'

const number=n=>String(n).padStart(2,'0')
function line(name,text){
  return '<div class="eta nursery-clock">'+name+'<strong>'+text+'</strong></div>'
}

export function nurseryReadout(s,clock,inside=false){
  const b=openingBrood(s)
  if(!b||b.next==='emerged')return
  // The nest already labels the pupa in its chamber.
  const first=inside||b.firstSeconds==null?'':line('02 · Pupa',clock(b.firstSeconds))
  if(b.seconds!=null){
    const meal=b.feeder?'Fed by '+number(b.feeder):'Developing'
    return first+line('03 · '+meal,clock(b.seconds))
  }
  if(b.next==='growing')return first+line('Large larva','Growing')
  if(b.next==='feeding'||b.next==='queued')
    return first+line('03 · Larva',b.next==='feeding'?'Feeding · '+number(b.actor):'Meal queued')
  if(b.next==='fungus')return first+line('03 · Larva','Needs fungus')
  const word=b.next==='stored'?'Meal ready':b.next==='carrying'?'On the way':b.remaining>1?'Two meals':'Needs protein'
  return first+line('03 · Larva',word)
}

// Keep the original meal on the carrier and make the time cost real.
// A skipped meal can leave a dig queued on its own.
export function chamberGoal(s,a){
  if(!nurseryDig(s,a)||!a.haul.digOnce&&s.sugar<=1)return
  const price='1 sugar for three spaces. '
  if(a.haul.digOnce){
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
