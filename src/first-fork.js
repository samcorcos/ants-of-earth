// The fruit line is a real route. The coral arrow is just a compass
// bearing from the nest. Its length tells nothing about hidden food.
import {learnedWalk} from './trail-origin.js'
import {covered} from './clearance.js'
import {mealScent} from './meal-scent.js'

export function choice(s,a,scents,key){
  const both=key?.startsWith('teachTurn:')
  if(!both&&!key?.startsWith('mealScent:'))return
  if(mealScent.goal(s,a,scents,both)?.[2]!==key)return
  const food=s.foods[both?a.haul.source:s.firstTrip.source]
  const points=food.planned?.path||learnedWalk(s,food)
  if(!points?.length)return
  return {turn:key,stay:both?key.replace('teachTurn:','teachStay:'):null,points,name:food.name,food}
}

export function forkMenu(f,button){
  if(!f)return ''
  return '<div class="list"><b>Worker 01</b><div class="row">'+
    button(f.turn,f.stay?'Teach 02 and turn northwest':'Follow northwest','scent','primary')+
    (f.stay?button(f.stay,'Teach 02 and keep hauling','order'):'')+'</div></div>'
}

export function forkSpace(x,y,width,labels,worker,w,h,zoom){
  const rx=width/2+5
  if(x<rx+6||x>w-rx-6||y<102||y>h-48||covered(x,y,rx,20))return false
  if(Math.abs(x-worker.x)<rx+34*zoom&&Math.abs(y-worker.y)<19+34*zoom)return false
  return !labels.some(l=>Math.abs(x-l.x)<rx+l.width/2&&Math.abs(y-l.y)<36)
}

function ribbon(ctx,points,color,worker,zoom,fruit){
  const p=points[0]
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,ctx.canvas.width,ctx.canvas.height)
  ctx.moveTo(worker.x+36*zoom,worker.y)
  ctx.arc(worker.x,worker.y,36*zoom,0,Math.PI*2)
  ctx.clip('evenodd')
  if(fruit){
    ctx.beginPath()
    ctx.rect(0,0,ctx.canvas.width,ctx.canvas.height)
    ctx.moveTo(fruit.x+46*zoom,fruit.y)
    ctx.arc(fruit.x,fruit.y,46*zoom,0,Math.PI*2)
    ctx.clip('evenodd')
  }
  ctx.beginPath()
  ctx.moveTo(p.x,p.y)
  for(const q of points)ctx.lineTo(q.x,q.y)
  ctx.lineJoin='round'
  ctx.lineCap='round'
  ctx.lineWidth=5
  ctx.strokeStyle='#191c18ae'
  ctx.stroke()
  ctx.setLineDash([8,6])
  ctx.lineWidth=2.5
  ctx.strokeStyle=color
  ctx.stroke()
  ctx.restore()
}

// Follow the bearing while the camera moves. On a compact desktop
// the nest passes directly under the journal on the way to Peach.
// Try the clear ground below the journal, then the left edge above home.
export function turnPositions(x,y,base){
  const points=[base,base*.8,base*.58].map(d=>({x:x-d,y:y-d*.8}))
  points.push({x:x-135,y:y-51},{x:x-117,y:y-160})
  const edge=Math.max(83,x-144)
  points.push({x:edge,y:y-18},{x:edge,y:y-83},{x:edge,y:y-127})
  return points
}

export function drawFork(ctx,f,home,worker,labels,hover,screen,zoom,w,h){
  if(!f)return
  const {x,y}=screen(home)
  const a=screen(worker)
  if(x<45||x>w-45||y<163||y>h-48)return
  ctx.save()
  ctx.font='bold 13px Arial'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  function option(text,color,action,candidates){
    const width=ctx.measureText(text).width+22
    for(const p of candidates){
      if(!forkSpace(p.x,p.y,width,labels,a,w,h,zoom))continue
      const active=Math.abs(hover.x-p.x)<width/2&&Math.abs(hover.y-p.y)<16
      ctx.beginPath()
      ctx.roundRect(p.x-width/2,p.y-15,width,30,8)
      ctx.fillStyle=active?color:'#172219f7'
      ctx.fill()
      ctx.lineWidth=1.25
      ctx.strokeStyle=color
      ctx.stroke()
      ctx.fillStyle=active?'#152019':color
      ctx.fillText(text,p.x,p.y+.5)
      labels.push({...p,width,text,cmd:{action}})
      return p
    }
  }
  const coral='#ffab87',mint='#aeefc6'
  const base=Math.min(146,Math.max(85,120*zoom))
  if(f.stay){
    const route=f.points.map(screen)
    const mid=route[Math.floor(route.length/2)]
    const tip=option('02 · Teach '+f.name,mint,f.stay,[
      {x:x+base+12,y:y+23},{x:x+base+12,y:y+61},{x:mid.x,y:mid.y+76}])
    if(tip)ribbon(ctx,route,mint,a,zoom,screen(f.food))
  }
  const turn=option('01 · Seek protein',coral,f.turn,turnPositions(x,y,base))
  if(turn)ribbon(ctx,[{x:x-30*zoom,y:y-24*zoom},{x:turn.x+20,y:turn.y+17}],coral,a,zoom)
  ctx.restore()
}
