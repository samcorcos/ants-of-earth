import {coast} from '../locality.js'

export const rim=[]
for(let i=1;i<coast.length;i++){
  const [x,y]=coast[i-1],[u,v]=coast[i]
  const n=Math.ceil(Math.hypot(u-x,v-y)/14)
  for(let j=0;j<n;j++)rim.push([x+(u-x)*j/n,y+(v-y)*j/n,Math.atan2(v-y,u-x)])
}
rim.push([...coast.at(-1),0])

export function drawSea(ctx,s,rise){
  ctx.save()
  const offset=210*(1-rise)
  const surf=()=>{
    ctx.beginPath()
    for(const [x,y] of coast)ctx.lineTo(x,y+offset)
  }
  surf()
  ctx.lineTo(3200,2200)
  ctx.lineTo(0,2200)
  ctx.closePath()
  ctx.fillStyle='#20667e88'
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.lineJoin='round'
  for(const [width,color] of [[128,'#41bcbb44'],[55,'#81e4d444'],[18,'#90ece84d']]){
    surf()
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke()
  }
  ctx.beginPath()
  for(let i=0;i<200;i++){
    const x=i*329%3200,y=1260+i*147%940
    ctx.moveTo(x,y)
    ctx.lineTo(x+19+10*Math.sin(s.time+i),y)
  }
  ctx.lineWidth=2
  ctx.strokeStyle='#c4eced77'
  ctx.stroke()
  ctx.restore()
  ctx.beginPath()
  for(const [x,y] of rim)ctx.lineTo(x,y+offset+4*Math.sin(.036*x+s.time*2))
  ctx.strokeStyle='#d4fff9aa'
  ctx.lineWidth=3
  ctx.stroke()
  ctx.restore()
}

export function drawTide(ctx,s,line,t){
  const rise=Math.min(1,Math.max(0,(t-60)/30))
  drawSea(ctx,s,rise)
  ctx.save()
  // The permanent wrack marks the high-water boundary even at low tide.
  if(s.ecology.secured){
    for(const [x,y,angle] of rim){
      ctx.beginPath()
      ctx.ellipse(x,y,10,7,angle,0,2*Math.PI)
      ctx.fillStyle='#695648'
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(x,y-2,8,5,angle,0,2*Math.PI)
      ctx.fillStyle='#ffdeac'
      ctx.fill()
    }
  }else{
    for(const [i,[x,y,angle]] of rim.entries()){
      ctx.beginPath()
      ctx.ellipse(x,y+3*Math.sin(i*21),8,2+i%3,angle+.3*Math.sin(i),0,2*Math.PI)
      ctx.fillStyle=i%3?'#595327af':'#7c5c30ae'
      ctx.fill()
    }
  }
  ctx.restore()
}
