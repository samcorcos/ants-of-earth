import {habitatCycle as cycle,hasHabitat as valid} from './ecology.js'
import {drawSunrise} from './mechanics/sunrise.view.js'
import {vent as bank} from './litter.js'
import {drawLitter} from './mechanics/litter.view.js'
import {drawWatch} from './mechanics/mesquite.view.js'
import {drawKitchen} from './mechanics/kitchen.view.js'
import {drawRose} from './mechanics/rose.view.js'
import {drawTide,drawRiver} from './locality.js'

// Called over terrain and food, before ants and labels.
export function drawHabitat(ctx,s,screen,zoom){
  if(!s.ecology||!valid(s.habitat))return
  const e=s.ecology,t=e.age%cycle
  ctx.save()
  const origin=screen({x:0,y:0})
  ctx.translate(origin.x,origin.y)
  ctx.scale(zoom,zoom)
  if(s.mesquite)drawWatch(ctx,s)
  const oval=(x,y,rx,ry,color,angle=0)=>{
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,angle,0,2*Math.PI)
    ctx.fillStyle=color
    ctx.fill()
  }
  const line=(x,y,u,v,width,color)=>{
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(u,v)
    ctx.lineWidth=width
    ctx.strokeStyle=color
    ctx.stroke()
  }
  if(s.habitat==='garden'){
    drawRose(ctx,s)
    if(e.phase==='Rain')for(let i=0;i<460;i++){
      const x=(i*431+3200-s.time*50%3200)%3200,y=(i*137+s.time*320)%2200
      line(x,y,x-4,y+21,1.5,'#cff6ff55')
    }
  }
  if(s.habitat==='house'){
    ctx.fillStyle=e.phase==='Breakfast'?'#ffd26966':'#dce0e536'
    ctx.fillRect(1210,1000,220,280)
    for(let i=0;i<=4;i++)line(1210+55*i,1000,1210+55*i,1280,2,'#43271355')
    for(let i=0;i<=5;i++)line(1210,1000+i*56,1430,1000+i*56,2,'#43271355')
    const f=s.foods[0]
    if(f.amount){
      oval(f.x,f.y,50,39,'#522519')
      oval(f.x,f.y,48,36,'#9f1f34')
      for(let i=0;i<15;i++)oval(f.x+Math.cos(i*2)*32,f.y+Math.sin(i*3)*22,4,2,'#ee8967',i)
    }
    drawKitchen(ctx,s,zoom)
  }
  if(s.habitat==='desert'){
    const sand=ctx.createLinearGradient(1230,0,1370,0)
    sand.addColorStop(0,'#ffcd7a00')
    sand.addColorStop(1,e.phase==='Noon'?'#ffcd7a69':'#ffcd7a29')
    ctx.fillStyle=sand
    ctx.fillRect(1230,0,1970,2200)
    for(let i=0;i<100;i++){
      const x=1270+i*373%1880,y=i*183%2200
      line(x,y,x+29,y+6,2,'#ffecb488')
    }
  }
  if(s.habitat==='creek'||s.habitat==='forest'){
    oval(bank.x,bank.y,72,49,'#301d13a3')
    oval(bank.x,bank.y-8,70,47,e.secured?'#819355':'#93663e')
    for(let i=0;i<14;i++){
      const x=bank.x+Math.cos(i*2)*53,y=bank.y+Math.sin(i*2)*35-10
      oval(x,y,15,8,i%2?'#cfa865':'#594021',i*.8)
    }
    if(s.habitat==='forest'){
      for(let i=0;i<4;i++){
        const x=bank.x+Math.sin(i*4)*26,y=bank.y+i*6-24
        line(x,y,x-3,y+16,5,'#e2c7a1')
        oval(x,y,12,7,'#ad5b42',.3)
        oval(x-3,y-2,6,2,'#f2b899',.3)
      }
      drawLitter(ctx,s)
      if(e.phase==='Spore bloom')for(let i=0;i<36;i++){
        oval(bank.x+Math.sin(i)*110,bank.y-((i*49+s.time*18)%150),1.7,1.7,'#fffac988')
      }
    }
  }
  if(s.habitat==='coast')drawTide(ctx,s,Math.min(1,Math.max(0,(t-60)/30)))
  if(s.habitat==='creek')drawRiver(ctx,s,Math.min(1,Math.max(0,(t-65)/35)))
  if(s.sunrise)drawSunrise(ctx)
  ctx.restore()
}
