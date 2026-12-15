import {drawRose} from './rose.view.js'

export function drawWatch(c,s){
  const m=s.mesquite
  if(!m?.report||m.report.at!==m.age)return
  drawRose(c,{time:s.time,ecology:m,foods:{3:s.foods[m.id]}})
}

export function drawWash(ctx,s,line){
  if(s.mesquite)drawWatch(ctx,s)
  const sand=ctx.createLinearGradient(1230,0,1370,0)
  sand.addColorStop(0,'#ffcd7a00')
  sand.addColorStop(1,s.ecology.phase==='Noon'?'#ffcd7a69':'#ffcd7a29')
  ctx.fillStyle=sand
  ctx.fillRect(1230,0,1970,2200)
  for(let i=0;i<100;i++){
    const x=1270+i*373%1880,y=i*183%2200
    line(x,y,x+29,y+6,2,'#ffecb488')
  }
}
