// Physically haul the wet leaf away from the vent. Record only movement
// during this bloom, so interrupted work can resume from the dropped stem.
import {dist,point,route} from './terrain.js'

export const vent={x:1000,y:930}
const margin={x:1150,y:1060}
const active=s=>s.habitat==='forest'&&s.ecology?.phase==='Spore bloom'
const clear=e=>e.vented>=10
const waiting='Going to the damp leaf'
const pulling='Pulling wet litter away from the vent'
const carrier=(s,e)=>s.ants.find(a=>a.id===e.pull)
const work=e=>Math.ceil(10-(e.vented||0))
const stem=e=>e.leaf||vent
export function litterPrompt(s,a){
  if(!active(s)||a.inside)return
  const e=s.ecology
  if(a.load||a.task==='flee'||a.errand)return
  if(clear(e))return e.hand&&!e.practice&&a.task==='idle'&&!a.auto?'Teach + Auto':null
  return e.pull==null?'Pull leaf · '+work(e)+'s':null
}
export function takeLeaf(s,a,command,notify){
  const e=s.ecology
  if(!litterPrompt(s,a))return
  if(clear(e)){
    e.practice=true;e.policy=true;e.ventChoice=true
    a.auto=true
    notify(s,'Shift taught · a single worker can vent with 5 sugar in reserve')
    return
  }
  command(s,{type:'move',...point(stem(e))})
  a.reason=waiting
  e.pull=a.id
}
export function dropLeaf(s){
  const e=s.ecology
  const a=carrier(s,e)
  if(a?.reason===pulling||a?.reason===waiting)
    Object.assign(a,{task:'idle',path:[],target:null,moving:false,reason:'Released the leaf'})
  delete e.pull
  delete e.hauling
}
export function pullStep(s,dt){
  const e=s.ecology,a=carrier(s,e)
  if(!active(s)||!a||a.auto||a.inside||a.load||s.player!==a.id||clear(e))return dropLeaf(s)
  if(!e.hauling){
    if(dist(a,stem(e))<=2&&(a.reason===waiting||a.task==='idle')){
      e.hauling=true;e.leaf=point(a)
      Object.assign(a,{task:'move',path:route(s,a,margin),target:point(margin),reason:pulling})
    }else if(a.reason!==waiting)dropLeaf(s)
    return
  }
  if(a.reason!==pulling||!a.moving)return dropLeaf(s)
  const moved=dist(a,e.leaf)
  e.leaf=point(a)
  e.vented=(e.vented||0)+Math.min(dt,moved/18)
  e.hand=true
}
export function litterHint(s){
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
