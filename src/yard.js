import {recentGround,watchGround,refreshViews} from './yard-cache.js'
import {advance,noiseRows,soilPixels} from './soil.js'
import {groundPark,parkSky} from './mechanics/park.view.js'
import {drawSilt} from './mechanics/natoma.view.js'
import { coolY, slabLeft } from './terrain.js'
// A provisional patch of oak litter. Coordinates and geometry come from the sim.
// All detail is baked once in world space so camera motion never resamples a seed.
const W = 3200, H = 2200, TAU = Math.PI * 2
const terrain=recentGround(()=>({}),entry=>{
  entry.worker?.terminate()
  entry.worker=null
  if(entry.image?.close)entry.image.close()
  else if(entry.image)entry.image.width=0
})

export function whenDetailed(s,layer,render){
  watchGround(terrain(s),s,layer,render)
}

function canvas(w,h){
  if(typeof document==='undefined')return new OffscreenCanvas(w,h)
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c
}

// The only state leaving the main thread is the static ground geometry.
// An old or evicted job must never replace a different colony's bitmap.
function start(entry,s){
  if(typeof __YARD_WORKER__==='undefined'||typeof Worker==='undefined'||
    typeof WeakRef==='undefined'||!globalThis.OffscreenCanvas?.prototype.transferToImageBitmap)return false
  let url
  try{
    url=URL.createObjectURL(new Blob([__YARD_WORKER__],{type:'text/javascript'}))
    const worker=entry.worker=new Worker(url)
    worker.onmessage=({data})=>{
      if(entry.worker!==worker){data.close();return}
      worker.terminate()
      entry.worker=null
      entry.image=data
      refreshViews(entry)
    }
    worker.onerror=worker.onmessageerror=e=>{
      e.preventDefault()
      worker.terminate()
      if(entry.worker===worker){entry.image=null;entry.worker=null;entry.failed=true;refreshViews(entry)}
    }
    const {seed,groundSeed,mode,home:{x,y},relocated,obstacles}=s
    worker.postMessage({seed,groundSeed,mode,home:{x,y},relocated:!!relocated,
      obstacles:obstacles.map(({x,y,r})=>({x,y,r}))})
    return true
  }catch{
    entry.worker?.terminate()
    entry.worker=null
    return false
  }finally{
    if(url)URL.revokeObjectURL(url)
  }
}

// Only continually repainted views may use a sketch. A one-shot texture
// (e.g. for a 3D walk) must always get a complete image on its first call.
export function yardGround(s,live=false){
  const entry=terrain(s)
  if(entry.worker&&!live){
    entry.worker.terminate()
    entry.worker=null
    entry.image=null
  }
  if(!entry.image){
    const sketch=live&&!entry.failed&&start(entry,s)
    const image=canvas(sketch?W/4:W,sketch?H/4:H)
    paint(image.getContext('2d',{alpha:false}),s,sketch)
    entry.image=image
    if(!sketch)refreshViews(entry)
  }
  return entry.image
}

export function drawYard(ctx, s, clouds=true, live=ctx.canvas.id==='game') {
  ctx.drawImage(yardGround(s,live),0,0,W,H)
  if (s.rival) {
    drawHeat(ctx,s)
    if(clouds&&s.mode==='park')parkSky(ctx,s)
    drawExcavation(ctx,s)
  }
  if (s.rival?.seen) {
    ctx.save()
    ctx.translate(s.rival.x, s.rival.y)
    entrance(ctx, true)
    ctx.restore()
  }
}

// A paused map keeps one composited layer. Keep the exact same canvas
// when replacing a draft, so transitions can continue using it.
export function yardLayer(s,overlay,changed){
  const layer=canvas(W,H)
  const c=layer.getContext('2d')
  function compose(){
    c.save()
    drawYard(c,s,true,!!changed)
    overlay(c)
    c.restore()
  }
  compose()
  if(changed)whenDetailed(s,layer,()=>{compose();changed(layer)})
  return layer
}

function entrance(c, rival) {
  const gradient = c.createRadialGradient(-7,-11,0,0,0,54)
  const ramp = ['#130d0c','#100c08','#331e13',rival?'#994524':'#956037','#e1a364','#975832','#553a2144','#32211000']
  ramp.forEach((v,i)=>gradient.addColorStop(i/(ramp.length-1),v))
  c.scale(1,.82)
  c.fillStyle = gradient
  c.fillRect(-55,-55,110,110)
  for(let i=0;i<115;i++){
    const angle = 2.4*i, r = 24 + 19*(Math.sin(i*64)*.5+.5)
    const x = Math.cos(angle)*r, y = Math.sin(angle)*r
    const size = 1.3 + 1.2 * Math.sin(i*.4)
    c.fillStyle = '#361c0eb0'
    c.beginPath()
    c.arc(x+1,y+1,size+.6,0,TAU)
    c.fill()
    c.fillStyle = i%4?'#c48751':'#f4ce81'
    c.beginPath()
    c.arc(x,y,size,0,TAU)
    c.fill()
  }
}

export function paint(c, s, sketch=false) {
  const oak=s.relocated?{x:1150,y:1200}:s.home
  let seed = ((s.groundSeed??s.seed) | 0) ^ 0x43c20827
  const rand = () => ((seed = (Math.imul(1664525,seed) + 1013904223) | 0) >>> 0)/4294967296
  // Jump over omitted texture strokes without moving any scenery.
  function skip(n){seed=advance(seed,n)}
  const span = n => (rand()-.5)*2*n
  const pick = list => list[Math.floor(rand()*list.length)]
  const colors = (g,stops) => {
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color))
    return g
  }
  function dot(x,y,a,b,color,angle=0){
    c.beginPath()
    c.ellipse(x,y,a,b,angle,0,TAU)
    c.fillStyle=color
    c.fill()
  }
  function shade(x,y,r,ink) {
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,ink)
    g.addColorStop(1,ink.slice(0,7)+'00')
    c.fillStyle=g
    c.fillRect(x-r,y-r,r*2,r*2)
  }
  function stroke(color,width,path) {
    c.strokeStyle=color
    c.lineWidth=width
    if(path) c.stroke(path)
    else c.stroke()
  }
  function line(x,y,u,v,color,width) {
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(u,v)
    stroke(color,width)
  }
  const base=c.createImageData(c.canvas.width,c.canvas.height)
  const fine=soilPixels(base.data,W,H,rand,sketch?skip:null)
  c.putImageData(base,0,0)
  if(sketch)c.scale(.25,.25)
  c.lineCap=c.lineJoin='round'

  // Raised edge, expansion joints and fractures in the garden path.
  const edge=slabLeft
  c.save()
  c.transform(1,0,.054,1,edge(0),0)
  c.fillStyle='#47312177'
  c.fillRect(-7,0,375,H)
  c.fillStyle=colors(c.createLinearGradient(0,0,350,0),['#d6c5a4','#c6b59b','#c3b8a3','#b7ae99'])
  c.fillRect(0,0,350,H)
  line(1,0,1,H,'#f7dfbc',3)
  line(349,0,349,H,'#887965',5)
  function crack(x,y,u,v,depth) {
    const path = new Path2D()
    path.moveTo(x,y)
    for(let i=1;i<=24;i++){
      const t=i/24
      const a=x+(u-x)*t+span(depth*3), b=y+(v-y)*t+span(depth*3)
      path.lineTo(a,b)
      if(depth>1&&rand()<.09)crack(a,b,a+span(57),b+span(150),1)
    }
    stroke('#fff5db88',depth+4,path)
    stroke('#645448',depth+2,path)
    stroke('#3d3229',depth,path)
  }
  for(let y=200;y<H;y+=610) {
    line(0,y,350,y,'#ede7d2',10)
    line(0,y-2,350,y-2,'#544837',6)
    crack(0,y+110,350,y+395,3)
  }
  c.restore()
  if(sketch)skip(55000*5)
  else for(let i=0;i<55000;i++){
    const x=rand()*W, y=rand()*H
    const r=.3+rand()**5*3
    const ink=pick(['#40251344','#5c37153a','#ffe8b332','#fad58755','#471a0a2a'])
    dot(x,y,r*1.45,r,ink,rand()*TAU)
  }

  // Sheltered passage across the otherwise exposed footpath.
  const {safe,fissure} = shadeCorridor()
  c.fillStyle='#1a433571'
  c.fill(safe)
  stroke('#48675770',11,safe)
  stroke('#f3dfabab',12,fissure)
  stroke('#3b2a19',10,fissure)
  stroke('#171e1b',4,fissure)
  for(let x=1890;x<2220;x+=9){
    const y=coolY(x)
    const v=Math.sin(x*.25)
    dot(x,y+7*v,7,4,'#4d6829',v)
    dot(x-1,y+6*v,5,3,'#88a038',v)
    dot(x+2,y+8*v,2,1,'#b6c853',v)
  }
  if(s.mode==='natoma')drawSilt(c)
  if(s.mode==='park')groundPark(c,s.seed)
  // Dusty river stones. Only large stones in the obstacle list block traversal.
  function stone(x,y,r,boulder=false) {
    if(sketch&&!boulder){skip(9);return}
    c.save()
    c.translate(x,y)
    c.scale(r,r)
    const body = new Path2D()
    const n=boulder?17:8
    for(let i=0;i<n;i++){
      const a=TAU*i/n, scale=.96+span(.09)
      body.lineTo(Math.cos(a)*scale, Math.sin(a)*scale*.9)
    }
    body.closePath()
    c.translate(.13,.24)
    c.fillStyle='#1c100d75'
    c.fill(body)
    c.translate(-.13,-.24)
    const palette=pick([
      ['#e7c59e','#be9473','#7c5941','#41291f'],
      ['#ece2c4','#bbb3a4','#82776b','#4c3e33'],
      ['#e1d1b8','#b7a896','#7c7366','#383231'],
      ['#deb486','#c68059','#823d2a','#4f2b1b']
    ])
    c.fillStyle=colors(c.createRadialGradient(-.5,-.54,.08,-.31,-.48,1.45),palette)
    c.fill(body)
    if(boulder){
      c.clip(body)
      for(let i=0;i<17;i++){
        const a=(i+.5)*TAU/n
        c.beginPath()
        c.moveTo(span(.24),span(.31))
        c.lineTo(Math.cos(a)*1.3,Math.sin(a)*1.3)
        c.lineTo(Math.cos(a+.6)*1.4,Math.sin(a+.6)*1.4)
        c.fillStyle=pick(['#fff8da0d','#34281e12','#f7ead618'])
        c.fill()
      }
      if(sketch)skip(3*Math.ceil(r*5))
      else for(let i=0;i<r*5;i++)dot(span(1),span(1),.01+rand()*.04,.02,i%2?'#ffeed329':'#40312827')
      stroke('#372a2144',.07,body)
    }
    c.restore()
  }
  for(let i=0;i<3400;i++){
    const x=rand()*W,y=rand()*H
    if(x<edge(y)||x>edge(y)+350)stone(x,y,1.7+rand()**3*8)
  }

  // Lobed oak leaves with a translucent central rib and paired branching veins.
  function litter(x,y,len) {
    c.save()
    c.translate(x,y)
    c.rotate(rand()*TAU)
    c.scale(len/100,len/100)
    const oak=new Path2D('M -38 0 Q-43 -14 -29 -10 Q-44 -25 -16 -15 Q-23 -34 -8 -26 Q5 -10 2 -22 Q1 -35 19 -19 Q26 -14 26 -20 Q36 -21 35 -11 Q56 -12 57 0 Q51 10 31 9 Q42 22 18 16 Q15 36 0 24 Q-5 13 -9 24 Q-24 34 -19 14 Q-37 24 -29 9 Q-44 14 -38 0')
    c.fillStyle=pick(['#b86525','#a94f1b','#c4792f','#b08b3e','#775022'])
    c.fill(oak)
    c.fillStyle=colors(c.createLinearGradient(0,-24,0,24),['#fff4876e','#f8c55144','#350f034d','#1e0d0022'])
    c.fill(oak)
    stroke('#542b1180',1,oak)
    line(-62,1,50,0,'#502f1555',2.8)
    line(-62,0,49,-1,'#f7cf78ab',1.6)
    if(sketch){skip(60*4);c.restore();return}
    c.clip(oak)
    for(let i=-32;i<30;i+=10){
      for(const sign of [-1,1]){
        line(i,0,i+18,20*sign,'#ffec977a',.9)
        line(i+6,7*sign,i+8,24*sign,'#4118043a',.9)
      }
    }
    for(let j=0;j<60;j++)dot(span(52),span(24),rand()*2,rand()*2,'#3a1a0a32')
    c.restore()
  }
  for(let i=0;i<108;i++){
    const x=rand()*W,y=rand()*H,len=54+rand()*110
    if(Math.hypot(x-oak.x,y-oak.y)<155)continue
    shade(x+6,y+10,len*.63,'#331807aa')
    litter(x,y,len)
  }

  // Tufts of grass, wood sorrel, dew drops.
  const tufts = []
  function tuft(x,y,size) {
    const idx=seed & (sketch?1:31)
    if(!tufts[idx]){
      const sprite=canvas(244,244)
      const main=c
      c=sprite.getContext('2d')
      grass(122,122,1.18)
      c=main
      tufts[idx]=sprite
    } else {
      // Keep the seed stream aligned with painting a new 20-blade tuft.
      for(let i=0;i<100;i++)rand()
    }
    const d=122*size/1.18
    c.drawImage(tufts[idx],x-d,y-d,d*2,d*2)
  }
  function grass(x,y,size) {
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    shade(0,0,55,'#0e210de0')
    for(let i=0;i<20;i++){
      const a=rand()*TAU, l=30+rand()*52, b=span(30)
      const blade=new Path2D()
      blade.moveTo(-4,0)
      blade.quadraticCurveTo(b-4,-l*.75,0,-l)
      blade.quadraticCurveTo(b+4,-l*.58,5,0)
      c.save()
      c.translate(13,19)
      c.rotate(a)
      c.fillStyle='#20160238'
      c.fill(blade)
      c.restore()
      c.save()
      c.rotate(a)
      c.fillStyle=colors(c.createLinearGradient(0,0,0,-l),
        ['#293b19',pick(['#668b2a','#879434','#578233','#477531']),pick(['#ccd951','#bacc63','#89ac44'])])
      c.fill(blade)
      c.beginPath()
      c.moveTo(0,0)
      c.quadraticCurveTo(b,-l*.66,0,-l)
      stroke('#f4ff954d',.9)
      c.restore()
    }
    c.restore()
  }
  function clover(x,y,r){
    c.save()
    c.translate(x,y)
    c.rotate(rand()*TAU)
    c.scale(r/40,r/40)
    if(sketch){
      for(let i=0;i<3;i++)dot(0,0,10,36,'#8aa53b',i*TAU/3)
      c.restore()
      return
    }
    const petal=new Path2D('M0 0 Q-31 -23 -19 -36 Q-10 -45 0 -36 Q10 -45 19 -36 Q31 -23 0 0')
    for(let i=0;i<3;i++){
      c.rotate(TAU/3)
      c.fillStyle=colors(c.createLinearGradient(-17,0,17,0),['#779b30','#88af4b','#4e7d33','#37642b'])
      c.fill(petal)
      stroke('#b5c56690',1,petal)
      line(0,-1,0,-36,'#ddec9090',1)
      for(let j=10;j<=30;j+=4){
        line(0,-j,12,-j-4,'#e4f18855',.6)
        line(0,-j,-12,-j-4,'#314a2588',.6)
      }
      c.beginPath()
      c.moveTo(-15,-25)
      c.lineTo(0,-19)
      c.lineTo(15,-25)
      stroke('#e2fdad40',4)
    }
    c.restore()
  }
  const thickets=[[810,945],[1460,1490],[1590,885],[749,1325],[1080,1610]]
  for(let i=0;i<115;i++){
    const x=rand()*W,y=rand()*H
    if(x>edge(y)-80&&x<edge(y)+460||Math.hypot(x-oak.x,y-oak.y)<420)continue
    thickets.push([x,y])
  }
  for(const [x,y] of thickets){
    shade(x,y,220,'#40541cdb')
    for(let j=0;j<10;j++){
      const a=x+span(94),b=y+span(85)
      if(Math.hypot(a-oak.x,b-oak.y)>185)tuft(a,b,.35+rand())
    }
    for(let j=0;j<6;j++){
      const a=x+span(92),b=y+span(86),r=12+rand()*26
      shade(a+5,b+13,r*1.4,'#141b0be0')
      clover(a,b,r)
      if(rand()<.5){
        dot(a+10,b+10,4,4,'#1d3415aa')
        dot(a+9,b+9,3,3,'#d9ffff88')
        dot(a+8,b+8,1.6,1.4,'#ffffff')
      }
    }
  }
  for(const {x,y,r} of s.obstacles) {
    shade(x+r*.22,y+r*.32,r*1.55,'#261e13ed')
    stone(x,y,r,true)
  }
  shade(s.home.x,s.home.y,100,'#cb9047bb')
  c.save()
  c.translate(s.home.x,s.home.y)
  entrance(c,false)
  c.restore()

  // Dappled light. The opening nest gets a reliable pool of sunlight.
  const sky=noiseRows(W/4,H/4,130/4,rand),twigs=noiseRows(W/4,H/4,31/4,rand)
  const stride=sketch?1:4
  const light=canvas(W/4,H/4)
  const l=light.getContext('2d'), image=l.createImageData(light.width, light.height)
  let k=0
  for(let y=0;y<H/4;y++){
    const canopy=sky(y),branches=twigs(y),grain=fine(y*stride)
    for(let x=0;x<W/4;x++){
      const dx=x*4-oak.x,dy=y*4-oak.y
      const opening=Math.abs(dx)>380||Math.abs(dy)>380?0:Math.max(0,1-Math.hypot(dx,dy)/380)
      const v=canopy[x]*.67+branches[x]*.3+grain[x*stride]*.1+opening*.6
      const shadow=Math.min(1,Math.max(0,2.25-3.4*v))
      image.data[k++]=255-shadow*123
      image.data[k++]=255-shadow*105
      image.data[k++]=246-shadow*72
      image.data[k++]=255
    }
  }
  l.putImageData(image,0,0)
  c.globalCompositeOperation='multiply'
  c.drawImage(light,0,0,W,H)
}

// Both the safe crossing and the heated strip use the simulation's geometry.
// Trace the right edge to within a pixel, then bake the outlines once.
let exposedSlab
function shadeCorridor() {
  const points = []
  for(let x=1880;x<=2240;x++){
    const y=coolY(x)
    if(x>slabLeft(y)+350)break
    points.push([x,y])
  }
  const region = new Path2D()
  region.moveTo(slabLeft(0),0)
  region.lineTo(slabLeft(0)+350,0)
  region.lineTo(slabLeft(H)+350,H)
  region.lineTo(slabLeft(H),H)
  region.closePath()
  const safe = new Path2D()
  const fissure = new Path2D()
  for(const [x,y] of points){
    safe.lineTo(x,y-36)
    fissure.lineTo(x,y+Math.sin(x*1.9)*2+Math.sin(x*.43)*3+Math.sin(x*.16)*4)
  }
  for(const [x,y] of points.reverse())safe.lineTo(x,y+36)
  safe.closePath()
  region.addPath(safe)
  exposedSlab = region
  return {safe,fissure}
}
function drawHeat(c,s) {
  if(!s.heat || !exposedSlab)return
  const {a,e}=c.getTransform()
  if(1820*a+e>c.canvas.width||2290*a+e<0)return
  c.save()
  c.clip(exposedSlab,'evenodd')
  c.globalAlpha=s.heat
  c.fillStyle='#ff85269c'
  c.fillRect(1820,0,470,H)
  c.strokeStyle='#fff4a3'
  c.lineCap='round'
  c.lineWidth=2
  for(let i=0;i<96;i++) {
    const phase = (i*.78+s.time*.29)%1
    const y = i*293%2270 - phase*70
    const x = slabLeft(y)+24+(i*59%302)
    c.globalAlpha=s.heat*.64*Math.sin(phase*Math.PI)
    c.beginPath()
    for(let j=0;j<3;j++){
      const offset = x+j*9
      const wave = 9*Math.sin(phase*Math.PI*4+i)
      c.moveTo(offset,y)
      c.bezierCurveTo(offset+wave,y-8,offset-wave,y-16,offset,y-24)
    }
    c.stroke()
  }
  c.restore()
}

// The minimap only needs the underlying terrain. Keep construction and airborne
// particles separate, so restoring a late save cannot bake them into the chart.
const mounds = []
function grain(ctx,x,y,size,tint){
  ctx.fillStyle='#321a0b99'
  ctx.beginPath()
  ctx.arc(x+size*.55,y+size*.7,size*1.14,0,TAU)
  ctx.fill()
  ctx.fillStyle=tint
  ctx.beginPath()
  ctx.arc(x,y,size,0,TAU)
  ctx.fill()
  ctx.fillStyle='#ffecad69'
  ctx.beginPath()
  ctx.arc(x-size*.35,y-size*.33,size*.48,0,TAU)
  ctx.fill()
}

function earthwork(level){
  if(mounds[level])return mounds[level]
  const sprite=document.createElement('canvas')
  sprite.width=sprite.height=208
  const c=sprite.getContext('2d')
  c.translate(104,104)
  const soil=c.createRadialGradient(0,0,30,0,0,52+level*9)
  soil.addColorStop(0,'#88481400')
  soil.addColorStop(.29,'#ac692bbe')
  soil.addColorStop(.54,'#774222dc')
  soil.addColorStop(1,'#44342100')
  c.fillStyle=soil
  c.fillRect(-104,-104,208,208)
  // Golden angle distributes the clods around the mouth. Noise shared
  // between successive builds preserves every previously deposited grain.
  const tints=['#98532a','#d99959','#bf793a','#b96428','#e4ac69']
  let seed=517
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  for(let layer=1;layer<=level;layer++){
    for(let i=0;i<220;i++){
      const angle=i*2.39996+layer
      const roughness=7*Math.cos(3*angle)+3*Math.sin(8*angle)
      const r=36+layer*9+roughness+(rand()-.5)*19
      if(r<34)continue
      grain(c,Math.cos(angle)*r,Math.sin(angle)*r,.48+rand()**2*2.8,tints[i%5])
    }
  }
  mounds[level]=sprite
  return sprite
}

function drawExcavation(ctx,s){
  const digging=s.ants?.some(a=>!a.rival&&a.task==='dig')
  if(!digging&&!s.rooms)return
  const active=digging||s.events?.some(e=>e.kind==='dig'&&s.time-e.time<20)
  ctx.save()
  ctx.translate(s.home.x,s.home.y)
  ctx.scale(1,.82)
  if(s.rooms)ctx.drawImage(earthwork(s.rooms),-104,-104)
  if(active){
    // A few pellets arc out together, then settle onto the advancing rim.
    const time=s.time*.67
    for(let i=0;i<13;i++){
      const age=(time%1)*2.2-i*.036
      if(age<0||age>=1)continue
      const angle=Math.floor(time)*2.4+Math.sin(i*9)*.49
      const r=18+age*(26+8*s.rooms+9*Math.cos(i))
      const x=Math.cos(angle)*r, ground=Math.sin(angle)*r
      const lift=age*(1-age)*87
      ctx.globalAlpha=.36
      ctx.fillStyle='#2a1e0e'
      ctx.beginPath()
      ctx.arc(x+lift*.32,ground+lift*.5,2,0,TAU)
      ctx.fill()
      ctx.globalAlpha=Math.min(1,age*8,(1-age)*6)
      grain(ctx,x,ground-lift,.8+i%4*.55,i%2?'#d3904d':'#f6cd89')
    }
  }
  ctx.restore()
}
