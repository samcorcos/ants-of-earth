import {strong} from './descent.js'

// A field click already committed her to a destination. In particular,
// clicking the same label again turns Repeat off. Keep the receipt visible
// through the transition from a scent to a discovered patch.
export function scentOrder(s,a,scents,inside){
  if(s.habitat!=='home'||s.mode!=='oak'||s.issued!==1||a.id!==s.player||
    a.load||a.rival||a.visiting||a.grip||a.errand||a.afterDrop||a.nextJob||s.searchNest)return
  const task=a.task==='tunnel'&&a.job==='exit'?a.outbound?.job:a.task
  const id=task==='move'?a.scentId:task==='forage'?a.source:undefined
  const f=s.foods[id]
  if(!f||a.haul?.loads)return
  const repeat=a.haul?.source===id
  if(!f.seen){
    if(task!=='move')return
    // The scent tells her the kind, never the name, stock or weight.
    const which=f.kind==='protein'?'savory':s.border?.food===id?'far sweet':
      s.border&&!s.border.done&&!s.stats.delivered&&id===0?'near sweet':'sweet'
    if(!repeat)return ['Following the scent','One trip toward the '+which+' scent. Choose another patch to change course.']
    return ['Following '+which+' scent',!scents||inside?
      (!scents?'Scents are hidden. ':'Repeat is on. ')+'Choose End repeat to finish after this trip.':
      'Repeat is on if she can carry it. Select this scent again to stop after one trip, or another to switch.']
  }
  if(f.heavy&&!strong(a))
    return ['A partner is needed','One worker cannot lift this '+f.name.toLowerCase()+'. Choose another patch or head home to look for a different scent.']
  if(repeat)
    return ['Repeating '+f.name,'She’ll bring this load home and return if safe. Select the same patch again to stop after this trip.']
}
