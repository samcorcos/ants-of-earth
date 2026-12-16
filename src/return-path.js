// Pure path sampling shared by the trip recorder and the worker who
// drops a load. Keep the last point even if she dies on that step.
import {dist} from './terrain.js'

export const loss={
  silk:'Spider silk · load lost',
  flood:'Sunrise flood · load lost',
  tied:'Tie with Red · load lost',
  gate:'Red entrance · load lost',
  outnumbered:'Outnumbered by Red · load lost',
  fallen:'Red clash · carrier lost'
}

export function addPoint(r,p){
  const path=r.path
  const last=path.at(-1)
  if(last&&Math.abs(last.x-p.x)<.05&&Math.abs(last.y-p.y)<.05&&dist(last,p)<.05)return
  // Straight walking produces many nearly collinear samples. Keep turns.
  if(path.length>1){
    const prev=path.at(-2)
    const dx=p.x-prev.x,dy=p.y-prev.y
    if((last.x-prev.x)*(p.x-last.x)+(last.y-prev.y)*(p.y-last.y)>0&&
       Math.abs((last.x-prev.x)*dy-(last.y-prev.y)*dx)<.025*Math.hypot(dx,dy)){
      // This point replaces the previous straight segment's endpoint.
      last.x=p.x
      last.y=p.y
      return
    }
  }
  if(path.length>=160){
    r.sampled=true
    path.splice(1,158,...path.slice(1,159).filter((_,i)=>i%2===1))
  }
  path.push({x:p.x,y:p.y})
}

// Each known loss labels an existing return. A one-tick pickup followed
// by an immediate loss has no recorded walk, so don't invent a journey.
export function recordLoss(s,a,fate){
  if(a.revisit)delete a.revisit
  const r=!a.rival&&a.load&&s.traceRuns?.[a.id]
  if(!r)return
  addPoint(r,a)
  r.fate=fate
}
