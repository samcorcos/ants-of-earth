import {repeatBlock} from './haul.js'

// A personal handoff doesn't reserve food. During the previous delivery
// the teacher can still queue a different scent without dropping her load.
export function lastLoadGoal(s,a,inside,scents){
  const trip=s.firstTrip
  if(!trip||trip.blocked||s.habitat!=='home'||s.issued!==1||s.over||s.sugar<=1||
    a.id!==s.player||a.number!==1||!a.auto||!a.load||a.source!==trip.source||
    a.haul?.source!==a.source||a.haul.feedOnce||a.nextJob||a.afterDrop)return
  if(a.load==='protein'&&s.larvae)return // Offer her the nursery stop.
  if(!(a.task==='deposit'||a.job==='deposit'&&['home','tunnel'].includes(a.task)))return
  const f=s.foods[a.source]
  if(!f?.taught||f.amount!==1||repeatBlock(s,a,f))return
  const view=(inside?'Tab for the yard. ':'')+(scents?'':'Q for scents. ')
  const cue=s.larvae&&!s.protein?'a savory scent':'another scent'
  return [f.name+' · one load left for 02?',
    view+'Repeat may take it first. Click '+cue+' to switch after delivery. Shift-click for one trip.']
}

// Only attribute a switch when this worker actually ended the intended
// Repeat before storing anything. Another worker's stop is no evidence.
export function stoppedLesson(s,a){
  const job=s.lastHaul,trip=s.firstTrip
  if(!trip?.repeat||trip.blocked||a?.number!==2||job?.worker!==a.number||
    job.source!==trip.source||job.loads!==0||job.time<a.career?.born)return ''
  if(job.reason==='Patch empty')return trip.name+' #'+(trip.source+1)+' ran out.'
  if(job.reason==='Alarm on the trail')return 'Alarm on the '+trip.name.toLowerCase()+' trail.'
  return ''
}
