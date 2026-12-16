import {drawLocalWatch} from './red-watch.js'
import {learnedWalk} from './trail-origin.js'
import {drawShelter} from './resettle.js'
import { drawYard, whenDetailed } from './yard.js'

const ink='#132119', cream='#fff6d9'
const tau=2*Math.PI
const active=f=>f.seen&&f.amount>0
const color=f=>f.kind==='sugar'?'#ffda7c':'#ff9984'

// Map inputs are always world coordinates. Include about 5 px of tolerance
// around each pin for touch and choose the closest in a crowded area.
export function atlasHit(s,x,y){
  let best=122, id=null
  for(const f of s.foods){
    if(!active(f))continue
    const d=Math.hypot(f.x-x,f.y-y)
    if(d<best){best=d;id=f.id}
  }
  return id
}

const cache=new WeakMap()
function background(canvas,s){
  const prev=cache.get(canvas)
  const key=[s.seed,s.time,s.rival.seen,s.rooms,s.heat].join('/')
  if(prev?.key===key)return prev.layer
  const layer=document.createElement('canvas')
  layer.width=canvas.width
  layer.height=canvas.height
  const c=layer.getContext('2d')
  c.imageSmoothingQuality='high'
  c.scale(canvas.width/3200,canvas.height/2200)
  drawYard(c,s,true,true)
  const vignette=c.createRadialGradient(1600,1100,300,1600,1100,1950)
  vignette.addColorStop(0,'#16271948')
  vignette.addColorStop(1,'#101b13a8')
  c.fillStyle=vignette
  c.fillRect(0,0,3200,2200)
  c.strokeStyle='#fff3a515'
  c.lineWidth=4
  c.beginPath()
  for(let x=400;x<3200;x+=400){c.moveTo(x,0);c.lineTo(x,2200)}
  for(let y=300;y<2200;y+=400){c.moveTo(0,y);c.lineTo(3200,y)}
  c.stroke()
  cache.set(canvas,{key,layer})
  whenDetailed(s,layer,()=>{
    const prev=cache.get(canvas)
    if(!canvas.isConnected||prev?.layer!==layer)return
    cache.delete(canvas)
    drawAtlas(canvas,s,prev.highlightId)
  })
  return layer
}

export function drawAtlas(canvas,s,highlightId){
  const c=canvas.getContext('2d')
  c.save()
  c.resetTransform()
  c.drawImage(background(canvas,s),0,0)
  cache.get(canvas).highlightId=highlightId
  c.scale(canvas.width/3200,canvas.height/2200)
  c.lineCap='round'
  c.lineJoin='round'
  function disc(p,r,fill,border=ink,width=13){
    c.beginPath()
    c.arc(p.x,p.y,r,0,tau)
    if(fill){c.fillStyle=fill;c.fill()}
    c.strokeStyle=border
    c.lineWidth=width
    c.stroke()
  }
  const sites=s.foods.filter(active)
  const priority=f=>f.id===highlightId?2:f.id===s.focus?1:0
  sites.sort((a,b)=>priority(a)-priority(b))
  for(const f of sites){
    const planned=f.planned&&f.planned.placed>=(f.fell||0)
    const path=planned?f.planned.path:learnedWalk(s,f)
    if(!path?.length)continue
    c.beginPath()
    const origin=planned?s.home:path[0]
    c.moveTo(origin.x,origin.y)
    for(const p of path)c.lineTo(p.x,p.y)
    c.lineTo(f.x,f.y)
    c.strokeStyle=ink+'bb'
    c.lineWidth=26
    c.stroke()
    c.strokeStyle=color(f)
    c.lineWidth=priority(f)?17:11
    if(!planned)c.setLineDash([21,30])
    c.stroke()
    c.setLineDash([])
  }
  // The map is painted at twice its displayed width.
  drawLocalWatch(c,s,canvas.width/3200/2)
  for(const a of s.ants){
    if(a.inside||(a.rival&&!a.visible))continue
    if(a.rival){
      // A diamond for rivals remains distinct from protein sites.
      c.save()
      c.translate(a.x,a.y)
      c.rotate(Math.PI/4)
      c.fillStyle='#ff6744'
      c.strokeStyle=ink
      c.lineWidth=9
      c.fillRect(-24,-24,48,48)
      c.strokeRect(-24,-24,48,48)
      c.restore()
    }else{
      if(a.id===s.player)disc(a,48,null,cream,8)
      disc(a,23,cream,ink,9)
    }
  }
  if(s.searchNest)drawShelter(c,s,.2)
  for(const p of s.rival.seen?[s.home,s.rival]:[s.home]){
    const tint=p===s.home?cream:'#ff8368'
    disc(p,77,ink,tint,10)
    c.beginPath()
    c.moveTo(p.x-46,p.y+22)
    c.bezierCurveTo(p.x-23,p.y+22,p.x-33,p.y-32,p.x,p.y-32)
    c.bezierCurveTo(p.x+33,p.y-32,p.x+23,p.y+22,p.x+46,p.y+22)
    c.strokeStyle=tint
    c.lineWidth=15
    c.stroke()
    disc({x:p.x,y:p.y+12},7,tint,tint,3)
  }
  c.textAlign='center'
  c.textBaseline='middle'
  for(const f of sites){
    const hover=f.id===highlightId
    const r=hover?92:75
    if(hover||f.id===s.focus)disc(f,r+20,null,cream,12)
    disc(f,r,color(f))
    c.fillStyle=ink
    c.font='bold '+(hover?99:88)+'px Arial, sans-serif'
    c.fillText(String(f.id+1),f.x,f.y+6)
  }
  c.restore()
}
