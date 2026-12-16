// While 01 works underground, the two proven trails can trade owners.
// This changes neither the load she has delivered nor the meal in progress.
// Both ants still have to walk, win the pickup and return with the food.
import {releaseRoute} from './haul.js'
import {tripNotice} from './first-trip.js'

const passed='Passed the run to 02 at the nursery'

function swap(s,a){
  const haul=a?.haul,lesson=s.firstTrip
  if(!haul||!lesson?.repeat||lesson.blocked||s.mode!=='oak'||s.habitat!=='home'||
    s.issued!==1||s.over||s.stats.lost||s.rooms||s.sugar<=1||s.searchNest||s.focus>=0||
    a.id!==s.player||!s.ants.includes(a)||a.number!==1||a.rival||!a.inside||!a.auto||
    a.role!=='general'||a.load||a.errand||a.nextJob||a.afterDrop||a.visiting||
    a.health<.8||haul.feedOnce||s.opening?.active||!s.brood.some(b=>b.stage==='pupa'))return
  const job=a.task==='tunnel'?a.job:a.task
  if(job!=='dig'&&!(job==='feed'&&haul.digOnce))return
  const mine=s.foods[haul.source],hers=s.foods[lesson.source]
  if(!mine?.seen||!hers?.seen||mine.kind===hers.kind||mine.heavy||hers.heavy||
    !mine.taught||!hers.taught||mine.amount<2||hers.amount<2||
    mine.alarm>s.time||tripNotice(s))return
  const last=s.lastHaul
  const undo=last?.source===hers.id&&last.worker===a.number&&last.reason===passed
  return {mine,hers,undo,key:'swapRuns:'+mine.id+':'+hers.id+(undo?':undo':'')}
}

export function nurseryRuns(s,a){
  const pair=swap(s,a)
  if(!pair)return
  const {mine,hers,key,undo}=pair
  const title='01 on '+mine.name+' · 02 on '+hers.name
  const cost=mine.kind==='protein'?'The next larva may wait longer for food.':'Sugar may run low sooner.'
  if(undo)return [title,'Swapped. 01 resumes after digging. 02 will try '+hers.name+' when she emerges. Undo for earlier '+hers.kind+'.',key]
  return [title,'Have 01 gather '+hers.kind+' next and leave '+mine.name+' to 02. '+cost,key]
}

export function swapRuns(s,a,key){
  const pair=swap(s,a)
  if(!pair||key!==pair.key)return 'The jobs changed. Check Brood.'
  const {mine,hers,undo}=pair
  const {digOnce,nurseTrip}=a.haul
  const last=s.lastHaul
  releaseRoute(s,a,undo?'Took back the original run':passed)
  // Restoring her previous assignment before leaving the room restores
  // that run’s actual receipt count. Never credit the pupil for it.
  a.haul={source:hers.id,loads:undo?last.loads:0}
  if(digOnce)a.haul.digOnce=true
  if(nurseTrip)a.haul.nurseTrip=nurseTrip
  s.firstTrip={source:mine.id,name:mine.name,repeat:true}
  return (undo?'Restored':'Swapped')+' · 01 repeats '+hers.name+'. 02 will try '+mine.name+' when she emerges.'
}
