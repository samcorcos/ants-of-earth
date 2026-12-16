// The gate total belongs to every worker who held the post. The archived
// line belongs to the last successful hand-guided trip before takeover.
const source=t=>['main crop','west seed','east seed'][t.source]
const same=(p,q)=>p&&q&&Math.hypot(p.x-q.x,p.y-q.y)<1
const own=(s,e,n)=>n&&n.id===e.site&&n.owner===s.me.id&&n.occupation>e.trail.occupation&&
  e.trail.owner===s.me.id&&e.trail.site===n.id&&e.trail.version===1

export function formerGate(s,e,esc,button){
  const t=e.trail
  if(!t||t.version!==1||t.owner!==s.me.id||t.site!==e.site)return ''
  const n=s.nodes.find(n=>n.id===e.site)
  const turn=t.turns?t.turns+(t.turns===1?' turn':' turns'):'direct'
  const count=t.trips+(t.trips===1?' delivery':' deliveries')
  const history='Worker '+t.worker+' held the post. Gate total · '+count+' · '+t.earned+
    ' stock. Last guided trail · '+source(t)+' · '+turn+'.'
  const action=own(s,e,n)&&t.points?button('trailhead:'+n.id+':'+n.occupation,'Revisit '+esc(n.name)):
    ' Reclaim the site to see the old trail.'
  return '<p class="f-brief">'+esc(history)+'</p>'+action
}

export function formerTrail(s,n,f,a){
  const pages=s.me.milestones
  const e=[pages?.defeat,pages?.loss].find(e=>e?.trail&&own(s,e,n))
  if(!e||!f)return
  const {points,source:crop}=e.trail
  if(!points||!same(points[0],f.gates[f.sites.indexOf(n.id)])||!same(points.at(-1),f.crops[crop]))return
  if(a?.owner&&a.owner!==s.me.id)return
  if(a?.route?.length===points.length-1&&a.route.every((p,i)=>same(p,points[i+1])))return
  return {tick:e.tick,points,name:source(e.trail)}
}

// Clicking an old dot issues one ordinary move. Field orders take integer
// points even if a previous mid-leg turn was at a fractional coordinate.
export function oldTurnAt(v,x,y){
  if(!v.showFormer||!v.former)return
  let hit,near=10
  for(const p of v.former.points.slice(1,-1)){
    const d=Math.hypot(p.x-x,p.y-y)
    if(d<near){
      near=d
      hit={x:Math.round(p.x),y:Math.round(p.y)}
    }
  }
  return hit
}
