// The same 650 × 460 Fair Oaks frame as the local Atlas. A tile is two
// display pixels wide. Endpoints are scenario locations, never player GPS.
import {americanRiver} from './geography.js'
import {isWindow,sample} from './cover.js'
import {homeAnchor,projected,riverStart} from './river-plan.js'
import {deck} from './sunrise.js'
import {parkAnchor,parkSeed,parkLight} from './park.js'

export const neighbors={garden:[278,97],house:[325,312]}
const width=325,rows=230,size=width*rows
const index=(x,y)=>Math.floor(y/2)*width+Math.floor(x/2)
const center=i=>[2*(i%width)+1,2*Math.floor(i/width)+1]
const green=1,open=2,crossing=3
const kmPerPixel=.3048006096/(.095*.195*1000)

let land
function raster(){
  if(land)return land
  land=new Uint8Array(size)
  for(let i=0;i<size;i++){
    const n=sample(i%width,Math.floor(i/width))
    if(n!==undefined)land[i]=n>=53?green:open
  }
  // The water screen can miss a narrow channel. Keep the projected NHD
  // centerline closed too. Never join disjoint hydrographic features.
  for(const line of americanRiver.split('M').slice(1)){
    let last
    for(const pair of line.split('L')){
      const [x,y]=pair.split(' ').map(Number)
      if(last){
        const dx=last[0]-x,dy=last[1]-y
        const steps=Math.ceil(Math.hypot(dx,dy)*2)
        for(let j=0;j<=steps;j++){
          const u=x+dx*j/steps,v=y+dy*j/steps
          if(u>=0&&u<650&&v>=0&&v<460)land[index(u,v)]=0
        }
      }
      last=[x,y]
    }
  }
  // Only the invented protected ledge on the existing Sunrise field can
  // cross these closed cells. Ordinary land along the span stays unchanged.
  const [x,top]=projected(deck[0].x,deck[0].y)
  const [,bottom]=projected(deck[1].x,deck[1].y)
  for(let y=top;y<=bottom;y++)land[index(x,y)]||=crossing
  return land
}

// Four small reverse shortest-path trees, reused across all starts. Avoid
// cutting diagonally across a blocked river corner. Use deterministic heap
// ordering and allow stale entries instead of searching the queue to update.
const trees=new Map()
function paths(id,covered,from){
  const key=id+covered
  const terrain=raster()
  if(!trees.has(key)){
    const to=index(...neighbors[id])
    const cost=new Float64Array(size).fill(Infinity)
    cost[to]=0
    trees.set(key,{cost,next:new Int32Array(size).fill(-1),settled:new Uint8Array(size),cells:[to],times:[0]})
  }
  const {cost,next,settled,cells,times}=trees.get(key)
  const weight=i=>covered&&terrain[i]!==green?1/.26:1
  // Stop once this origin can follow a complete route. A later campaign
  // farther away can resume the same search from this frontier.
  while(cells.length&&!settled[from]){
    const here=cells[0],time=times[0],last=cells.pop(),value=times.pop()
    if(cells.length){
      let i=0
      while(2*i+1<cells.length){
        let j=2*i+1
        if(times[j+1]<times[j])j++
        if(times[j]>=value)break
        cells[i]=cells[j];times[i]=times[j]
        i=j
      }
      cells[i]=last;times[i]=value
    }
    if(time!==cost[here])continue
    settled[here]=1
    const x=here%width
    for(let dy=-width;dy<=width;dy+=width)for(let dx=-1;dx<=1;dx++){
      if(!dx&&!dy||x+dx<0||x+dx>=width)continue
      const i=here+dx+dy
      if(!terrain[i]||dx&&dy&&(!terrain[here+dx]||!terrain[here+dy]))continue
      const candidate=time+(dx&&dy?Math.SQRT2:1)*(weight(here)+weight(i))
      if(candidate>=cost[i])continue
      cost[i]=candidate
      next[i]=here
      let j=cells.length
      while(j){
        const parent=(j-1)>>1
        if(times[parent]<=candidate)break
        cells[j]=cells[parent];times[j]=times[parent]
        j=parent
      }
      cells[j]=i;times[j]=candidate
    }
  }
  return next
}

function walk(from,id,covered){
  raster()
  let here=index(...from)
  // Three selectable windows meet the rasterized river even though the
  // underlying reflectance looks dry. Pick one consistent adjacent bank.
  const inferred=!land[here]
  if(inferred)here=[here-width,here-1,here+1,here+width].find(i=>land[i])
  const next=paths(id,covered,here)
  const end=index(...neighbors[id])
  const trail=[]
  let distance=0,shelter=0,bridge=false
  function add(at,tile){
    const last=trail.at(-1)
    const length=last?Math.hypot(at[0]-last.at[0],at[1]-last.at[1]):0
    if(last&&!length)return
    const shade=land[tile]===green
    bridge||=land[tile]===crossing
    if(last)shelter+=length*(Number(last.shade)+Number(shade))/2
    distance+=length
    trail.push({at,length,shade})
  }
  add(from,here)
  while(here!==end){
    if(!(next[here]>=0))return
    add(center(here),here)
    here=next[here]
  }
  add(center(end),end)
  add(neighbors[id],end)
  return {trail,inferred,bridge,distance,km:distance*kmPerPixel,percent:Math.round(100*shelter/distance)}
}

// The three named bends are river points. The ant yard has no surveyed
// position. Use the closest dry cell center within two tiles of the pin,
// excluding both the Landsat water mask and the NHD channel and span.
const landings=new Map()
export function bankLanding(seed){
  if(landings.has(seed))return landings.get(seed)
  if(!riverStart(seed))return
  const [x,y]=homeAnchor({seed}),tile=index(x,y),terrain=raster()
  let point,best=Infinity
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const i=tile+dx+width*dy
    if(terrain[i]!==green&&terrain[i]!==open)continue
    const p=center(i),distance=Math.hypot(p[0]-x,p[1]-y)
    if(distance<best){best=distance;point=p}
  }
  landings.set(seed,point)
  return point
}

let previous
export function corridors(seed,id){
  if(!Object.hasOwn(neighbors,id))return
  if(previous?.seed===seed&&previous.id===id)return previous
  const bank=bankLanding(seed)
  if(!bank&&seed!==parkSeed&&!isWindow(seed))return
  const from=bank||parkAnchor(1150,1200,seed)
  const short=walk(from,id,false),shade=walk(from,id,true)
  if(short&&shade){
    if(bank)short.inferred=shade.inferred=true
    previous={seed,id,short,shade}
  }
  else previous=undefined
  return previous
}

// Compressed time. Each half segment uses its own tile's exposure. A
// migrant leaves on a fixed route but the cloud can pass during her walk.
const pace=10,handling=5
function passage(route,start,stamps){
  let time=handling
  const take=(d,shade)=>d/(pace*(shade?1:1-.74*parkLight(start+time)))
  if(stamps)stamps.push(time)
  const t=route.trail
  for(let i=1;i<t.length;i++){
    const span=t[i].length/2
    time+=take(span,t[i-1].shade)
    time+=take(span,t[i].shade)
    if(stamps)stamps.push(time)
  }
  return Math.ceil(time+handling)
}

// A sister coming back walks the same cells in reverse, with each
// segment's length transferred to its new endpoint. The weather can
// change along the way, so recalculate passage in travel order.
const reverse=new WeakMap()
function inbound(route){
  if(!reverse.has(route)){
    const trail=route.trail.slice().reverse().map((p,i,list)=>({...p,length:i?list[i-1].length:0}))
    reverse.set(route,{...route,trail})
  }
  return reverse.get(route)
}

export function migrationWalk(a,n,role,start){
  if(!a?.sim||!n||a.sim.relocated||n.sim?.relocated)return
  const back=n.id==='home',home=back?n:a,s=home.sim
  if(home.id!=='home'||!s?.mode||s.mode!=='park'&&riverStart(s.seed)?.mode!==s.mode)return
  const pair=corridors(s.seed,back?a.id:n.id)
  if(!pair)return
  // The same daylight clock prices both directions. A daughter nest's
  // own age begins later and must not move her walk to another season.
  start??=s.time
  const covered=role==='carrier'||role!=='scout'&&parkLight(start)>.4
  const selected=covered?pair.shade:pair.short
  const route=back?inbound(selected):selected
  return {route,covered,seconds:passage(route,start),label:covered?'Cover':'Short'}
}

// Before a queen flight compare the terrain only. Her workers leave
// later, when a daughter has room, and the light may have changed.
export function previewWalk(a,n){
  if(!n||a?.owner!=='us'||!a.sim)return
  if(n.owner==='wild'){
    if(a.id!=='home'||!riverStart(a.sim.seed)||a.sim.ants.filter(b=>!b.rival).length<6)return
  }else if(n.owner!=='us'||!n.sim?.rooms)return
  return migrationWalk(a,n,'scout')
}

export function walkPosition(route,start,seconds){
  const stamps=[]
  passage(route,start,stamps)
  let i=1
  while(i<stamps.length-1&&stamps[i]<seconds)i++
  const p=Math.max(0,Math.min(1,(seconds-stamps[i-1])/(stamps[i]-stamps[i-1])))
  const [x,y]=route.trail[i-1].at,[u,v]=route.trail[i].at
  return [x+p*(u-x),y+p*(v-y),Math.atan2(v-y,u-x)]
}
