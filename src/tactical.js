import {learnedWalk} from './trail-origin.js'
import { coolY, dist, exposed, slabLeft } from './terrain.js'

const ink='#121b17', sage='#c0f7c3', red='#ff876e', gold='#ffda72'
const tau=Math.PI*2

// Survey is observational. Point at a worker to reveal her actual orders.
// Geometric ranges match the world-space encounter checks in sim.js.
export function drawTactics(ctx,s,time,hoverWorld,zoom){
  const cursor=hoverWorld??{x:-500,y:-500}
  const outside=s.ants.filter(a=>!a.inside&&(!a.rival||a.visible))
  const near=(p,r)=>dist(cursor,p)<r
  const worker=outside.filter(a=>near(a,Math.max(24,13/zoom)))
    .sort((a,b)=>dist(cursor,a)-dist(cursor,b))[0]
  const homes=[s.home]
  if(s.rival.seen)homes.push(s.rival)
  let tip
  ctx.save()
  ctx.lineJoin=ctx.lineCap='round'

  function trace(points,color,width,dash=[],speed=0){
    if(points.length<2)return
    ctx.beginPath()
    for(const p of points)ctx.lineTo(p.x,p.y)
    ctx.setLineDash([])
    ctx.lineWidth=(width+2)/zoom
    ctx.strokeStyle='#14201570'
    ctx.stroke()
    ctx.setLineDash(dash.map(v=>v/zoom))
    ctx.lineDashOffset=-time*speed/zoom
    ctx.lineWidth=width/zoom
    ctx.strokeStyle=color
    ctx.stroke()
    ctx.setLineDash([])
  }
  function range(p,r,color,solid=false){
    ctx.beginPath()
    ctx.arc(p.x,p.y,r,0,tau)
    ctx.fillStyle=color+(solid?'28':'0a')
    ctx.fill()
    ctx.setLineDash(solid?[]:[6/zoom,6/zoom])
    ctx.lineWidth=2.8/zoom
    ctx.strokeStyle='#1722124f'
    ctx.stroke()
    ctx.lineWidth=1.35/zoom
    ctx.strokeStyle=color+(solid?'ef':'bb')
    ctx.stroke()
    ctx.setLineDash([])
  }
  function bubble(x,y,text,color){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(1/zoom,1/zoom)
    ctx.font='bold 12px "Segoe UI", Arial, sans-serif'
    ctx.textBaseline='middle'
    ctx.textAlign='center'
    const width=ctx.measureText(text).width+20
    ctx.fillStyle=ink+'ed'
    ctx.beginPath()
    ctx.roundRect(-width/2,-11,width,22,7)
    ctx.fill()
    ctx.fillStyle=color
    ctx.fillText(text,0,0)
    ctx.restore()
  }

  // The only guaranteed shaded crossing. Hover elsewhere on concrete for
  // the current speed penalty without revealing any unseen food or rival.
  if(s.heat>.08){
    const crack=Array.from({length:36},(_,i)=>{
      const x=1880+i*10
      return {x,y:coolY(x)}
    })
    trace(crack,sage,1.9,[5,5])
    const {x,y}=cursor
    if(x>slabLeft(y)&&x<slabLeft(y)+350){
      tip=exposed(x,y)?['Sun · −'+Math.round(65*s.heat)+'% speed',gold]:['Shade · full speed',sage]
    }
  }
  for(const home of homes){
    const color=home===s.home?sage:red
    range(home,180,color)
    if(near(home,180))tip=[(home===s.home?'Nest':'Rivals')+' · +2 defense',color]
  }
  for(const f of s.foods){
    if(!f.seen)continue
    const focused=s.focus===f.id
    const alert=f.alarm>time
    const color=alert?red:focused?gold:sage
    const walk=learnedWalk(s,f)
    if(walk){
      ctx.globalAlpha=focused||near(f,48)?1:Math.min(.7,.22+(f.fades-time)/240)
      trace(walk,color,focused?2.4:1.6,[6,7],focused?17:0)
      ctx.globalAlpha=1
    }
    if(focused||alert)range(f,41,color)
    if(near(f,48)){
      if(alert)tip=['Ambush · '+Math.ceil(f.alarm-time)+'s of alarm',red]
      else if(focused)tip=['Priority harvest',gold]
      else if(f.taught)tip=['Learned route · '+Math.ceil(f.fades-time)+'s left',sage]
    }
  }
  for(const a of outside){
    if(a.rival&&a.cooldown<=time)range(a,45,red,true)
    if(!a.rival&&a.load){
      // A tiny pentagonal cargo tag stays visible when zoomed out.
      ctx.save()
      ctx.translate(a.x,a.y-24)
      ctx.scale(1/zoom,1/zoom)
      ctx.beginPath()
      ctx.moveTo(0,4)
      ctx.lineTo(-7,-2)
      ctx.lineTo(-7,-11)
      ctx.lineTo(7,-11)
      ctx.lineTo(7,-2)
      ctx.closePath()
      ctx.fillStyle=ink
      ctx.fill()
      ctx.fillStyle=a.load==='sugar'?gold:red
      ctx.beginPath()
      if(a.load==='sugar')ctx.arc(0,-5,3.6,0,tau)
      else ctx.rect(-3.5,-8.5,7,7)
      ctx.fill()
      ctx.restore()
    }
  }
  if(worker){
    if(worker.rival){
      tip=[worker.cooldown>time?'Rival · disengaging':'Rival · contact inside red circle',red]
    }else{
      if(worker.cooldown<=time)range(worker,110,sage)
      if(worker.auto&&worker.path?.length)trace([worker,...worker.path],sage,2,[3,6],20)
      const load=worker.load?' · '+worker.load:''
      tip=['Worker '+String(worker.number??worker.id + 1).padStart(2,'0')+' · '+worker.task+load,sage]
    }
  }
  if(tip)bubble(cursor.x,worker ? worker.y+28+15/zoom : cursor.y+28/zoom,...tip)
  ctx.restore()
}
