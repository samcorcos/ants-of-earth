import {point} from './terrain.js'

// Traversable shoulders of the clearing. Both are clear of rocks in the
// original park yard. A replacement fruit or moved nest needs another plan.
export const southRim=[{x:1195,y:1355},{x:1480,y:1355}]
export const northRim=[{x:1195,y:1120},{x:1480,y:1120}]
export function originalPeach(s,f){
  return s.mode==='park'&&s.home.x===1150&&s.home.y===1200&&
    f?.id===0&&f.x===1550&&f.y===1200&&f.seen
}

// Loaded ants stamp a dot every 0.4 s. Read only the first 86 units from
// the mouth or fruit where a worker makes her decision. A single incidental
// crossing is insufficient. Both parts of the approach must still smell.
function scent(s,origin,bend){
  const dx=bend.x-origin.x,dy=bend.y-origin.y,d=Math.hypot(dx,dy)
  let near=0,far=0
  for(const p of s.trails){
    const x=p.x-origin.x,y=p.y-origin.y
    const along=(x*dx+y*dy)/d
    if(along<22||along>86||Math.abs(x*dy-y*dx)>10*d)continue
    if(along<54)near=Math.max(near,p.strength)
    else far=Math.max(far,p.strength)
  }
  return Math.min(near,far)
}

export function rimScent(s,f,loaded){
  const origin=loaded?f:s.home,at=loaded?1:0
  const south=scent(s,origin,southRim[at])
  const north=scent(s,origin,northRim[at])
  if(!south&&!north)return
  return {way:south>=north?southRim:northRim,seconds:Math.ceil(60*Math.max(south,north))}
}

// Named Repeat carriers reinforce the trail even in cloud. Other sisters
// can take a short cut, but cannot anticipate the next break in the clouds.
// Check again at pickup. Do not steer a carrier halfway through a crossing.
export function followRim(s,a,f,sunny){
  if(!originalPeach(s,f)||f.planned)return
  const mark=rimScent(s,f,!!a.load)
  if(!mark)return
  const goal=a.load?s.home:f
  if(!sunny&&!a.haul)return {path:[point(goal)],reason:'Cloud cover · crossing the peach clearing'}
  const [left,right]=mark.way
  const path=a.load?[right,left]:[left,right]
  const side=mark.way===southRim?'south':'north'
  const cue=a.load?'at the peach':'by the entrance'
  return {path:[...path,point(goal)],reason:(a.haul?'Renewing the route':'Trying a detour')+' · '+side+' rim scent '+cue}
}
