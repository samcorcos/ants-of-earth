export function terrain(seed) {
  const home = {x:1150,y:1200}
  const rival = {x:2650,y:720,seen:false}
  const obstacles = [
    [1290,1120,50],[890,1120,83],[1250,1380,40],[1490,810,122],
    [1130,650,74],[1720,1340,110],[1580,1620,49],[670,1570,103],
    [460,800,111],[840,480,50],[2680,1380,109],[2500,1000,59],
    [2320,1590,55],[2510,380,40],[2870,630,65],[415,1820,54],
    [1070,1760,115],[1660,470,54],[2900,1830,125]
  ].map(([x,y,r])=>({x,y,r}))
  // Jitter patches around suitable habitat, keeping the opening three stable.
  let state=seed>>>0
  function random(){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  const used=[home,rival]
  const foods = [
    [1460,1060,'Peach',9],[740,920,'Moth',3],[1300,1550,'Beetle',8],
    [410,1330,'Plum',16],[1850,750,'Cricket',12],[2130,1370,'Beetle',19],
    [2830,1080,'Peach',12],[2440,580,'Moth',5],[1560,1940,'Plum',25],
    [580,380,'Beetle',14],[1700,240,'Peach',26],[290,2000,'Cricket',8],
    [2210,1870,'Peach',35],[2970,380,'Plum',14],[2100,420,'Moth',5],
    [970,240,'Moth',4],[2730,2020,'Cricket',11],[1830,1190,'Plum',19]
  ].map(([x,y,name,n],id)=>{
    if(id>2){
      for(let attempt=0;attempt<40;attempt++){
        const p={x:x+(random()-.5)*380,y:y+(random()-.5)*380}
        if(p.x<100||p.y<100||p.x>3100||p.y>2100) continue
        if(obstacles.some(o=>dist(o,p)<o.r+80)||used.some(o=>dist(o,p)<180)) continue
        x=p.x
        y=p.y
        break
      }
    }
    used.push({x,y})
    const kind = ['Peach','Plum'].includes(name) ? 'sugar' : 'protein'
    const max = n + (Math.imul(seed+1,48271*(id+1))>>>9)%4
    return {x,y,name,kind,id,max,amount:max,heavy:name==='Beetle',seen:false}
  })
  return {home,rival,obstacles,foods}
}

export const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
export const point = ({x,y}) => ({x,y})
export function passable(s, p){
  const x=Math.max(15,Math.min(3185,p.x)), y=Math.max(15,Math.min(2185,p.y))
  for(const o of s.obstacles) {
    if(Math.abs(x-o.x)<o.r+8&&Math.abs(y-o.y)<o.r+8&&dist({x,y},o)<o.r+8) {
      const angle=Math.atan2(y-o.y,x-o.x)
      return {x:o.x+Math.cos(angle)*(o.r+8),y:o.y+Math.sin(angle)*(o.r+8)}
    }
  }
  return {x,y}
}

function visible(s,a,b) {
  const dx=b.x-a.x, dy=b.y-a.y, len2=dx*dx+dy*dy||1
  for(const o of s.obstacles){
    const x=o.x-a.x, y=o.y-a.y
    const t=Math.min(1,Math.max(0,(x*dx+y*dy)/len2))
    if((x-t*dx)**2+(y-t*dy)**2<(o.r+7)**2) return false
  }
  return true
}

// Sample a worker's actual walk. A 24-unit chord can cut inside the
// clearance of a rock she slid around. Keep the preceding footprint
// before that first crossing, and at sharp steering changes (even if
// the next order was a click). Keep the ordinary sampling on straights.
export function recordFootstep(s,a,x,y,arrived){
  const path=a.crumbs,p=path.at(-1)
  if(p&&a.task==='drive'){
    const vx=x-p.x,vy=y-p.y,dx=a.x-x,dy=a.y-y
    // Other walks already include the visibility graph's turns.
    if(Math.abs(vx*dy-vy*dx)>(vx*dx+vy*dy)/4||!visible(s,p,a))path.push({x,y})
  }
  if(arrived||!p||dist(a,path.at(-1))>=24)path.push(point(a))
  while(path.length>120)path.shift()
}

// A* over a reusable visibility graph of circumscribed octagons.
// Cache stores geometry only. Restoring a JSON save rebuilds it lazily.
const graphs=new WeakMap()
function graph(s) {
  if(graphs.has(s.obstacles)) return graphs.get(s.obstacles)
  const nodes=[]
  for(const o of s.obstacles) for(let i=0;i<8;i++){
    const r=(o.r+9)/Math.cos(Math.PI/8)
    const p={x:o.x+r*Math.cos(i*Math.PI/4), y:o.y+r*Math.sin(i*Math.PI/4)}
    if(visible(s,p,p)) nodes.push(p)
  }
  // Defer each row of visibility checks until A* actually expands it.
  const map=new Map(nodes.map(p=>[p,null]))
  graphs.set(s.obstacles,map)
  return map
}
export function route(s,a,b) {
  const goal=passable(s,b)
  if(visible(s,a,goal)) return [goal]
  const links=graph(s)
  const open=new Set([a]), cost=new Map([[a,0]]), prior=new Map()
  while(open.size) {
    let best=Infinity, p
    for(const q of open){
      const d=cost.get(q)+dist(q,goal)
      if(d<best) {best=d;p=q}
    }
    if(visible(s,p,goal)){
      const path=[goal]
      while(p!==a) {path.push(point(p));p=prior.get(p)}
      return path.reverse()
    }
    open.delete(p)
    let neighbors=links.get(p)
    if(!neighbors){
      neighbors=[]
      for(const q of links.keys())if(p!==q&&visible(s,p,q))neighbors.push(q)
      if(p!==a)links.set(p,neighbors)
    }
    for(const q of neighbors){
      const d=cost.get(p)+dist(p,q)
      if(cost.has(q)&&cost.get(q)<=d) continue
      prior.set(q,p)
      cost.set(q,d)
      open.add(q)
    }
  }
  return []
}

// A stylized day. Walking, brood development and daylight run on separate clocks.
export const slabLeft=y=>1880+.054*(y-1100)
export const coolY=x=>1100+60*Math.sin((x-1880)*.017)
export const heat=time=>Math.max(0,Math.sin((time-240)*Math.PI/480))
export const exposed=(x,y)=>
  x>slabLeft(y)&&x<slabLeft(y)+350&&Math.abs(y-coolY(x))>36

function travelCost(path,start,temp){
  let last=start,total=0
  for(const p of path){
    const length=dist(last,p), count=Math.ceil(length/25)
    for(let i=0;i<count;i++){
      const t=(i+.5)/count
      const inSun=exposed(last.x+t*(p.x-last.x),last.y+t*(p.y-last.y))
      total+=length/count/(inSun?1-.65*temp:1)
    }
    last=p
  }
  return total
}

// Newly calculated autonomous routes can take a longer, shaded crossing.
// Retain the original route when the time saving would be negligible.
export function shadedRoute(s,start,end,path){
  if(s.heat<.4||Math.min(start.x,end.x)>1880||Math.max(start.x,end.x)<2230) return path
  const crack=Array.from({length:11},(_,i)=>{
    const x=1860+39*i
    return {x,y:coolY(x)}
  })
  if(start.x>end.x) crack.reverse()
  const detour=route(s,start,crack[0]).concat(crack.slice(1),route(s,crack.at(-1),end))
  return travelCost(detour,start,s.heat)<.96*travelCost(path,start,s.heat)?detour:path
}
