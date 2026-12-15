import {farSweet} from './border.js'
// World-space ambient motion. All time arguments are seconds; no simulation RNG.
const stamps = new Map()
function sprite(name) {
  if (stamps.has(name)) return stamps.get(name)
  const canvas = document.createElement('canvas')
  const leaf = name === 'leaf'
  const side = leaf ? 128 : 40
  canvas.width = canvas.height = side
  const c = canvas.getContext('2d')
  c.translate(side / 2, side / 2)
  if (leaf) {
    // Blurred silhouettes from the oak branch far above the nest.
    c.filter = 'blur(5px)'
    c.fillStyle = '#131922'
    c.fill(new Path2D('M-42 0 Q-51 -12 -37 -13 Q-44 -27 -21 -17 Q-25 -37 -6 -21 Q2 -15 3 -20 Q5 -34 22 -15 Q38 -22 34 -11 Q48 -11 53 0 Q48 9 33 9 Q36 24 17 16 Q9 33 -3 17 Q-23 33 -23 14 Q-45 24 -36 9 Q-50 13 -42 0'))
  } else {
    const gradient = c.createRadialGradient(0,0,0,0,0,20)
    const rgb = {pollen:'#fff8bc',sugar:'#ffbb1f',protein:'#ff6042'}[name]
    gradient.addColorStop(0,'#fffaed')
    gradient.addColorStop(.13,name==='protein'?'#ffb39a':'#fff7b4')
    gradient.addColorStop(.23,rgb+'d8')
    gradient.addColorStop(.53,rgb+'43')
    gradient.addColorStop(1,rgb+'00')
    c.fillStyle = gradient
    c.fillRect(-20,-20,40,40)
  }
  stamps.set(name,canvas)
  return canvas
}

export function drawAir(ctx,s,time=s.time) {
  const t = time
  flyover(ctx,s,time)
  const leaf = sprite('leaf'), mote = sprite('pollen')
  const {a,d,e,f}=ctx.getTransform()
  const minX = -e/a, maxX = (ctx.canvas.width-e)/a
  const minY = -f/d, maxY = (ctx.canvas.height-f)/d
  ctx.save()
  // Neighboring leaves rock together, with occasional faster ripples.
  for(let i=0;i<31;i++){
    const phase = i*13.65 + .62*t
    const x = (i*1183 + 375)%3200 + 47*Math.sin(phase)
    const y = (i*701 + 510)%2200 + 16*Math.cos(phase+.5)
    if(x<minX-460||x>maxX+460||y<minY-460||y>maxY+460)continue
    ctx.globalAlpha = .105 + .035*Math.sin(phase-.6)
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(i*2.4 + .16*Math.sin(phase))
    for(let j=0;j<5;j++){
      ctx.rotate(1.23)
      ctx.save()
      ctx.translate(126,0)
      ctx.rotate(.33*Math.sin(phase*1.83 + j))
      ctx.drawImage(leaf,-151,-126,302,252)
      ctx.restore()
    }
    ctx.restore()
  }
  for(let i=0;i<145;i++){
    const phase = i*2.4 + .73*t
    const x = ((i*797+12*t+200)%3300)-50+12*Math.sin(phase)
    const y = (i*557 + 141)%2200 + 15*Math.cos(phase*.81)
    if(x<minX-20||x>maxX+20||y<minY-20||y>maxY+20)continue
    const size = 4 + (i%5)*1.15
    ctx.globalAlpha = .25 + .22*Math.sin(phase)
    ctx.drawImage(mote,x-size,y-size,2*size,2*size)
  }
  ctx.restore()
}

// A plume carries odor toward the selected worker. Its path is a clue,
// independent of which route the worker will actually travel around obstacles.
export function drawScents(ctx,s,time=s.time) {
  const ant = s.ants.find(a=>a.id===s.player)
  if(!ant || ant.inside)return
  ctx.save()
  for(const food of s.foods){
    if(food.amount<=0)continue
    const dx = ant.x-food.x, dy = ant.y-food.y
    const length = Math.hypot(dx,dy)
    const far=farSweet(s,food,ant)
    if(length>(far?1100:550) || length<74)continue
    const reach = length-62
    const strength = Math.min(far?.57:1,((far?1100:550)-length)/33,reach/78)*(food.seen ? .48 : .84)
    const phase = food.id*1.627 - time*.86
    const wave = u=>Math.sin(u*Math.PI)*(26*Math.sin(phase+6*u)+9*Math.cos(phase*1.3+10*u))
    const dot = sprite(food.kind)
    ctx.save()
    ctx.translate(food.x,food.y)
    ctx.rotate(Math.atan2(dy,dx))
    ctx.translate(32,0)
    ctx.globalAlpha = strength*.35
    ctx.lineWidth = 1.4
    ctx.strokeStyle = food.kind==='sugar'?'#ffde74':'#ff9d7d'
    ctx.beginPath()
    for(let i=0;i<=40;i++)ctx.lineTo(i/40*reach,wave(i/40))
    ctx.stroke()
    for(let i=0;i<reach;i+=14){
      const x = i + (time*37)%14, u = x/reach
      if(x>=reach)break
      const pulse = .5+.5*Math.cos(u*13-time*3)
      const size = 7+9*pulse
      const y = wave(u)
      ctx.globalAlpha = strength * Math.min(1,x/18,(reach-x)/22)
      ctx.drawImage(dot,x-size,y-size,size*2,size*2)
      const drift = Math.sin(phase+2.7*(i-14*Math.floor(time*37/14)))*12
      ctx.drawImage(dot,x-12,y-4+drift,10,10)
    }
    ctx.restore()
  }
  ctx.restore()
}

// Western tiger swallowtail passing overhead. A traveling shadow gives the
// silhouette depth without ever blocking movement or attracting recruits.
function flyover(ctx,s,t) {
  const cycle = Math.floor((t + 34) / 54)
  const age = t + 34 - cycle * 54
  if(age>15)return
  const direction = cycle%2 ? 1 : -1
  const x = direction===1 ? age*250 - 260 : 3460-age*250
  const y = 260 + ((cycle*743 + s.seed)%1600) + 105*Math.sin(age*1.8)
  const {a,d,e,f}=ctx.getTransform()
  if(x*a+e < -260*a || x*a+e > ctx.canvas.width+260*a ||
     y*d+f < -260*d || y*d+f > ctx.canvas.height+260*d)return
  let lift=0
  for(const ant of s.ants) {
    if(ant.inside || (ant.rival && !ant.visible))continue
    const distance=Math.hypot(ant.x-x,ant.y-y)
    if(distance<220)lift=Math.max(lift,(1-distance/220)**2)
  }
  const heading=Math.atan2(189*Math.cos(age*1.8),direction*250)
  const downstroke=.5+.5*Math.cos(age*28 + Math.sin(age*6))
  const wings = .22 + .78*downstroke
  const size = .96 + .12*Math.sin(age) + .28*lift
  const wing = new Path2D('M 7 0 C 16 -16 27 -46 21 -57 C 18 -61 -7 -48 -12 -36 Q-26 -38 -25 -21 L-34 -17 Q-36 -14 -25 -16 Q-22 0 -5 0 Z')
  ctx.save()
  ctx.translate(x+60+40*lift,y+92+48*lift)
  ctx.rotate(heading)
  ctx.scale(1,wings)
  ctx.globalAlpha=.23
  ctx.fillStyle='#1a100e'
  ctx.fill(wing)
  ctx.scale(1,-1)
  ctx.fill(wing)
  ctx.restore()

  ctx.save()
  ctx.translate(x-18*lift,y-25*lift)
  ctx.rotate(heading)
  ctx.scale(size,size)
  ctx.fillStyle='#251e18'
  ctx.strokeStyle='#251e18'
  ctx.lineWidth=1.3
  ctx.beginPath()
  ctx.moveTo(23,-6)
  ctx.lineTo(9,0)
  ctx.lineTo(23,6)
  ctx.stroke()
  for(const side of [-1,1]) {
    ctx.save()
    ctx.scale(1,wings*side)
    ctx.fill(wing)
    ctx.clip(wing)
    ctx.fillStyle='#ffd054'
    ctx.fill(new Path2D('M 6 0 L22 -50 Q8 -46 -7 -31 Q-19 -31 -18 -12 L-3 0 Z'))
    ctx.lineWidth=1
    for(let i=0;i<7;i++){
      ctx.beginPath()
      ctx.moveTo(4,-5)
      ctx.lineTo(24-i*9,-50+i*i*.9)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(16-i*4.6,-54+i*3.2,1.2,0,Math.PI*2)
      ctx.fill()
    }
    ctx.fillStyle='#251e18'
    for(let i=0;i<3;i++){
      ctx.beginPath()
      ctx.moveTo(17-i*4,-47+i*11)
      ctx.lineTo(-3-i*3,-37+i*11)
      ctx.lineTo(15-i*4,-39+i*11)
      ctx.fill()
    }
    ctx.beginPath()
    ctx.arc(-20,-13,2.5,0,Math.PI*2)
    ctx.fillStyle='#f77b2c'
    ctx.fill()
    ctx.restore()
  }
  ctx.beginPath()
  ctx.ellipse(-1,0,15,3.1,0,0,Math.PI*2)
  ctx.fill()
  ctx.restore()
}
