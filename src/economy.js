import {woodDues} from './wood-path.js'
import {frameCost} from './descent.js'
import {climateLoad} from './lineage.js'
const effectiveWorkers=(s,n)=>n*(s.climate?.extra||0)/100+frameCost(s.ants)+n+climateLoad(s,n)+woodDues(s)
export const starvationTime=120,lowSugarTime=60
// One unit feeds one worker for this many game seconds.
export const workerSeconds = 75
export const sugarPerLoad = 2

// At six workers, the colony can provision flights. Budget for a distant
// round trip plus a second search if the fruit is gone. Keep the opening
// small so the first scouts and the first chamber are still player choices.
export function normalReserve(count){
  return count<6?12:Math.ceil(count*270/workerSeconds)
}
export function reserveTarget(s,count=s.ants.filter(a=>!a.rival).length){
  return s.reserve||normalReserve(count)
}

export function pantryTime(s,workers){
  return Math.max(0,Math.ceil((s.sugar*workerSeconds-s.energy)/effectiveWorkers(s,Math.max(1,workers))))
}

// Project the next cooling at the current workforce, with no excavation.
// Count all deliveries the pantry still needs, including any in transit.
export function fruitNeeded(s,workers){
  const elapsed=s.time%960
  const cool=720-Math.asin(.4)*480/Math.PI
  const untilCool=cool-elapsed+(elapsed>=cool?960:0)
  const consumption=Math.floor((s.energy+effectiveWorkers(s,workers)*untilCool)/workerSeconds)
  return Math.max(0,Math.ceil((3+consumption-s.sugar)/sugarPerLoad))
}

export function forecast(s,workers){
  const loads=fruitNeeded(s,workers)
  if(!loads)return 'At this size, reserves should last through cooling.'
  return 'At this size, plan on '+loads+' more fruit '+(loads===1?'load':'loads')+' by cooling.'
}
