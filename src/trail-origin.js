import {route} from './terrain.js'

const same=(a,b)=>a?.x===b.x&&a.y===b.y

// The stored line prepends an approach from the main gate whenever
// a scout's first crumb is elsewhere. East departures therefore have
// an approach ending at the shaft followed by the first crumb there.
// Drop only that synthetic prefix on the map. A real walk between the
// entrances, a partial track and the underlying recording stay intact.
export function learnedWalk(s,f){
  const points=f.taught&&f.line
  if(!points?.length)return
  if(s.shaft&&!same(points[0],s.home)){
    const end=points.findIndex((p,i)=>same(p,s.shaft)&&same(points[i+1],s.shaft))
    if(end===0)return points.slice(1)
    if(end>0){
      const prefix=route(s,s.home,s.shaft)
      if(prefix.length===end+1&&prefix.every((p,i)=>same(points[i],p)))return points.slice(end+1)
    }
  }
  return [s.home,...points]
}
