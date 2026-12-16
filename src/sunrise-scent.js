import {dist,route} from './terrain.js'

// A loaded worker lays a mark about every 21 units. Check three sections
// of the first 152 units toward the nearby ramp, within sight of the fruit.
// A passing trail, a line on a map or scent on the far bank is insufficient.
export function ledgeScent(s,f,ramp){
  const length=dist(f,ramp),dx=(ramp.x-f.x)/length,dy=(ramp.y-f.y)/length
  const sections=[0,0,0]
  for(const p of s.trails){
    const x=p.x-f.x,y=p.y-f.y
    const along=x*dx+y*dy
    if(along<20||along>=152||Math.abs(x*dy-y*dx)>10)continue
    const i=Math.floor((along-20)/44)
    sections[i]=Math.max(sections[i],p.strength)
  }
  return Math.round(60*Math.min(...sections))
}

// Read the water at pickup. Sisters can miss a shortcut just before the
// flood recedes. They do not see the timetable or another ant's memories.
export function ledgeReturn(s,a,f,deck){
  if(!a.auto||a.rival||a.visiting||!a.load||!f.taught||!f.seen||f.planned||dist(a,f)>1)return
  const phase=s.ecology?.phase
  if(phase!=='Water rising'&&phase!=='Flood')return
  const [north,south]=deck
  if(!ledgeScent(s,f,south))return
  const path=[...route(s,a,south),...route(s,south,north),...route(s,north,s.home)]
  return {path,reason:phase+' · ledge scent at pickup · trying Sunrise'}
}
