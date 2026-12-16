// Sunrise Blvd at the American River. A north-up crop of the same NHD
// centerline and National Bridge Inventory point as Willow Creek. Only
// the point and river course are mapped. The flood and ledge are invented.
// See research/shared-sunrise.md. Keep this server independent of solo data.
export const project=([x,y])=>({x:712+(x-2339)/5,y:150+(y-1112)/5})
// Keep enough of the western approach to include the rounded banks of
// every segment within 106 Willow units of the active x = 1700 cut.
export const channel=[
  [1511,1999],[1605,1864],[1656,1776],
  [1688,1741],[1718,1698],[1752,1632],[1771,1602],[1788,1590],[1811,1577],
  [1838,1541],[1851,1501],[1876,1467],[1912,1451],[1954,1421],[2022,1372],
  [2171,1234],[2235,1197],[2312,1147],[2340,1112],[2368,1054],[2631,890],
  [2697,856],[2798,830],[2861,820],[2895,817],[2950,810],[2996,795],
  [3054,801],[3076,834],[3190,891],[3284,911],[3342,933]
].map(project)
export const deck=[project([2339,895]),project([2339,1380])]
export const turn={x:deck[0].x,y:Math.ceil(deck[0].y)}
export const halfWidth=36/5,bank=106/5,west=project([1700,0]).x
export const riverSite=n=>n?.region===2&&['Laurel','Ford','Brook','Heron','Gravel','Pool'].includes(n.name)

const reaches=channel.slice(1).map((q,i)=>{
  const p=channel[i],x=q.x-p.x,y=q.y-p.y
  const size=Math.hypot(x,y)
  return {p,x:x/size,y:y/size,size}
})

// Clip a worker's linear leg to an interval on one axis.
function clip(lo,hi,start,delta,min,max){
  if(!delta)return start<min||start>max?null:[lo,hi]
  const a=(min-start)/delta,b=(max-start)/delta
  lo=Math.max(lo,Math.min(a,b))
  hi=Math.min(hi,Math.max(a,b))
  return lo<hi?[lo,hi]:null
}

// First fraction of a *loaded* leg intersecting high water, or 1 when
// clear. Each reach is a rectangle plus round caps, as in riverWet.
// Check both banks, every turn and the weather at the actual crossing.
export function floodAt(a,b,tick,duration){
  const phase=tick%120
  if(Math.max(a.x,b.x)<west||phase+duration<=60)return 1
  const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy
  if(!len)return 1
  const active=clip(0,1,a.x,dx,west,900)
  if(!active)return 1
  const line=clip(...active,a.x,dx,turn.x-halfWidth,turn.x+halfWidth)
  const safe=line&&clip(...line,a.y,dy,deck[0].y,deck[1].y)
  let first=1
  function wet(lo,hi){
    if(lo>=hi||lo>=first)return
    // Keep the rise in whole seconds relative to this leg. Adding a
    // fractional entry to a long-running world clock can make a surge
    // at second 3 round up to 4 on the next visit to the same bend.
    const rise=Math.floor((phase+duration*lo)/120)*120+60-phase
    const edge=rise/duration,hit=Math.max(lo,edge)
    if(hit>=hi)return
    // A deadline uses ceil(duration * fraction). For example, a 25s
    // return would otherwise turn the exact 7s rise into 7.000000000000001.
    first=Math.min(first,hit===edge&&edge*duration>rise?edge-Number.EPSILON:hit)
  }
  function visit(lo,hi){
    if(safe){
      wet(lo,Math.min(hi,safe[0]))
      wet(Math.max(lo,safe[1]),hi)
    }else wet(lo,hi)
  }
  for(const {p,x,y,size} of reaches){
    const u=a.x-p.x,v=a.y-p.y
    const along=clip(...active,u*x+v*y,dx*x+dy*y,0,size)
    if(!along)continue
    const strip=clip(...along,u*y-v*x,dx*y-dy*x,-bank,bank)
    if(strip)visit(...strip)
  }
  for(const p of channel){
    const x=p.x-a.x,y=p.y-a.y
    const mid=(dx*x+dy*y)/len
    const span=(bank*bank-(x-mid*dx)**2-(y-mid*dy)**2)/len
    if(span<=0)continue
    const r=Math.sqrt(span)
    visit(Math.max(active[0],mid-r),Math.min(active[1],mid+r))
  }
  return first
}

// The same public fruit suggestion for the worker view and local rivals.
// Crossing on the south bank avoids the flood and both permanent stumps.
// Preserve an existing short path if every loaded leg already clears water.
const cache=new WeakMap()
export function fruitSteps(n,land){
  if(!riverSite(n))return land.steps
  if(cache.has(land))return cache.get(land)
  const steps=land.steps.map((step,i)=>{
    const path=[land.gates[i],step,land.crops[0]].filter(Boolean)
    return path.slice(1).some((p,j)=>floodAt(p,path[j],60,1)<1)?{x:594,y:378}:step
  })
  cache.set(land,steps)
  return steps
}
