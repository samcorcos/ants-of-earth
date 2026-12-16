import {sugarPerLoad} from './economy.js'
import {fungalMeals} from './tips.js'
import {tripNotice,teachingSource,chooseTrip} from './first-trip.js'
import {dist} from './terrain.js'

// A short-lived UI memory of a savory badge the player actually saw.
// Like the Oak journal hint, use the bearing northwest of home. The
// identity, weight and stock at the other end are still unknown.
let trace
function clear(){trace=undefined}
function eligible(s,a){
  return a&&s.mode==='oak'&&s.habitat==='home'&&!s.over&&s.issued===1&&
    !a.rival&&a.number===1&&a.id===s.player&&s.ants.includes(a)&&!s.stats.lost&&
    s.larvae&&!s.protein&&fungalMeals(s)>0
}
function observe(s,a,f){
  if(!eligible(s,a)||!f||s.foods[f.id]!==f||f.seen||f.kind!=='protein'||
     f.x>=s.home.x||f.y>=s.home.y||dist(a,f)>=530)return
  trace={s,a,f,id:f.id,x:f.x,y:f.y,fell:f.fell,time:s.time}
  return true
}
function check(s,a,scents){
  if(!trace)return
  const {f,id,x,y,fell,time}=trace
  if(!scents||s!==trace.s||a!==trace.a||!eligible(s,a)||s.time<time||s.time>=time+30-1e-8||
    s.foods[id]!==f||f.seen||f.fell!==fell||f.x!==x||f.y!==y||
    a.scentId===id||a.haul?.source===id||a.afterDrop?.scentId===id)return clear()
  if(a.haul&&!trace.route){
    const source=s.foods[a.haul.source]
    if(source?.kind!=='sugar')return clear()
    Object.assign(trace,{route:a.haul,source,fall:source.fell})
  }
  if(trace.route&&(trace.route!==a.haul||s.foods[a.haul.source]!==trace.source||
    trace.source.fell!==trace.fall))clear()
}
function goal(s,a,scents,offer=false){
  check(s,a,scents)
  if(offer&&!a?.haul)return
  // Teaching while idle at the gate leaves no current haul to trade.
  // Offer only a northwest cue this worker can still smell in the yard.
  if(trace&&!a.haul&&a.task==='idle'&&!a.inside&&!a.auto&&!a.afterDrop&&!a.nextJob&&
    s.sugar>1&&s.firstTrip?.repeat&&!tripNotice(s)&&s.foods[s.firstTrip.source]?.kind==='sugar'&&
    dist(a,s.home)<60&&dist(a,trace.f)<530&&a.health>=.8&&!a.visiting&&!a.inspecting&&!a.errand&&!a.grip)
    return ['02 will repeat '+s.firstTrip.name,
      'Pick a savory scent northwest of the nest for protein. This leaves the fruit run to your sister when she emerges.',
      'mealScent:'+trace.id]
  if(!trace?.route||!a.haul?.loads||s.sugar<=1||s.searchNest||
    !a.auto||a.haul.digOnce||
    a.haul.feedOnce||a.haul.nurseTrip||a.nextJob||a.afterDrop||a.errand||
    a.health<.8||a.visiting||a.grip||a.inspecting)return
  const carrying=a.load==='sugar'&&a.source===a.haul.source&&
    (a.task==='deposit'||a.job==='deposit'&&(a.task==='home'||a.task==='tunnel'))
  const outbound=!a.load&&(a.task==='forage'||
    a.task==='tunnel'&&a.job==='exit'&&a.outbound?.job==='forage'||a.task==='idle')
  if(!carrying&&!outbound)return
  // After proving the route twice, she can give it away and leave for
  // the next job. Only the player can make both decisions. Never scout
  // for them, name an unseen food or switch an existing lesson.
  if(offer){
    const f=trace.source
    if(s.firstTrip||a.haul.loads<2||teachingSource(s)!==f)return
    return ['Protein for the larva',
      'Teach 02 the '+f.name.toLowerCase()+' run for when she emerges. '+(carrying?'Store this load, then turn 01 northwest.':'Turn 01 northwest now.')+
      ' Skip the next +'+sugarPerLoad+' sugar.',
      'teachTurn:'+f.id+':'+trace.id]
  }
  if(!s.firstTrip?.repeat||s.firstTrip.source!==a.haul.source||tripNotice(s))return
  const cost=carrying?'After storing this sugar, turn northwest.':
    'Turn northwest now.'
  return ['02 will repeat '+s.firstTrip.name,
    'Pick a savory scent for protein. '+cost+' Give up the next +'+sugarPerLoad+' sugar.',
    'mealScent:'+trace.id]
}
function take(s,a,scents,id,act,toast){
  if(goal(s,a,scents)?.[2]!=='mealScent:'+id)return toast('Choose a fresh scent in the yard.')
  const {x,y}=trace
  clear()
  act('move',{scentId:id,x,y,repeat:true,queue:!!a.load})
}
function teachTurn(s,a,scents,key,act,toast){
  if(goal(s,a,scents,true)?.[2]!==key)return toast('Check the current fruit run and scent first.')
  const {source,id}=trace
  chooseTrip(s,source.id,true)
  take(s,a,scents,id,act,toast)
}
export const mealScent={eligible,observe,check,goal,take,clear,teachTurn}
