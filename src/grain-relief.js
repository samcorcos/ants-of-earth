import {grainPortion,lineageOrder} from './lineage.js'
import {reserveWait} from './grain-window.js'
import {frameCost} from './descent.js'
import {workTime} from './tunnels.js'
import {starvationTime,workerSeconds} from './economy.js'

const ticks=seconds=>Math.ceil(seconds*30-1e-6)
export const ticksToLoss=s=>ticks(starvationTime-(s.hungry||0))

// Local unloading precedes upkeep. Convoys and the weather reserve follow.
// Compare their ticks before rounding either clock for display.
export function sugarBeforeLoss(s,t){
  const local=t.task==='deposit'
  const due=ticks((1-t.progress)*(local?workTime(s,'deposit'):t.duration))
  return local?due<=ticksToLoss(s):due<ticksToLoss(s)
}

// Quote the two ordinary Lineage orders against this nest's current bill.
// Leave damp batches alone. Sprouted grain already counts toward upkeep.
export function grainRelief(s){
  if(s.over||s.incubation||s.sugar||s.lineage?.species!=='seed')return
  const e=s.lineage.economy
  if(e?.policy!=='reserve'||!e.reserve||e.tray?.ripe||s.heat>=.4)return
  const workers=s.ants.filter(a=>!a.rival&&!a.visiting).length
  if(!workers)return
  const amount=grainPortion(s,'mill'),later=grainPortion(s,'reserve',true),wait=reserveWait(s)
  const loss=Math.max(0,Math.ceil(starvationTime-(s.hungry||0)))
  // Upkeep runs before the hunger check. Use the same next 30 Hz charge
  // as grow(), before any later climate or regional adjustment.
  const thin=amount===1&&s.energy+(workers+frameCost(s.ants))/30>=workerSeconds
  return {key:[s.seed,s.tick,e.reserve,e.tray?.n||0].join('.'),amount,
    left:e.reserve-amount,later,heat:Math.ceil(wait),loss,risk:ticks(wait)>=ticksToLoss(s),thin}
}

export function millOnce(s,key){
  const offer=grainRelief(s)
  if(!offer||offer.key!==key)return
  lineageOrder(s,'mill')
  lineageOrder(s,'reserve')
  return offer
}
