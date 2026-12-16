// A protein-first worker can pass the run she has actually nursed from.
// Keep only the near sweet badge she could see, for one return to the gate.
import {dist} from './terrain.js'
import {chooseTrip,teachingSource} from './first-trip.js'
import {servedMeal} from './meal-lesson.js'

let trace
export function forgetSweet(){trace=undefined}
export function observe(s,a,f){
  if(!a?.haul||s.issued!==1||s.mode!=='oak'||s.habitat!=='home'||s.over||a.inside||
     f!==s.foods[0]||f.kind!=='sugar'||f.seen||dist(a,f)>=530||s.foods[a.haul.source]?.kind!=='protein')return
  trace={s,a,route:a.haul,f,x:f.x,y:f.y,fell:f.fell,time:s.time}
}

function option(s,n,a,scents){
  if(!trace||!scents||trace.s!==s||trace.a!==a||trace.route!==a.haul||
    s.time<trace.time||s.time>=trace.time+30||s.sugar<=1||s.mode!=='oak'||s.issued!==1||
    a.id!==s.player||a.number!==1||!a.auto||a.rival||a.visiting||a.load||a.grip||a.inspecting||
    a.afterDrop||a.nextJob||a.errand||a.health<.8||a.haul.digOnce||a.haul.nurseTrip||a.haul.feedOnce)return
  const f=s.foods[0],job=a.task==='tunnel'&&a.job==='exit'?a.outbound?.job:a.task
  if(trace.f!==f||f.seen||f.fell!==trace.fell||f.x!==trace.x||f.y!==trace.y||f.kind!=='sugar'||
     job!=='idle'&&job!=='forage')return
  const food=teachingSource(s),r=s.firstTrip
  if(!food||food.id!==1||food.name!=='Moth'||!servedMeal(s,n,food)||
     r&&(!r.repeat||r.source!==food.id||r.blocked))return
  return {food,f,key:'passMoth:'+food.id+':'+f.id}
}

export function passGoal(s,n,a,scents){
  const offer=option(s,n,a,scents)
  if(!offer)return
  return ['Leave Moth for 02?',offer.food.amount+' loads left. 01 follows the sweet scent. 02 repeats Moth when she emerges if any remains. The next larva may wait for protein.',offer.key]
}

export function passOrder(s,n,a,scents,key,act){
  const offer=option(s,n,a,scents)
  if(!offer||offer.key!==key)return 'The run changed. Check Brood or choose a scent.'
  const {food,f}=offer,prior=s.firstTrip
  if(!prior)chooseTrip(s,food.id,true)
  if(!s.firstTrip?.repeat)return 'Check the Moth run in Brood.'
  act('move',{x:f.x,y:f.y,scentId:f.id,repeat:true})
  if(a.haul?.source!==f.id){
    if(!prior)delete s.firstTrip
    return 'Finish the current job first.'
  }
  forgetSweet()
  return '01 seeks sugar. 02 will try Moth if any remains when she emerges.'
}
