import {breeze} from './breeze.js'
import {windowAnchor,windowGrid,isWindow} from './cover.js'
import {followRim} from './canopy.js'
export {southRim as parkWay} from './canopy.js'
// Fair Oaks Park. Landsat 8 surface reflectance, June 25 2021.
// The grid is NDVI times 100. Shade, heat and food are game assumptions.
// Source extraction and field projection in research/fair-oaks-park.md.
export const parkSeed=38661476
// Local linearization of the Landsat crop in California zone II feet,
// mapped to the same atlas frame as the NHD river. The raster is rotated.
export function parkAnchor(x=1150,y=1200,seed){
  if(isWindow(seed))return windowAnchor(seed,x,y)
  const i=(x-1150)/80,j=(y-1200)/80
  return [52+.095*.195*(12849.49148+95.67287*i+26.86878*j),114+.095*(1368-.195*(11228.53138+26.38419*i-93.83467*j))]
}
// The northeast pixel straddles the park edge. Omit it. At the cut,
// interpolate toward its southern neighbor only within retained cells.
export const grid=[
  [56,48,60,51,43,null],
  [67,31,20,29,47,68],
  [78,50,49,47,76,69],
  [78,79,76,78,79,54]
]
export function green(x,y,seed){
  const area=windowGrid(seed)||grid
  const i=(x-1150)/80,j=1+(y-1200)/80
  if(i<-.5||i>5.5||j<-.5||j>3.5)return null
  const u=Math.floor(i),v=Math.floor(j)
  const get=(a,b)=>area[Math.min(3,Math.max(0,b))][Math.min(5,Math.max(0,a))]??grid[1][5]
  const row=b=>(1-i+u)*get(u,b)+(i-u)*get(u+1,b)
  if(area===grid&&i>=4.5&&j<.5)return null
  return (1-j+v)*row(v)+(j-v)*row(v+1)
}
export function bare(x,y,seed){
  if(x<1110||x>1590||y<1080||y>1400)return false
  const cover=green(x,y,seed)
  return cover!==null&&cover<53
}
// Match the ten-unit segments used in the steady route comparison.
export function cooledPath(points,seed){
  return points.slice(1).some((q,i)=>{
    const p=points[i],steps=Math.ceil(Math.hypot(q.x-p.x,q.y-p.y)/10)
    for(let j=0;j<steps;j++){
      const t=(j+.5)/steps,x=p.x+(q.x-p.x)*t,y=p.y+(q.y-p.y)*t
      if(breeze(x,y,seed)&&bare(x,y,seed))return true
    }
    return false
  })
}
// A passing cloud is local to the park. The long pavement cycle stays
// unchanged. Full illumination lasts 28 seconds after the start.
export const parkLight=t=>Math.min(1,Math.max(0,(Math.abs(t%120-60)-20)/12))
export function parkPace(x,y,time,seed){
  return bare(x,y,seed)&&!breeze(x,y,seed)?1-.74*parkLight(time):1
}
export function preparePark(s){
  s.mode='park'
  s.obstacles=s.obstacles.filter(o=>o.x!==1250&&o.x!==1290)
  Object.assign(s.foods[0],{x:1550,y:1200,max:18,amount:18,seen:true})
}
export function parkWeather(time){
  const t=time%120
  const hot=t<35.2||t>=84.8
  const left=Math.ceil(t<35.2?35.2-t:t<84.8?84.8-t:155.2-t)
  return (hot?'Sun · clouds in ':'Cloud · sun in ')+left+'s'
}

export default {
  id:'park',mode:'park',prepare:preparePark,
  applies:s=>s.mode==='park',
  carrier:(s,a,f)=>followRim(s,a,f,parkLight(s.time)>.4),
  pace:(s,a)=>a.x<=1590?parkPace(a.x,a.y,s.time,s.seed):undefined
}
