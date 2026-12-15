import {dist} from './terrain.js'

export const shaftCost=6

// The east shaft takes longer to climb. Avoid swapping gates for tiny
// straight-line savings, and never redirect a rival worker into our nest.
export function gate(s,a,p=a) {
  if(a.rival)return s.rival
  if(s.shaft && dist(p,s.shaft)+135<dist(p,s.home))return s.shaft
  return s.home
}

export function startShaft(s) {
  if(s.searchNest)return 'Finish the nest search first'
  if(s.shaft)return 'The east entrance is already open'
  if(!s.rooms)return 'Excavate one chamber before opening an east entrance'
  if(s.sugar<shaftCost)return 'The east shaft needs six sugar'
  if(s.ants.some(a=>!a.rival&&(a.task==='shaft'||(['home','tunnel'].includes(a.task)&&a.job==='shaft'))))
    return 'One worker is already opening the east shaft'
  return ''
}

export function finishShaft(s) {
  if(s.shaft||s.sugar<shaftCost||!s.rooms)return false
  s.sugar-=shaftCost
  s.shaft={x:s.home.x+360,y:s.home.y+40}
  return true
}

// A shallow collar of spoil around the second entrance. The surface badge
// and hit testing use the same world point as worker navigation.
export function drawShaft(ctx,s,zoom=1) {
  if(!s.shaft)return
  ctx.save()
  ctx.translate(s.shaft.x,s.shaft.y)
  ctx.scale(1,.82)
  const soil=ctx.createRadialGradient(0,0,12,0,0,48)
  soil.addColorStop(0,'#180f08')
  soil.addColorStop(.37,'#985430')
  soil.addColorStop(.56,'#db9a56')
  soil.addColorStop(1,'#74391a00')
  ctx.fillStyle=soil
  ctx.fillRect(-48,-48,96,96)
  for(let i=0;i<76;i++){
    const angle=i*2.39996,r=28+6*Math.cos(i*7)+4*Math.sin(i*.32)
    ctx.fillStyle=['#c58751','#9b582e','#ffcb81','#713517'][i%4]
    ctx.beginPath()
    ctx.ellipse(r*Math.cos(angle),r*Math.sin(angle),3+i%2,1.3+i%3,angle,0,Math.PI*2)
    ctx.fill()
  }
  ctx.fillStyle='#221407'
  ctx.beginPath()
  ctx.arc(0,0,16,0,Math.PI*2)
  ctx.fill()
  ctx.strokeStyle='#ffd390ab'
  ctx.lineWidth=1.2/zoom
  ctx.stroke()
  ctx.restore()
}
