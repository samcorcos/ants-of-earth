import {relayPicker} from './relay-duty.js'
import {digTime} from './tunnels.js'
import {shaftCost} from './entrances.js'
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

// Only the inner courier of a two-leg shuttle can reach the pantry.
// Local workers and incoming convoys are separate estimates.
export const sugarCarriers=s=>s.ants.filter(a=>!a.rival&&!a.visiting&&a.load==='sugar'&&!relayPicker(s,a))
export function sugarStatus(s){
  const loads=sugarCarriers(s)
  if(!loads.length)return 'No worker is bringing sugar home'
  if(loads.length===1)return 'Worker '+String(loads[0].number).padStart(2,'0')+' is carrying sugar'
  return loads.length+' workers are carrying sugar'
}

export function pantryTime(s,workers){
  return Math.max(0,Math.ceil((s.sugar*workerSeconds-s.energy)/effectiveWorkers(s,Math.max(1,workers))))
}

function untilCooling(s){
  const elapsed=s.time%960
  const cool=720-Math.asin(.4)*480/Math.PI
  return cool-elapsed+(elapsed>=cool?960:0)
}

// Project whole meals at current staffing and weather. Digging, new
// deliveries and alternative food sources are handled by the caller.
export function upkeepDue(s,workers,seconds){
  return Math.floor((s.energy+effectiveWorkers(s,workers)*seconds)/workerSeconds)
}

// Project the next cooling at the current workforce, with no excavation.
// Count all deliveries the pantry still needs, including any in transit.
export function fruitNeeded(s,workers){
  const consumption=upkeepDue(s,workers,untilCooling(s))
  return Math.max(0,Math.ceil((3+consumption-s.sugar)/sugarPerLoad))
}

// Count work in progress that can finish before cooling. Queued jobs
// have uncertain travel times and a chamber costs nothing until it opens.
export function heatPlan(s,workers){
  let cost=0,own=0
  const remaining=untilCooling(s)
  for(const a of s.ants||[]){
    if(a.rival||a.visiting)continue
    const duration=a.task==='dig'?digTime(s):a.task==='shaft'?36:0
    if(!duration||duration*(1-a.progress)>remaining)continue
    const charge=a.task==='dig'?1:shaftCost
    cost+=charge
    if(a.id===s.player&&!a.auto)own=charge
  }
  // Sprouts replace worker meals until the tray spoils. They never count
  // toward the three sugar on hand or pay for excavation.
  const tray=s.lineage?.economy.tray
  const usable=tray?.ripe?Math.max(0,Math.min(remaining,60-tray.age)):0
  const meals=usable?Math.min(tray.left,upkeepDue(s,workers,usable)):0
  const sugar=s.sugar-cost+meals
  const loads=fruitNeeded({...s,sugar},workers)
  const canSave=own>0&&loads>0&&fruitNeeded({...s,sugar:sugar+own},workers)===0
  return {cost,loads,canSave}
}

export function forecast(s,workers){
  const {cost,loads,canSave}=heatPlan(s,workers)
  if(canSave)return 'Digging costs '+cost+' sugar. Stop your dig with Z to protect the reserve.'
  if(cost&&loads)return 'With '+cost+' sugar for digging, deliver '+loads+' fruit '+(loads===1?'load':'loads')+' by cooling.'
  if(!loads)return 'At this size, reserves should last through cooling.'
  // A pickup counts toward the required deliveries only if it reaches
  // the pantry. Show the total and the cargo separately until then.
  const carried=s.history?.holding?sugarCarriers(s).length:0
  if(carried){
    const packing=s.pledge?.state==='packing'&&s.pledge.kind==='sugar'
    return 'Need '+loads+' fruit '+(loads===1?'load':'loads')+' in total by cooling · '+
      carried+' in transit'+(packing?' before exports':'')+'.'
  }
  return 'At this size, plan on '+loads+' more fruit '+(loads===1?'load':'loads')+' by cooling.'
}
