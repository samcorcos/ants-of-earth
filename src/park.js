import {windowAnchor,windowGrid,isWindow} from './cover.js'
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
const grid=[
  [56,48,60,51,43,null],
  [67,31,20,29,47,68],
  [78,50,49,47,76,69],
  [78,79,76,78,79,54]
]
export const parkWay=[{x:1195,y:1355},{x:1480,y:1355}]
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
// A passing cloud is local to the park. The long pavement cycle stays
// unchanged. Full illumination lasts 28 seconds after the start.
export const parkLight=t=>Math.min(1,Math.max(0,(Math.abs(t%120-60)-20)/12))
export function parkPace(x,y,time,seed){
  return bare(x,y,seed)?1-.74*parkLight(time):1
}
export function preparePark(s){
  s.mode='park'
  s.obstacles=s.obstacles.filter(o=>o.x!==1250&&o.x!==1290)
  Object.assign(s.foods[0],{x:1550,y:1200,max:18,amount:18,seen:true})
}
export function parkMap(){
  let rects=''
  for(const [j,row] of grid.entries())for(const [i,n] of row.entries()){
    if(n===null)continue
    rects+='<rect x="'+i*80+'" y="'+j*80+'" width="81" height="81" fill="'+(n<53?'#d7aa67':n<65?'#779751':'#356745')+'"/>'
  }
  return '<svg viewBox="0 0 480 320" aria-label="Green southern rim below a dry center">'+rects+'<path d="M40 120l45 155h285l70 -155" stroke="#fff4b0" stroke-width="11" fill="none"/><path d="M40 120h400" stroke="#6b3118" stroke-width="11" stroke-dasharray="14 9"/><circle cx="40" cy="120" r="23" fill="#162f1b"/><circle cx="440" cy="120" r="23" fill="#c44423"/></svg>'
}
export function groundPark(c,seed){
  c.save()
  const img=document.createElement('canvas')
  img.width=154;img.height=114
  const layer=img.getContext('2d')
  for(let j=0;j<img.height;j++)for(let i=0;i<img.width;i++){
    const x=1042+i*4,y=1012+j*4
    const n=green(Math.max(1110,Math.min(1590,x)),Math.max(1080,Math.min(1400,y)),seed)
    const edge=Math.max(0,Math.min(1,Math.min(i,j,img.width-i,img.height-j)/17))
    if(n===null)continue
    layer.fillStyle=n<53?'#edb861':n<65?'#618244':'#184731'
    const gap=Math.max(0,Math.min(1,Math.max(1510-x,y-1160)/38))
    const fade=Math.min(1,Math.abs(n-53)/10)
    layer.globalAlpha=gap*edge*fade*(n<53 ? .31 : .64)
    layer.fillRect(i,j,1,1)
  }
  c.drawImage(img,1040,1010,616,456)
  let rng=3565
  const rand=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<3400;i++){
    const x=1040+rand()*616,y=1010+rand()*456
    const n=green(Math.min(1590,Math.max(1110,x)),Math.min(1400,Math.max(1080,y)),seed)
    if(Math.min(x-1040,1656-x,y-1010,1466-y)<rand()*79)continue
    if(n===null||n<53+rand()*6||Math.hypot(x-1150,y-1200)<55||Math.hypot(x-1550,y-1200)<45)continue
    const a=rand()*6.28,r=2+rand()**3*15
    c.beginPath();c.ellipse(x,y+2,r,r*.44,a,0,6.29)
    c.fillStyle='#0b140d5a';c.fill()
    c.beginPath();c.ellipse(x,y,r,r*.45,a,0,6.29)
    c.fillStyle=['#9fba53a5','#4e7826dd','#23421d9e','#718a36aa'][i%4]
    c.fill()
    c.strokeStyle='#c2ca6466';c.lineWidth=.75;c.stroke()
    if(r>7){
      c.beginPath()
      c.moveTo(x-Math.cos(a)*r,y-Math.sin(a)*r)
      c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
      c.strokeStyle='#b9be6f88';c.stroke()
    }
  }
  c.restore()
}

export function parkSky(c,s){
  const hot=parkLight(s.time)
  if(hot===1)return
  c.save()
  c.globalAlpha=.58*(1-hot)
  c.translate(1350,1210)
  c.scale(1,.7)
  const shade=c.createRadialGradient(0,0,80,0,0,520)
  shade.addColorStop(0,'#0b2737')
  shade.addColorStop(1,'#0b273700')
  c.fillStyle=shade
  c.fillRect(-520,-520,1040,1040)
  c.restore()
}
export function parkWeather(time){
  const t=time%120
  const hot=t<35.2||t>=84.8
  const left=Math.ceil(t<35.2?35.2-t:t<84.8?84.8-t:155.2-t)
  return (hot?'Sun · clouds in ':'Cloud · sun in ')+left+'s'
}
