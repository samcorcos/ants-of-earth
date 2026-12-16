import {grainReady,grainClock} from './grain-window.js'
import {granary} from './lineage.js'

// The fruit count in Orders and sisters already walking out are known.
// A new sister can also beat a loaded worker to the last portion. Never
// inspect a rival's orders or count an unobserved visitor in a prediction.
export function contestedPeach(s,a,f){
  const others=s.ants.filter(b=>b!==a&&!b.rival&&!b.visiting)
  if(f.amount===1&&others.length)return 'One portion left. A sister may get there first.'
  const out=others.filter(b=>!b.load&&b.source===f.id&&
    (b.task==='forage'||b.task==='tunnel'&&b.outbound?.job==='forage'))
  if(out.length>=f.amount)return 'Other sisters are already heading for the remaining fruit.'
}

// A whole-second ETA is not precise enough to call a close finish.
// Check the named worker's inherited hours, including after a migration.
function canGather(s,a,seconds){
  if(!seconds)return
  const before=grainReady(s,a,seconds-1)
  if(before===grainReady(s,a,seconds+1))return before
}

export function compareGrain(s,a,direct,rim,label){
  if(!label||s.lineage?.species!=='seed'||s.habitat!=='home'||!s.rooms||s.searchNest||
    s.satellite||s.incoming||s.sugar<=2||a.nextJob||!a.haul||a.haul.feedOnce||a.haul.digOnce||
    a.haul.meals||a.haul.nurseTrip)return
  const e=s.lineage.economy
  // Leave space for the loads already coming in. A later mill order or
  // another worker's arrival could change this, so never promise a batch.
  const incoming=s.ants.filter(b=>!b.rival&&!b.visiting&&b.load).length
  if(granary(s)-e.reserve-(e.tray?.n||0)<=incoming)return
  const short=canGather(s,a,direct),around=canGather(s,a,rim)
  if(short==null||around==null||short===around)return
  const clock=grainClock(s,a),route=short?'Direct':label
  const other=short?label:'Direct',miss=grainReady(s,a)?'late':'early'
  return {clock,route,other,miss,direct:short,last:Math.max(direct,rim),hint:clock+'. '+route+' could bring a seed.'}
}

export function grainPreview(s,a,seconds,grain){
  const ready=canGather(s,a,seconds)
  return grain.clock+'. Next load '+(ready==null?'near the cutoff.':ready?'could add a seed.':
    seconds>grain.last?'may miss her hours.':'may arrive too '+grain.miss+'.')
}

// The marked line is a standing order, independent of today's estimate.
// Compare the actual snapped paths, including custom hand-drawn bends.
export function peachMark(f,direct,bridge,label){
  const path=f.planned?.path
  if(!path?.length||!(f.planned.placed>=(f.fell||0)))return 'No trail marked.'
  const same=p=>path.length===p.path.length&&path.every(({x,y},i)=>p.path[i].x===x&&p.path[i].y===y)
  return (same(direct)?'Direct':same(bridge)?label:'Custom trail')+' marked.'
}
