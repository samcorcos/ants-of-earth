// The watercourse is mapped. A cool strip within 80 m of that centerline
// on a hot day is an invented local weather rule. Keep the Landsat values
// unchanged so open ground stays visibly different from leafy cover.
import {americanRiver} from './geography.js'
import {windowAnchor,isWindow} from './cover.js'

export const meters=.3048006096/(.095*.195)
export const reach=80/meters
const radius=reach*40
const channel=[]
for(const run of americanRiver.split('M').slice(1)){
  let a
  for(const item of run.split('L')){
    const b=item.split(' ').map(Number)
    if(a)channel.push([a,b])
    a=b
  }
}

// Clip to the same 6 × 4 Landsat cells as this nest. Keep the local
// geometry at full precision. Never bridge separate NHD features.
const cache=new Map()
export function banks(seed){
  if(!isWindow(seed))return []
  if(cache.has(seed))return cache.get(seed)
  const [x,y]=windowAnchor(seed),edges=[]
  for(const [[u,v],[i,j]] of channel){
    if(Math.min(u,i)>x+11+reach||Math.max(u,i)<x-1-reach||
       Math.min(v,j)>y+5+reach||Math.max(v,j)<y-3-reach)continue
    const ax=(u-x)*40+1150,ay=(v-y)*40+1200,dx=(i-u)*40,dy=(j-v)*40
    if(dx||dy)edges.push({ax,ay,dx,dy,d2:dx*dx+dy*dy})
  }
  cache.set(seed,edges)
  return edges
}

export function breeze(x,y,seed){
  if(!isWindow(seed)||x<1110||x>1590||y<1080||y>1400)return false
  for(const b of banks(seed)){
    const X=x-b.ax,Y=y-b.ay
    const f=Math.min(1,Math.max(0,(X*b.dx+Y*b.dy)/b.d2))
    if((X-b.dx*f)**2+(Y-b.dy*f)**2<radius*radius)return true
  }
  return false
}

// Some summer pixels survived the water mask even though at least one
// stylized walk cuts the coarse mapped centerline. Keep the saved locale
// and flag the mismatch. Do not assert a real crossing at this scale.
export function intersectsRiver(seed,path){
  return banks(seed).some(b=>path.slice(1).some((q,i)=>{
    const p=path[i],dx=q.x-p.x,dy=q.y-p.y
    const d=dx*b.dy-dy*b.dx
    if(!d)return false
    const u=((b.ax-p.x)*b.dy-(b.ay-p.y)*b.dx)/d
    const v=((b.ax-p.x)*dy-(b.ay-p.y)*dx)/d
    return u>=0&&u<=1&&v>=0&&v<=1
  }))
}
