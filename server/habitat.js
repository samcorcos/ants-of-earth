// The schematic land cover is inferred from the region's climate label.
// Each half of a 4×3 region shares one contest. Gate order depends on site
// IDs, never on occupancy, traffic or a player's choice of viewing region.
const maps=new WeakMap()
const terrain=new Map()
const style=climate=>/marsh|coast|seasonal wet|mangrove|water|flood|delta|rice|lake|monsoon/i.test(climate)?'marsh':
  /forest|wood|canopy|ghat/i.test(climate)?'roots':'scrub'
export function ordinary(n){
  return n.id!==5 && n.id!==6 && !(n.region===4&&['Vancouver Ridge','Vancouver Verge'].includes(n.name))
}
// A region snapshot includes all of its entrances in ID order. Use the
// same grouping for the public map before a worker has rights to a field.
export function gateGroups(nodes){
  const columns=new Map(), groups=[]
  for(const n of nodes){
    if(!ordinary(n))continue
    const key=n.region*2+Number(n.x>=50)
    let local=columns.get(key)
    // Extra seed banks are appended to the world. They cannot replace or
    // move a gate. Further groups are only for very crowded legacy worlds.
    if(!local || local.sites.length===6){
      local={id:n.id,sites:[]}
      columns.set(key,local)
      groups.push(local)
    }
    local.sites.push(n.id)
  }
  return groups
}
function build(w){
  const bySite=[]
  for(const local of gateGroups(w.nodes)){
    const r=w.regions[w.nodes[local.id-1].region]
    const cover=style(r.climate)
    const clock=r.id<4?0:r.lat<0?2:1
    const variant=(Math.imul(local.id^w.seed,0x9e3779b1)>>>24)%16
    local.code=cover+'-'+clock+'-'+variant
    local.sites.forEach((id,i)=>bySite[id]={local,i})
  }
  maps.set(w.nodes,bySite)
  return bySite
}
export function layout(w){
  let all=maps.get(w.nodes)
  if(all?.length!==w.nodes.length+1)all=build(w)
  return all
}
export function spot(w,n){
  return layout(w)[n.id]
}

const gates=[56,312,184].flatMap(y=>[{x:75,y},{x:825,y}])
const diets={
  marsh:{name:'Nectar',wet:[5,60],dry:[2,40]},
  roots:{name:'Fallen fruit',wet:[4,45],dry:[3,55]},
  scrub:{name:'Seed head',wet:[2,35],dry:[5,65]}
}
export const cropName=climate=>diets[style(climate)].name
export function habitat(code){
  if(terrain.has(code))return terrain.get(code)
  const [cover,mode,variant]=code.split('-')
  const period=mode==='0'?60:300, phase=mode==='1'?0:1
  const shift=(variant%4-1.5)*10
  const pools=[0,1].map(i=>({
    x:i?594:306,y:195+shift+(i===variant%2?42:-42),r:52+4*(variant>>2)
  }))
  const {name,wet,dry}=diets[cover]
  const crops=[{x:450+shift,y:200+(variant%2?10:-10),name},
    {x:188,y:205,name:'Seed',value:1,renew:30},{x:712,y:205,name:'Seed',value:1,renew:30}]
  const moist=t=>(Math.floor(t/period)+phase)%2===0
  const blocked=t=>cover==='roots'||(cover==='scrub'?!moist(t):moist(t))
  const change=t=>period-t%period
  const food=(i,t)=>{
    if(i)return crops[i]
    const [value,renew]=moist(t)?wet:dry
    return {...crops[0],value,renew}
  }
  const steps=gates.map((g,i)=>via(g,crops[0],pools[i%2]))
  const layout={gates,steps,pools,crops,cover,moist,blocked,change,food}
  terrain.set(code,layout)
  return layout
}

// A suggested high path is public. It remains passable if the weather turns.
// Real-time movement still tests every segment, whether a human or AI walks.
function open(a,b,p){
  const x=b.x-a.x,y=b.y-a.y
  const u=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y)))
  return Math.hypot(p.x-a.x-u*x,p.y-a.y-u*y)>p.r+6
}
function via(gate,fruit,pool){
  if(open(gate,fruit,pool))return null
  const cost=q=>[gate,fruit].reduce((time,p)=>time+Math.ceil(Math.hypot(p.x-q.x,p.y-q.y)/48),0)
  const turns=[32,378,68,342,108,302].map(y=>({x:pool.x,y}))
  return turns.filter(q=>open(gate,q,pool)&&open(q,fruit,pool)).sort((a,b)=>cost(a)-cost(b))[0]
}

// Names and occupancy are already public on the regional map. A landing
// preview must never reveal the other colony's trail, worker or guards.
export function footing(w,n){
  const {local}=spot(w,n)
  const {cover}=habitat(local.code)
  return {cover,occupied:local.sites.filter(id=>w.nodes[id-1].owner).length}
}

// A positive fit favors this outward leg. Repeated selection can carry a
// family past another arrival threshold, at a cost in the opposite season.
// Keep the original pace on old Fig and Salmonberry routes.
export function outwardPace(fit,district){
  const gain=district?Math.min(.31,Math.abs(fit)*(.0009+.000025*Math.abs(fit))):Math.min(.2,Math.abs(fit)*.0068)
  return 1+Math.sign(fit)*gain
}
