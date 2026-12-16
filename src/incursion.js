import {raidFieldTime,gateRadius} from './raids.js'
import {worker} from './sim.js'
import {passable,dist,route,point} from './terrain.js'

// A regional raid spends its last twenty seconds in the target simulation.
// These workers belong to a visiting party. They do not eat, reproduce or
// recruit from the resident rival colony. Anyone can scatter them on contact.
export function arriveParty(s,t){
  const entry=s.shaft||s.home
  t.raiders=[]
  t.door=point(entry)
  // Old journeys approach from the southeast. A different bearing uses
  // the same offsets, pathfinding, final entrance and time allowance.
  const dx=t.side==='NW'||t.side==='SW'?-1:1
  const dy=t.side==='NW'||t.side==='NE'?-1:1
  for(let i=0;i<3;i++){
    const a=worker(s,true)
    s.rival.issued--
    const start=passable(s,{x:entry.x+dx*(375+i*18),y:entry.y+dy*(520+i*14)})
    Object.assign(a,start,{auto:false,task:'move',target:point(entry),path:route(s,start,entry),
      visiting:true,reason:'Raiding the pantry',visible:false})
    t.raiders.push(a.id)
  }
  s.incursion={entry:point(entry),ends:s.time+raidFieldTime}
}
export function withdrawParty(s,t){
  if(!t.raiders)return false
  const raiders=s.ants.filter(b=>t.raiders.includes(b.id)&&b.visiting)
  const brokeThrough=raiders.some(b=>dist(b,t.door)<60&&b.health===1&&b.task!=='flee')
  s.ants=s.ants.filter(a=>!raiders.includes(a))
  delete s.incursion
  return !brokeThrough
}

export function drawIncursion(ctx,s,zoom){
  const r=s.incursion
  if(!r)return
  const a=r.entry
  ctx.save()
  ctx.strokeStyle='#ff8561';ctx.lineWidth=3/zoom
  ctx.beginPath()
  ctx.arc(a.x,a.y,gateRadius+Math.sin(s.time*4)*8,0,Math.PI*2)
  ctx.stroke()
  ctx.setLineDash([10/zoom,8/zoom])
  for(const b of s.ants)if(b.visiting&&b.visible&&b.health===1){
    ctx.beginPath();ctx.moveTo(b.x,b.y)
    for(const p of b.path)ctx.lineTo(p.x,p.y)
    ctx.stroke()
  }
  ctx.restore()
}
