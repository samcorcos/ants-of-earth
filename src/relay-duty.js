import {dist} from './terrain.js'

// Stop releases the picker for ordinary work. A load already headed to
// the cache still belongs there until she hands it off or loses it.
export function relayPicker(s,a){
  const r=s.satellite
  return !!r&&r.outer===a.id&&(!r.closing||!!a.load&&a.source===r.source&&
    a.task==='home'&&a.target!=null&&dist(a.target,r.cache)<1)
}
export const onCacheWatch=(s,a)=>s.satellite?.guard!=null&&s.satellite.guard===a.id
export const onRelay=(s,a)=>!!s.satellite&&(s.satellite.inner===a.id||onCacheWatch(s,a)||relayPicker(s,a))

// A worker can finish gathering while the stored fruit still needs a porter.
// Her identity only applies while she actually belongs to the crew.
export function relayRelease(s){
  const r=s.satellite
  if(!r)return ''
  const find=id=>s.ants.find(a=>!a.rival&&a.id===id)
  const a=find(r.outer),b=find(r.inner)
  if(!b)return ''
  const number=a=>'#'+String(Number(a.number??a.id+1)).padStart(2,'0')
  const guard=r.guard!=null&&find(r.guard)
  const last='Porter '+number(b)+' finishes the cache.'+(guard?' Release Guard '+number(guard)+' in Orders.':'')
  if(r.closing)return 'Fruit relay ending. '+(a&&relayPicker(s,a)?'Picker '+number(a)+' finishes her load. ':'')+last
  if(a)return 'Fruit relay · Stop in Orders releases picker '+number(a)+(a.load?' after her load. ':'. ')+last
  return ''
}
