// Lake Natoma, Bureau of Reclamation, American River study, CC0.
// See research/earth.md and research/natoma.md for coordinates and license.
// Static public terrain only. No private starting point or colony state.
export const shore=[
  [-475,1350],[225,925],[675,800],[925,725],[1475,725],[1600,775],
  [1100,900],[750,1075],[650,1175],[850,1350],[1325,1225],[1350,1625],
  [1200,1800],[525,2000],[-25,2425]
]

// The NHD lake lies to the left. The edge joining the endpoints is fully
// outside the board. Seasonal recession exposes the margin as sticky mud.
export function muddy(x,y){
  if(x>=1600||y<725)return false
  let wet=false
  for(let i=1;i<shore.length;i++){
    const [a,b]=shore[i-1],[c,d]=shore[i]
    if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))wet=!wet
  }
  return wet
}
export const wetEmpty=.42,wetLoaded=.12
export function marshPace(x,y,loaded){
  return muddy(x,y)?(loaded ? wetLoaded : wetEmpty):1
}

// A north-up crop of the same point in the shared Folsom district.
// The exposed mud, both paces and all the gates are game assumptions.
const project=([x,y])=>({x:170+.4*(x-1600),y:113+.4*(y-775)})
export const bank=shore.map(project)
export const turn=project([1650,805])
export const lakeSite=n=>n?.region===1&&['Cove','Spillway','Granite','Beach','Ridge','Driftwood'].includes(n.name)
// The fictional margin firms during the second half of Dry. Each leg
// keeps its departure conditions, including a return already underway.
export const soft=(wet,left)=>wet||left>30
const cross=(x,y,u,v)=>x*v-y*u

// Clip once per crossing. The same piecewise-linear curve gives arrival
// times at obstacles and the visible position between server updates.
export function crossing(a,b,loaded){
  if(Math.min(a.x,b.x)>=170||Math.max(a.y,b.y)<=93)return
  const dx=b.x-a.x,dy=b.y-a.y
  if(!dx&&!dy)return
  const cuts=[0,1]
  for(let i=1;i<bank.length;i++){
    const p=bank[i-1],x=bank[i].x-p.x,y=bank[i].y-p.y
    const d=cross(dx,dy,x,y)
    if(!d)continue
    const k=cross(p.x-a.x,p.y-a.y,dx,dy)/d
    const t=cross(p.x-a.x,p.y-a.y,x,y)/d
    if(k>=0&&k<=1&&t>0&&t<1)cuts.push(t)
  }
  cuts.sort((x,y)=>x-y)
  const times=[0]
  for(let i=1;i<cuts.length;i++){
    const m=(cuts[i-1]+cuts[i])/2
    const pace=marshPace(1600+(a.x+dx*m-170)/.4,775+(a.y+dy*m-113)/.4,loaded)
    times.push(times[i-1]+(cuts[i]-cuts[i-1])/pace)
  }
  const cost=times.at(-1)
  if(cost<1+1e-10)return
  const map=(from,to,x)=>{
    if(x<=0)return 0
    for(let i=1;i<from.length;i++)if(x<=from[i]){
      return to[i-1]+(to[i]-to[i-1])*(x-from[i-1])/(from[i]-from[i-1])
    }
    return to.at(-1)
  }
  return {cost,time:t=>map(cuts,times,t)/cost,progress:t=>map(times,cuts,t*cost)}
}
