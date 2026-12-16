import {dist} from './terrain.js'

// Stop releases the picker for ordinary work. A load already headed to
// the cache still belongs there until she hands it off or loses it.
export function relayPicker(s,a){
  const r=s.satellite
  return !!r&&r.outer===a.id&&(!r.closing||!!a.load&&a.source===r.source&&
    a.task==='home'&&a.target!=null&&dist(a.target,r.cache)<1)
}
export const onRelay=(s,a)=>!!s.satellite&&(s.satellite.inner===a.id||relayPicker(s,a))
