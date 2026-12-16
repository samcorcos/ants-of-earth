import {bank,turn,crossing,lakeSite,soft} from '../server/natoma.js'
import {outwardPace} from '../server/habitat.js'
import {atTurn,nearTurn,arrivalHint} from './frontier-aim.js'

export const atLake=f=>f.region==='Folsom Lake'&&f.names[0]==='Cove'
export const sticky=f=>soft(f.wet,f.changeIn)
export const shoreState=f=>sticky(f)?'Soft mud · firms in '+(f.changeIn+(f.wet?30:-30))+'s':
  'Firm ground · softens in '+f.changeIn+'s'
function conditions(f,t){
  // Each seed circuit fits inside a single 60s phase or crosses once.
  const wet=t<f.changeIn?f.wet:!f.wet
  return {wet,soft:soft(wet,f.changeIn-t+(t<f.changeIn?0:60))}
}
const onPoint=p=>p?.x===turn.x&&p.y===turn.y

// A north-up inset. The overlay is the same public line as the field below.
// No neighbor's food, orders or real-world player location enter this view.
export function lakePreview(n){
  if(!lakeSite(n)||n.name!=='Cove')return ''
  return `<div style="display:flex;gap:10px;align-items:center;margin:8px 0" class="f-brief">
    <svg role="img" aria-label="Cove above a muddy point, west seed below. The dotted trail skirts the eastern tip." style="flex:none;width:100px;height:91px" viewBox="0 0 260 240">
      <rect width="260" height="240" rx="15" fill="#653f25"/>
      <polygon points="${bank.map(p=>p.x+','+p.y).join(' ')}" fill="#3f5654" stroke="#a6c9b8" stroke-width="5"/>
      <path d="M75 56L188 205" stroke="#de9b6e" stroke-width="5"/>
      <path d="M75 56L190 125L188 205" fill="none" stroke="#ffedbf" stroke-width="6" stroke-dasharray="10 8"/>
      <circle cx="75" cy="56" r="14" fill="#fff2cf"/><circle cx="190" cy="125" r="11" fill="#f7cc5d"/>
      <ellipse cx="188" cy="205" rx="11" ry="16" fill="#f4d595"/>
      <text x="28" y="127" font-size="27" fill="white">Mud</text>
    </svg><span><strong>Lake Natoma</strong><br>Carry around the gold point while the mud is soft. The crossing firms late in Dry.</span></div>`
}

export function drawLake(c,rnd,f){
  c.save()
  c.beginPath()
  for(const p of bank)c.lineTo(p.x,p.y)
  c.closePath()
  c.fillStyle='#3d443f'
  c.fill()
  c.lineWidth=7
  c.strokeStyle='#ddd5a077'
  c.stroke()
  c.clip()
  const grad=c.createLinearGradient(0,0,170,0)
  grad.addColorStop(0,sticky(f)?'#47736e':'#d0a169')
  grad.addColorStop(1,sticky(f)?'#633e31':'#855c40')
  c.fillStyle=grad
  c.fillRect(0,0,170,410)
  for(let j=0;j<300;j++){
    c.fillStyle=j%4?'#18181349':'#ccdaca8b'
    c.fillRect(170*rnd(),410*rnd(),2+rnd()*10,1+rnd())
  }
  c.restore()
}

export function tipAt(f,x,y){
  return atLake(f)&&nearTurn({x,y},turn)?turn:null
}

function trip(f,tick,bias,points,first=1){
  let t=0
  for(let i=first;i<points.length;i++){
    const a=points[i-1],b=points[i]
    const soil=conditions(f,t)
    const fit=(soil.wet?-1:1)*bias
    t+=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*(soil.soft?crossing(a,b,false)?.cost??1:1)/(48*outwardPace(fit,true)))
  }
  const pickup=tick+t
  for(let i=points.length-1;i>0;i--){
    const a=points[i],b=points[i-1]
    t+=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*(conditions(f,t).soft?crossing(a,b,true)?.cost??1:1)/34)
  }
  return {pickup,seconds:t}
}
export const lakeTrip=(f,tick,bias,p,first)=>trip(f,tick,bias,[f.gates[0],p,f.crops[1]],first)
export function seedTimes(f,bias=0){
  return [trip(f,0,bias,[f.gates[0],f.crops[1]]).seconds,lakeTrip(f,0,bias,turn).seconds]
}

export function pointAdvice(content,v,n,a){
  const guide=content.querySelector('[data-tip]')
  if(!guide)return
  const b=guide.querySelector('button'),text=guide.querySelector('span')
  const ready=a?.away&&!a.returning&&!a.leg&&(onPoint(a)||atTurn(a,turn))
  const toward=a?.leg&&!a.returning&&nearTurn(a.leg.to,turn)
  const {f,tick}=v
  b.disabled=!!(a?.returning||toward)
  b.textContent=ready?'Take west seed':toward?'Approaching point':'Walk to gold point'
  b.onclick=()=>{
    const {x,y}=ready?f.crops[1]:turn
    v.send({action:'move',x,y})
  }
  const [cut,around]=seedTimes(f,a?.keptFor&&a.keptFor===n.family?.generation?a.cohort?.bias:n.family?.bias)
  const ground=shoreState(f)+'. '
  text.textContent=ready&&!onPoint(a)?
    'At your turn. '+arrivalHint(f.crops[1],tick,lakeTrip(f,tick,a.cohort?.bias??0,a,2)):
    ready?'At the point. Choose the west seed to finish the turn.':
    toward&&!a.auto?'Point in '+(a.leg.end-tick)+'s. Choose Seed once she reaches it.':
    ground+'West seed from the gate · '+cut+'s across or '+around+'s via the point, plus any wait there.'+
    (a?.auto&&!a.returning&&cut<around&&a.route?.some(onPoint)?' Choose Seed to steer straight and stop repeating.':'')
}
