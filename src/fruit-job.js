import {sugarPerLoad} from './economy.js'
import {digTime} from './tunnels.js'
import {teachingSource} from './first-trip.js'

// A new first chamber is a stop, like a meal. Preserve a manual wait
// already promised by an earlier build or an explicit one-trip order.
export function fruitJob(s,a,inside){
  if(s.habitat!=='home'||s.mode!=='oak'||s.issued!==1||s.stats.lost||s.over||
    s.searchNest||s.firstTrip||s.sugar<=1||a.rival||a.number!==1||a.id!==s.player||
    a.visiting||a.errand||a.grip||a.nextJob)return
  if(s.rooms===1&&s.stats.delivered===1&&a.career?.dug&&a.inside&&a.task==='idle'&&!a.haul){
    const f=teachingSource(s)
    if(f?.kind==='sugar'&&s.lastHaul?.source===f.id)
      return ['Teach the '+f.name+' run','02 can repeat your trail when she emerges. Press E to surface and find protein.','teachFirst:'+f.id]
    return
  }
  if(s.rooms||s.stats.delivered||a.load!=='sugar'||a.source===s.border?.food||
    !(a.task==='deposit'||a.job==='deposit'&&(a.task==='home'||a.task==='tunnel')))return
  const f=s.foods[a.source]
  if(!f?.seen||f.kind!=='sugar'||f.heavy)return
  const teach=f.amount>=2&&!(f.alarm>s.time)?'Teach 02 after digging or E to surface.':'Press E to surface after digging.'
  if(a.afterDrop?.type==='dig'&&s.lastHaul?.source===a.source)
    return ['Chamber queued','01 will unload, spend 1 sugar on three spaces and wait. '+teach]
  if(!a.auto||a.afterDrop||a.haul?.source!==a.source||a.haul.feedOnce||a.haul.digOnce)return
  const steer=a.inside||inside?'':'Right-click to steer this load. '
  return ['+'+sugarPerLoad+' sugar, dig for 1?',steer+'After delivery, dig 3 spaces in '+digTime(s)+'s plus travel. Repeat stays on. You can teach 02 the route.','dig']
}
