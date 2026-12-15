import {drawYard} from './yard.js'
export function board({place:p,s}){
  const img=document.createElement('canvas')
  img.width=3200;img.height=2200
  const b=img.getContext('2d')
  const sea=b.createLinearGradient(0,300,1300,2100)
  sea.addColorStop(0,'#143d50');sea.addColorStop(1,'#297d80')
  b.fillStyle=sea;b.fillRect(0,0,3200,2200)
  const edge=new Path2D()
  for(const q of p.shore)edge.lineTo(q.x,q.y)
  edge.closePath()
  b.lineJoin='round'
  for(const [w,hue] of [[340,'#8ce6cf17'],[182,'#8ce6cf23'],[79,'#8ce6cf33'],[20,'#e0fce94a']]){
    b.lineWidth=w;b.strokeStyle=hue;b.stroke(edge)
  }
  b.save();b.clip(edge)
  drawYard(b,s)
  b.fillStyle='#29321b48';b.fillRect(0,0,3200,2200)
  b.strokeStyle='#69cbd36b';b.lineWidth=260;b.stroke(edge)
  b.lineWidth=48;b.strokeStyle='#e3bc7e97';b.stroke(edge)
  b.strokeStyle='#fcf7d5';b.lineWidth=9;b.stroke(edge)
  b.restore()
  return img
}
