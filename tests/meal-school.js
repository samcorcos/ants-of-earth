// One earned supply route. Compare routing the same forager through
// the nursery with stockpiling protein and freeing the other worker.
import assert from 'node:assert/strict'
import {command} from '../src/sim.js'
import {site} from '../src/campaign.js'
import {load,dump} from '../src/save.js'
import {nurseryRuns,swapRuns} from '../src/nursery-runs.js'
import {mealLesson,teachMeals} from '../src/meal-lesson.js'
import {reachRoom} from './nursery-runs.js'
import {tickWorld} from './first-scout-run.js'

export function swapAndServe(seed=42,turnAt=0){
  const {s,realm}=load(reachRoom(seed,turnAt)),n=site(realm),a=s.ants[0]
  n.sim=s
  swapRuns(s,a,nurseryRuns(s,a)[2])
  while(!s.rooms&&s.time<100)tickWorld(s,realm)
  assert.ok(s.rooms)
  assert.ok(mealLesson(s,n,a))
  delete n.sim
  return dump({s,realm})
}
export function toTime(d,predicate,limit=300){
  while(!predicate(d.s)){
    assert.ok(d.s.time<limit,[d.s.time,predicate.toString()].join(': '))
    tickWorld(d.s,d.realm)
  }
}
export function lessonData(raw,learn=true){
  const d=load(raw),{s,realm}=d,n=site(realm)
  n.sim=s
  if(learn)teachMeals(s,n,mealLesson(s,n,s.ants[0])[2])
  return d
}
export function result(raw,policy,duration=480){
  const learn=policy!=='store'
  const d=lessonData(raw,learn),{s,realm:w}=d,clock=()=>+s.time.toFixed(2)
  const pupil=()=>s.ants.find(a=>!a.rival&&a.number===2)
  const times={seed:s.seed,policy}
  const credit=[]
  let fed=s.stats.fed
  while(!s.over&&s.tick<duration*30){
    const b=pupil()
    if(b?.haul?.feedOnce&&s.larvae&&policy==='skip'&&!times.skip){
      command(s,{type:'follow',id:b.id})
      command(s,{type:'feed',resume:true})
      command(s,{type:'follow',id:s.ants[0].id})
      assert.ok(b.haul?.meals&&!b.haul.feedOnce,'Skipped the wrong job')
      times.skip=clock()
    }
    if(b?.career.delivered>credit.length)credit.push(clock())
    if(!s.foods[1].amount)times.last??=clock()
    if(s.stats.fed>fed){times['meal'+s.stats.fed]=clock();fed=s.stats.fed}
    if(s.issued>3)times.four??=clock()
    if(s.tick===9000)times.five=[s.sugar,s.protein,s.stats.delivered,s.stats.fed]
    tickWorld(s,w)
  }
  times.receipts=credit.slice(0,3)
  times.end=[s.sugar,s.protein,s.stats.delivered,s.stats.fed,s.issued,s.stats.lost]
  return times
}
if(import.meta.main){
  for(const seed of [42,8,73]){
    const raw=swapAndServe(seed)
    for(const policy of ['store','serve','skip'])console.log(JSON.stringify(result(raw,policy)))
  }
}
