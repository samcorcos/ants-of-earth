import {swapAndServe,lessonData} from './meal-school.js'
import {tickWorld} from './first-scout-run.js'
import {command} from '../src/sim.js'
import {openingOrder,scoutGoal} from '../src/opening.js'

export function compare(raw,when,stop=360){
  const {s,realm}=lessonData(raw),a=s.ants[0]
  const result={seed:s.seed,when},known=new Set(s.foods.filter(f=>f.seen).map(f=>f.id))
  const clock=()=>+s.time.toFixed(1)
  result.found=[]
  for(;!s.over&&s.tick<stop*30;){
    const goal=scoutGoal(s,a)?.[2]
    if(!result.left&&when!=='stay'&&goal?.startsWith('opening:early-')&&(
      when!=='late'||a.haul.loads>=3)){
      result.left=[clock(),s.sugar,a.load]
      openingOrder(s,goal.slice(8),command)
    }
    if(!result.claim&&goal?.startsWith('opening:bring-')&&when!=='finish'&&(
      when!=='fruit'||s.foods[goal.split('-').at(-1)].kind==='sugar')){
      openingOrder(s,goal.slice(8),command)
      result.claim=[clock(),a.haul?.source]
    }
    tickWorld(s,realm)
    if(s.tick===5400)result.birth=[s.sugar,s.protein]
    const pupil=s.ants.find(b=>b.number===2&&!b.rival)
    if(pupil?.career?.delivered)result.delivery??=clock()
    if(pupil?.career?.fed)result.served??=clock()
    for(const f of s.foods)if(f.seen&&!known.has(f.id)){
      result.found.push([f.id,clock()])
      known.add(f.id)
    }
    if(!s.sugar)result.empty??=clock()
    if(s.tick===9000)result.five=[s.sugar,s.protein,s.stats.fed,s.stats.delivered]
  }
  result.end=[s.sugar,s.protein,s.stats.fed,s.stats.delivered,s.issued,s.stats.lost]
  return result
}
if(import.meta.main)for(const seed of [42,8,73]){
  const raw=swapAndServe(seed)
  for(const when of ['stay','finish','claim','late','fruit'])console.log(JSON.stringify(compare(raw,when)))
}
