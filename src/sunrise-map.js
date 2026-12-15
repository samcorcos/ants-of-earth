import {river} from './locality.js'
import {bridgePoint,cover} from './sunrise-data.js'
import {deck} from './sunrise.js'
import {drawSunrise} from './mechanics/sunrise.view.js'
import {parkAnchor} from './park.js'
const span=90/.3048006096*.195
const [px,py]=parkAnchor()
export const park={x:(px-52)/.095,y:(py-114)/.095}
export const spanPoint={x:bridgePoint[0],y:1114}
let layer
export function landscape(){
  if(layer)return layer
  const tile=document.createElement('canvas')
  tile.width=80;tile.height=58
  const t=tile.getContext('2d')
  const palette=['#687870','#997c5f','#bb9669','#cea86e','#bfab74','#b5a569','#a29558','#9c9959','#858742','#7a8243','#687b44','#547444','#46613b','#335439','#295245','#1f4538']
  for(const [i,row] of cover.entries())for(let j=0;j<row.length;j++){
    t.fillStyle=palette[parseInt(row[j],16)]
    t.fillRect(j,i,1,1)
  }
  const [x,y]=bridgePoint
  const image=document.createElement('canvas')
  image.width=1600;image.height=1160
  const c=image.getContext('2d')
  c.imageSmoothingQuality='high'
  c.drawImage(tile,0,0,1600,1160)
  let seed=42
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  for(let n=0;n<58000;n++){
    const i=rand()*80,j=rand()*58
    const value=parseInt(cover[Math.floor(j)][Math.floor(i)],16)
    const r=rand()*5+.2
    c.beginPath();c.arc(20*i,20*j,r,0,Math.PI*2)
    c.fillStyle=value>8?'#193b315a':'#49361d2a';c.fill()
    c.beginPath();c.arc(20*i-r*.15,20*j-r*.25,r*.71,0,Math.PI*2)
    c.fillStyle=value>8?'#acc9666b':'#f6d78841';c.fill()
  }
  const left=x-40*span,top=y-45*span
  c.scale(20/span,20/span)
  c.translate(-left,-top)
  // Only the mapped river segment. The continuation of the field is schematic.
  c.lineCap=c.lineJoin='round'
  c.beginPath()
  for(const [a,b] of river)c.lineTo(a,b)
  for(const [w,color] of [[167,'#2c482c8e'],[93,'#466050'],[77,'#94ae98'],[63,'#327177'],[42,'#1e5363']]){
    c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  drawSunrise(c)
  layer={image,left,top,w:80*span,h:58*span}
  return layer
}
export function view(progress){
  const {image,left,top,w,h}=landscape()
  const k=.15+.09*progress
  const cx=park.x+(spanPoint.x-park.x)*progress
  const cy=park.y+(spanPoint.y-park.y)*progress
  const tx=325+127*progress-cx*k
  const ty=Math.max(460-(top+h)*k,Math.min(-top*k,189-cy*k))
  return {image,left:tx+left*k,top:ty+top*k,w:w*k,h:h*k,k,tx,ty,x:tx+cx*k,y:ty+cy*k,level:-3}
}
