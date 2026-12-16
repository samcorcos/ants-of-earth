import {covered} from './clearance.js'
import {drawNest,nestTargets} from './nest.js'
import {entrance,workTime} from './tunnels.js'

// The first receipt gets the full nest. Later returns keep the yard and
// its targets still. Only use clear ground under the actual entrance.
export function pantryWindow(s,a,labels,screen,w,h,zoom,areas){
  if(!a.inside||!a.haul?.loads||w<930||h<630||zoom<.76||
      !(a.task==='deposit'||a.task==='tunnel'&&['deposit','exit'].includes(a.job)))return
  const gate=labels.find(l=>l.cmd?.type==='home'&&l.cmd.east===false)
  if(!gate||s.shaft||s.searchNest||s.habitat&&s.habitat!=='home')return
  const y=gate.y+78,width=194,height=118
  if(y<145||y+height/2>h-91)return
  // Leave both scents clickable on short screens. No changes to the
  // positions of existing commands, even when an ant approaches.
  for(const x of [gate.x,gate.x-84,gate.x+84]){
    const near=(p,rx,ry=rx)=>Math.abs(p.x-x)<width/2+rx&&Math.abs(p.y-y)<height/2+ry
    if(x<106||x>w-106||covered(x,y,width/2,height/2,areas)||
      labels.some(l=>l!==gate&&near(l,l.width/2+3,18))||
      s.ants.some(b=>!b.inside&&(!b.rival||b.visible)&&near(screen(b),30*zoom))||
      s.foods.some(f=>f.seen&&f.amount&&near(screen(f),43*zoom)))continue
    return {x,y,width,height,cmd:{action:'scene'}}
  }
}

export function drawPantryCutaway(c,s,a,labels,screen,w,h,zoom){
  const frame=pantryWindow(s,a,labels,screen,w,h,zoom)
  if(!frame)return
  labels.push(frame)
  const {x,y,width,height}=frame
  const exit=nestTargets(s,w,h).find(t=>t.type==='exit')
  const k=exit.r/40
  const unloading=a.task==='deposit'
  const title=unloading?'Unloading '+a.load+' · '+Math.max(1,Math.ceil((1-a.progress)*workTime(s,'deposit')-1e-7))+'s':
    a.load?'To pantry · '+a.load:'Back to the yard'
  c.save()
  c.translate(x,y)
  c.beginPath()
  c.roundRect(-width/2,-height/2,width,height,20)
  c.lineWidth=2
  c.strokeStyle='#dcb46c'
  c.stroke()
  c.clip()
  c.save()
  c.translate(0,-15)
  c.scale(1.28/k,1.28/k)
  c.translate(-exit.cx-(a.ux-entrance.x)*k,-exit.cy-(a.uy-entrance.y)*k)
  drawNest(c,s,w,h,s.time,null,true)
  c.restore()
  const shade=c.createLinearGradient(0,6,0,34)
  shade.addColorStop(0,'#1c170d00')
  shade.addColorStop(1,'#18160efc')
  c.fillStyle=shade
  c.fillRect(-width/2,6,width,height/2-6)
  c.font='bold 13px Arial'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillStyle='#ffedbd'
  c.fillText(title,0,unloading?35:40)
  if(unloading){
    c.fillStyle='#58422c'
    c.fillRect(-73,47,146,4)
    c.fillStyle='#ffd376'
    c.fillRect(-73,47,146*a.progress,4)
  }
  c.restore()
}
