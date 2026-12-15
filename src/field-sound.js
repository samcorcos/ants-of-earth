// Place water and the approaching kitchen shadow in the listener's frame.
// Distances are simulation units. Gain and timing are artistic choices.
import {coast,river} from './locality.js'

export function nearestBank(line,ear){
  let x,y,d2=Infinity
  for(let i=1;i<line.length;i++){
    const [px,py]=line[i-1],[qx,qy]=line[i],dx=qx-px,dy=qy-py
    const t=Math.max(0,Math.min(1,((ear.x-px)*dx+(ear.y-py)*dy)/(dx*dx+dy*dy||1)))
    const u=px+t*dx,v=py+t*dy,d=(u-ear.x)**2+(v-ear.y)**2
    if(d<d2){x=u;y=v;d2=d}
  }
  return {x,y}
}

export function position(ear,source,heading=0){
  const x=source.x-ear.x,y=source.y-ear.y,d=Math.hypot(x,y)
  const side=x*Math.cos(heading)+y*Math.sin(heading)
  return {pan:.84*side/Math.max(d,130),level:1/(1+(d/470)**2)}
}

export function sceneMix(s,ear,heading=0){
  const {habitat:id,ecology:e}=s
  if(!e||!ear)return {}
  const t=e.age%150+(e.fraction||0)
  if(id==='creek'||id==='coast'){
    const tide=id==='coast'
    const rise=Math.max(0,Math.min(1,tide?(t-60)/30:(t-65)/35))
    const {level,pan}=position(ear,nearestBank(tide?coast:river,ear),heading)
    return {water:{level:level*(.32+.68*rise),pan,tide}}
  }
  if(id==='house'){
    const k=e.kitchen
    // Only the existing, visible warning can make a sound. A quiet
    // kitchen reveals nothing about where the next footsteps will fall.
    if(!k?.next||e.swept||t>=115)return {}
    const north=k.next==='north',until=Math.max(0,k.at-t)
    const pos=position(ear,{x:1315,y:north?885-until*13:1390+until*13},heading)
    return {step:{pan:pos.pan,level:pos.level*(.4+.6*Math.max(0,1-until/14)),north}}
  }
  return {}
}
