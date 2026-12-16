import {drawYard} from './yard.js'
import {drawHabitat} from './habitat-view.js'
import {drawBiome} from './biomes.js'
import {drawAnt,drawFood} from './art.js'
import {drawNest} from './nest.js'

const clamp=t=>Math.max(0,Math.min(1,t))
function ease(t){t=clamp(t);return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
const route=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)})
const tau=Math.PI*2

export function flightPose(s,j,w){
  const elapsed=w.time-j.start
  const rise=ease((elapsed-1)/2.2)
  const direction=typeof j.wind==='number'?j.wind:0
  const edge={x:mix(2280,810,direction),y:59}
  const t=clamp(elapsed/j.duration)
  const walk=26*ease(elapsed/1.7)
  const p=route(s.home,edge,t*t*(2-t))
  return {x:p.x+56*Math.sin(t*tau),y:p.y-walk,
    angle:Math.atan2(edge.y-s.home.y,edge.x-s.home.x),
    height:rise,winged:true,moving:true}
}

export function drawFounder(c,p,species,time){
  c.save()
  c.translate(p.x,p.y)
  c.beginPath()
  c.ellipse(p.height*31,6+p.height*28,36,13,p.angle,0,tau)
  c.fillStyle='rgba(26,13,3,'+(.34-.22*p.height)+')';c.fill()
  c.scale(1+.28*p.height,1+.28*p.height)
  drawAnt(c,{id:-912,queen:true,x:0,y:0,moving:p.moving&&!p.height,angle:p.angle,species},time)
  if(p.winged){
    c.rotate(p.angle)
    for(const side of [-1,1])for(const fore of [false,true]){
      c.save()
      c.translate(3,side*2)
      c.scale(1,side)
      c.rotate(-(.17+(fore ? .25 : 0)+p.height*(.57+.52*Math.sin(time*52+Number(fore)*.69))))
      c.scale(fore?1:.75,fore?1:.82)
      const g=c.createLinearGradient(0,0,-59,8)
      g.addColorStop(0,'#ffd486bb');g.addColorStop(.62,'#ffefb489');g.addColorStop(1,'#d6f1e593')
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-14,0,-57,-10,-62,1)
      c.bezierCurveTo(-67,18,-26,14,0,0)
      c.fillStyle=g;c.fill();c.strokeStyle='#673f1d9e';c.lineWidth=.75;c.stroke()
      c.beginPath();c.moveTo(0,0);c.lineTo(-32,3);c.lineTo(-43,-1);c.lineTo(-61,0)
      c.moveTo(-32,3);c.lineTo(-47,11);c.moveTo(-22,2);c.lineTo(-36,11);c.stroke()
      c.restore()
    }
  }
  c.restore()
}

function view(c,s,w,h,p,zoom){
  const x=Math.max(0,Math.min(3200-w/zoom,p.x-w/(2*zoom)))
  const y=Math.max(0,Math.min(2200-h/zoom,p.y-h/(2*zoom)))
  c.scale(zoom,zoom);c.translate(-x,-y)
  drawYard(c,s,false)
  drawBiome(c,s)
  for(const f of s.foods)if(f.seen&&f.amount&&f.name!=='Honeydew')drawFood(c,f,s.time)
  drawHabitat(c,s,p=>p,1)
  for(const a of s.ants)if(!a.inside&&(!a.rival||a.visible))drawAnt(c,a,s.time,a,s.lineage.species)
}

function panel(){
  const el=document.createElement('aside')
  el.id='queenRide'
  el.innerHTML='<section class="glass"><small></small><strong></strong><span></span></section>'+
    '<nav class="glass"><button data-act="flyOver:0"></button><button data-act="flyOver:3"></button>'+
    '<button data-act="flyToggle"></button><button data-act="flySpeed"></button><button data-act="flySkip"></button></nav>'
  document.body.append(el)
  return el
}

function label(el,text){
  if(el.textContent!==text)el.textContent=text
  if(el.hidden===!!text)el.hidden=!text
}
let ui
export function journeyView(c,w,h,realm,paused,speed){
  const j=realm.journey
  if(!j){
    if(ui&&!ui.hidden){ui.hidden=true;document.body.classList.remove('riding')}
    return false
  }
  const entering=!ui||ui.hidden
  ui??=panel()
  ui.hidden=false
  document.body.classList.add('riding')
  const source=realm.nodes.find(n=>n.id===j.from),dest=realm.nodes.find(n=>n.id===j.to)
  const child=dest.sim?.incubation&&dest.sim.seed===j.seed&&dest.sim
  const occupied=!child&&dest.owner!=='wild'
  const s=child||source.sim
  const age=child?(realm.tick-child.incubation.at)/30:realm.time-j.start
  const survey=child?s.foods[child.incubation.scout]:null
  const stem=dest.id==='garden'
  const words=ui.querySelector('section').children,buttons=ui.querySelector('nav').children
  const time=realm.time,close=Math.min(w/550,h/310)
  c.save()
  let title='',hint=''
  if(!child){
    const p=flightPose(s,j,realm)
    view(c,s,w,h,p,Math.max(w/3200,h/2200,close*(1-.42*p.height)))
    drawFounder(c,p,s.lineage.species,time)
    title='Queen bound for '+dest.name
    hint='Mark a patch from above for your first worker. '+(stem?'The peach is close. Aphids renew their honeydew.':'The far patch costs a longer walk.')
    if(occupied){
      title=dest.owner==='red'?'Red landed first':dest.owner==='kin'?'Independent kin landed first':'Our colony landed first'
      hint='If '+dest.name+' stays occupied, this flight will fail. You can return home to plan your next move.'
    }
  }else if(age<8){
    const approach=route(survey,s.home,ease((age-1.2)/3.5))
    const dig=ease((age-4.7)/2.8)
    const angle=Math.atan2(s.home.y-survey.y,s.home.x-survey.x)
    const p={x:approach.x-23*Math.cos(angle)*dig,y:approach.y-23*Math.sin(angle)*dig,
      angle:angle+.15*Math.sin(age*9)*dig,height:1-ease((age-3.2)/1.5),moving:true,winged:age<5}
    view(c,s,w,h,p,close*(.8+.5*dig))
    if(survey.name!=='Honeydew')drawFood(c,survey,time)
    if(dig){
      for(let i=0;i<65;i++){
        const t=(i*.013+age*.86)%1,theta=angle+i*2.47
        c.fillStyle=i%2?'#df9e60':'#79421d'
        c.beginPath();c.arc(s.home.x+Math.cos(theta)*(15+30*t),s.home.y+Math.sin(theta)*(15+30*t)-6*Math.sin(t*3.14),2*(1-t),0,tau);c.fill()
      }
    }
    drawFounder(c,p,s.lineage.species,time)
    title=age<4.7?'Above the '+survey.name.toLowerCase():'A chamber for the first brood'
    hint=age<4.7?'You can send your first worker straight here.':
      s.lineage.species==='guard'?'This queen depends on workers. Their help is condensed here. A bud brings two of your own.':
      s.lineage.species==='fungus'?'She carries a starter from her home fungus garden. The garden will feed her larvae.':
      'The queen sheds her wings and digs in. Her first reserves go to the brood.'
  }else{
    drawNest(c,s,w,h,age,null,true)
    title='The first worker is almost ready'
    hint='Weeks pass here in seconds. A pupa needs no food. The larva beside her does.'
  }
  c.restore()
  label(words[0],(paused?'Paused · ':'')+source.name+' → '+dest.name+' · '+Math.ceil((child?12:j.duration)-age)+'s')
  label(words[1],title);label(words[2],hint)
  for(const [k,id] of [[0,0],[1,3]]){
    label(buttons[k],child||occupied?'':id===0?dest.id==='house'?'Fly over jam':'Fly over peach':stem?'Fly over the rose':'Fly over plum')
    buttons[k].classList.toggle('active',j.scout===id)
  }
  label(buttons[2],paused?'Play':'Pause')
  if(entering&&paused)buttons[2].focus({preventScroll:true})
  label(buttons[3],speed+'×')
  label(buttons[4],child||occupied?'Return to '+source.name:'Delegate founding')
  return true
}
