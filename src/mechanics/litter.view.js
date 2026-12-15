import {active,clear,stem,work,litterPrompt,vent} from '../litter.js'
import {dist} from '../terrain.js'

function prompt(s,a){
  const label=litterPrompt(s,a)
  if(!label)return
  const p=stem(s.ecology)
  const bearing=Math.round(Math.atan2(p.y-a.y,p.x-a.x)*4/Math.PI)
  const arrow=dist(p,a)>350?' '+'→↘↓↙←↖↑↗'[(bearing+8)%8]:''
  return {p,text:label+arrow}
}

function litterHint(s){
  if(!active(s))return
  const e=s.ecology,t=105-e.age%150
  if(clear(e)){
    if(!e.hand&&!e.policy)return ['Vent sealed','Open the vent again in Atlas before the mold spreads.']
    const teach=e.hand&&!e.practice&&s.ants.some(a=>a.id===s.player&&litterPrompt(s,a))
    return ['Vent open · '+t+'s to dry air',teach?'Teach an early start. A lone worker can help with five sugar in reserve.':'The protein stores are safe if the vent stays open.']
  }
  const status=e.hauling?'Keep pulling · Stop drops the leaf.':e.pull!=null?'Heading for the stem.':e.staff!=null?'A sister is clearing the vent. Pull to help.':'Pull wet litter off the vent to save protein and uncover prey.'
  return ['Mold in '+t+'s · '+work(e)+'s of work',status]
}
export function drawLitter(c,s){
  if(!active(s))return
  const e=s.ecology,p=stem(e)
  c.save()
  c.translate(vent.x,vent.y)
  c.beginPath();c.ellipse(0,0,32,22,0,0,Math.PI*2);c.fillStyle='#1c1915';c.fill()
  c.beginPath();c.arc(0,0,56,-Math.PI/2,-Math.PI/2+Math.PI*(e.vented||0)/5)
  c.strokeStyle='#c7e593';c.lineWidth=5;c.stroke()
  c.restore()
  if(clear(e)&&!e.hand)return
  c.save()
  c.translate(p.x,p.y);c.rotate(Math.atan2(130,150))
  c.beginPath();c.moveTo(-10,0)
  c.bezierCurveTo(-40,-45,-85,-16,-108,-6)
  c.bezierCurveTo(-73,9,-59,46,-10,0)
  const g=c.createLinearGradient(0,-20,0,20)
  g.addColorStop(0,'#9a642c');g.addColorStop(.5,'#ecb547');g.addColorStop(1,'#623b1f')
  c.fillStyle=g;c.fill();c.strokeStyle='#56290c';c.lineWidth=2;c.stroke()
  c.beginPath();c.moveTo(0,0);c.lineTo(-100,-4)
  for(let x=-25;x>-82;x-=14)for(const side of [-1,1]){
    c.moveTo(x,x*.04);c.lineTo(x-15,x*.04+side*(20+x*.11))
  }
  c.strokeStyle='#fff1b397';c.lineWidth=1.7;c.stroke()
  c.restore()
}

// The vent sits beneath drifting spores. Draw it at that depth in all three
// habitat views rather than overlaying the weather on the main map alone.
export default {key:'l',action:'litter',prompt,offset:-46,pull:.06,hint:litterHint}
