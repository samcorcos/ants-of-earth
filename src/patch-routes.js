import {parkWay,preparePark} from './park.js'
import {isWindow} from './cover.js'
import {terrain} from './terrain.js'
import {planRoute} from './trail.js'

const north=[{x:1195,y:1120},{x:1480,y:1120}]
// Compare the two detours under full sun even if the clouds have arrived.
// A selected trail should not jump to another part of the map as time passes.
let last
export function patchRoutes(seed){
  if(last?.seed===seed)return last
  const s={...terrain(seed),seed,time:0,heat:0,ants:[]}
  preparePark(s)
  const time=path=>planRoute(s,s.foods[0],path).seconds
  const way=isWindow(seed)&&time(north)<time(parkWay)?north:parkWay
  const label=isWindow(seed)?way===north?'North rim':'South rim':'Green rim'
  last={seed,way,label,direct:time([]),detour:time(way)}
  s.time=60
  last.cloud=time([])
  return last
}
