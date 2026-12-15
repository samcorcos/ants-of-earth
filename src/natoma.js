// Lake Natoma. Public NHD shoreline in the Fair Oaks projection. See
// research/natoma.md for the crop, permissions and fictional drawdown.
export const lakeFrame={x:556.6,y:155.4,scale:.004}
export const lakeSeed=38642723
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

export function prepareNatoma(s){
  s.mode='natoma'
  // Open the turn around the point. Keep the path easy enough to read
  // that a player can choose a dry detour from the aerial projection.
  s.obstacles=s.obstacles.filter(o=>!(o.x===1490&&o.y===810))
  const fall=(id,x,y,n)=>Object.assign(s.foods[id],{x,y,amount:n,max:n})
  fall(0,1460,1060,3)
  fall(3,945,1475,18)
  fall(10,1300,540,32)
}

export default {
  id:'natoma',mode:'natoma',prepare:prepareNatoma,
  applies:s=>s.mode==='natoma',
  pace:(s,a)=>a.x<1600?marshPace(a.x,a.y,a.load):undefined
}
