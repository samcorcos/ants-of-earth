import {relayPicker} from './relay-duty.js'
import {breeze} from './breeze.js'
import {liftingPair} from './carrion.js'
import {repeatBlock} from './haul.js'
import {strong} from './descent.js'
import {ledge} from './sunrise.js'
import {bendPreview} from './flood-walk.js'
import {parkPace,green} from './park.js'
import {marshPace} from './natoma.js'
import {field3D,fieldHit} from './field3d.js'
import {dist,exposed} from './terrain.js'
import {beach,riverWet} from './locality.js'

// Probe only on first entry. A software GPU can take seconds per field frame.
// Keep the live overhead view responsive unless the player asks for perspective.
let default3D
function hardware(){
  const test=document.createElement('canvas')
  test.width=test.height=1
  let gl
  try{
    gl=test.getContext('webgl2',{failIfMajorPerformanceCaveat:true})
    if(!gl)return false
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const driver=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''
    return !/swiftshader|llvmpipe|lavapipe|software|softpipe/i.test(driver)
  }catch{return false}
  finally{gl?.getExtension('WEBGL_lose_context')?.loseContext()}
}
const buttons=[
  ['sugar','Collect fruit'],['protein','Collect prey'],['help','Call a sister for this beetle'],
  ['auto','Change control of this worker'],['next','Return this worker to Auto and follow the next sister'],
  ['pause','Pause or resume play'],['trail','Look along the route or lock north. Steering locks north.'],['mode','Switch between perspective and overhead'],['back','Return to the colony view']
]
let controls
function create(){
  const bar=document.createElement('nav')
  bar.id='documentary'
  bar.setAttribute('aria-label','Macro view')
  bar.innerHTML='<div><small></small><strong></strong></div>'
  const nodes={title:bar.querySelector('small'),status:bar.querySelector('strong')}
  for(const [id,title] of buttons){
    const b=document.createElement('button')
    b.dataset.film=id
    b.title=title
    b.onclick=()=>{
      if(id==='trail'){
        nodes.session.trail=!nodes.session.trail
        nodes.session.still=null
      }else if(id==='mode'){
        nodes.session.side=!nodes.session.side
        nodes.session.manual=true
        nodes.session.opening=nodes.session.side
        nodes.session.still=null
      }else nodes.act(b.value)
    }
    bar.append(b)
    nodes[id]=b
  }
  nodes.tip=document.createElement('span')
  nodes.tip.id='fieldTip'
  nodes.tip.hidden=true
  document.getElementById('shade').before(nodes.tip,bar)
  return nodes
}
function write(el,label,action){
  if(el.textContent!==label)el.textContent=label
  if(el.hidden===!!label)el.hidden=!label
  if(action)el.value=action
}

function terrain(s,a){
  if(a.inside)return 'Nest'
  if(s.mode==='park'&&green(a.x,a.y,s.seed)!=null){
    const pace=parkPace(a.x,a.y,s.time,s.seed)
    if(breeze(a.x,a.y,s.seed))return 'River breeze'
    return pace<1?'Sun · '+Math.round(pace*100)+'% speed':'In shade'
  }
  if(s.mode==='natoma'){
    const pace=marshPace(a.x,a.y,a.load)
    if(pace<1)return 'Mud · '+Math.round(pace*100)+'% speed'
    const q=a.path?.[0]
    if(q){
      const d=dist(a,q)
      for(let n=4;n<=Math.min(120,d);n+=4){
        if(marshPace(a.x+(q.x-a.x)*n/d,a.y+(q.y-a.y)*n/d,a.load)<1)return 'Mud ahead'
      }
    }
  }
  if(s.sunrise&&ledge(a))return 'Sunrise ledge'
  if(s.habitat==='creek'&&riverWet(a))return s.ecology.phase==='Flood'?'Flood':'Riverbed'
  if(s.habitat==='coast'&&beach(a))return s.ecology.phase==='High tide'?'High tide':'Beach'
  if(exposed(a.x,a.y))return s.heat>=.4?'Hot slab':'Pavement'
  if(a.x>1880&&a.x<2230)return 'Shaded crack'
  return ''
}

// Only offer the same visible and scented finds as in the plan view. Pick
// the nearer trail when there is a choice. Do not reveal unseen locations.
function cue(s,a,kind){
  let best,distance=Infinity
  for(const f of s.foods){
    if(!f.amount||f.kind!==kind)continue
    const d=dist(a,f)
    if((f.seen||(!a.inside&&d<530))&&d<distance){best=f;distance=d}
  }
  return best
}

function caption(s,a,lens,paused,action){
  const ui=controls??=create()
  ui.act=action;ui.session=lens
  const team=s.ants.filter(b=>!b.rival)
  const next=team[(team.indexOf(a)+1)%team.length]
  const subject='Worker '+String(a.number).padStart(2,'0')+(a.haul?' · Repeat '+a.haul.loads+' stored':'')
  const location=terrain(s,a)
  write(ui.title,(paused?'Paused · ':'')+subject+(location?' · '+location:''))
  const field=lens.side&&!a.inside
  const detour=field&&a.task==='home'&&!a.errand&&!relayPicker(s,a)
  const status=a.load?'Carrying '+a.load+(detour?' · Right-click to bend':''):
    a.task==='idle'&&!a.auto?(field?'Click to walk · Wheel to zoom':'Choose a scent or release to Auto'):a.reason
  const lifting=a.task==='waiting'
  const partner=liftingPair(s,a)
  const shared=partner&&(lifting?'Worker '+partner.number+(partner.inside||dist(partner,a)>150?' is coming':' is close'):
    'Carrying protein · one portion each')
  let joint
  if(a.grip&&s.drag){
    const h=s.drag
    joint=h.step==='cut'?'Cutting three portions':h.step==='pull'?'Two grips · three portions':
      h.recover?'Recovering the piece':'Meeting at the beetle'
  }else if(s.fragment&&dist(s.fragment,a)<185){
    joint='Recover in Orders · '+Math.ceil(s.fragment.until-s.time)+'s'
  }else if(s.scrap&&dist(s.home,a)<95&&!a.inside)joint='Gate portion · '+Math.ceil(s.scrap.until-s.time)+'s'
  write(ui.status,joint||shared||status||a.task)
  const choose=!a.grip&&!a.inspecting&&!a.load&&!lifting&&!['feed','dig','deposit','tunnel','forage','flee','home','drive'].includes(a.task)
  for(const kind of ['sugar','protein']){
    const f=choose&&cue(s,a,kind)
    const title=f?.seen?f.name+(f.heavy?strong(a)?' · Solo':' · Pair':''):kind==='sugar'?'Sweet scent':'Savory scent'
    write(ui[kind],f?title:'',f?'go:'+f.id:'')
  }
  const solo=lifting&&team.length===1
  write(ui.help,lifting&&!partner?(solo?'Backtrack':'Call sister'):'','help')
  if(lifting)ui.help.title=solo?'Leave the heavy beetle and return to the entrance':'Call a sister for this beetle'
  write(ui.auto,a.grip?'Release grip':a.haul?'End repeat':a.auto?'Take over':'Auto',a.haul?'releaseHaul:'+a.id:'auto')
  ui.auto.title=a.grip?'Release the team. A dropped piece must be recovered.':a.haul?'Release after this trip':'Change control of this worker'
  write(ui.next,next!==a?'Follow '+String(next.number).padStart(2,'0'):'','watch:'+next.id)
  write(ui.pause,paused?'Play':'Pause','pause')
  write(ui.trail,lens.side&&!a.inside&&!lens.failed&&!lens.opening?(lens.trail?'Lock north':'Trail cam'):'')
  write(ui.mode,a.inside?'':lens.opening?'Focusing…':lens.failed?'2D only':lens.side?'Overhead':'3D')
  ui.mode.disabled=!!lens.failed
  write(ui.back,'Back','lens')
}

export function documentary(canvas,s,dt,keys,lens,paused,action){
  const a=s.ants.find(b=>b.id===s.player)
  if(!a)return false
  if(!a.inside&&default3D===undefined)default3D=hardware()
  lens.side??=default3D
  let shown=false
  if(lens.opening){
    caption(s,a,lens,paused,action)
    lens.opening=false
    return false
  }
  if(!a.inside&&lens.side){
    // A paused frame already lives on the canvas. Leave it alone unless
    // viewport, worker or camera changes while planning the next order.
    if(lens.trail&&['w','a','s','d'].some(k=>keys.has(k)))lens.trail=false
    const stamp=paused?[s.player,s.tick,innerWidth,innerHeight,lens.trail,lens.reach,lens.scents,a.task,a.source,a.auto].join('/'):null
    shown=!!stamp&&lens.still===stamp&&lens.route===a.path||field3D(canvas,s,dt,keys,!default3D,paused,lens.trail,lens)
    lens.still=stamp
    lens.route=a.path
    if(!shown){lens.failed=true;lens.side=false}
    else if(!lens.manual){
      // Catch slow drivers even when browser privacy settings mask GPU info.
      lens.slow=dt>.12?(lens.slow||0)+1:0
      if(lens.slow>=6){lens.side=default3D=false;shown=false}
    }
  }
  caption(s,a,lens,paused,action)
  return shown
}

// The hint follows a stationary pointer while the camera moves beneath it.
export function filmHover(canvas,s,p){
  if(!controls)return 'crosshair'
  const tip=controls.tip
  const q=!canvas.hidden&&p.x>=0&&fieldHit(canvas,s,p)
  let label=''
  if(q?.food){
    const a=s.ants.find(a=>a.id===s.player)
    const hint=a.grip?'Release grip first':a.inspecting?'Take over to stop inspecting':a.haul?.source===q.food.id?
      'Click to end repeat':repeatBlock(s,a,q.food)||'Click to repeat · Shift for one trip'
    label=q.food.name+' · '+q.food.amount+' · '+hint
  }
  else if(q?.gate)label=q.gate==='shaft'?'East shaft':'Home'
  else if(q&&s.sunrise){
    // A stationary pointer on a paused frame need not recalculate both
    // journeys. An order can replace the path before the clock advances.
    const a=s.ants.find(a=>a.id===s.player),old=controls.bend
    if(!old||old.a!==a||old.path!==a?.path||old.tick!==s.tick||old.x!==q.x||old.y!==q.y){
      controls.bend={a,path:a?.path,tick:s.tick,x:q.x,y:q.y,label:bendPreview(s,a,q)?.detail||''}
    }
    label=controls.bend.label
  }
  write(tip,label)
  if(label){
    tip.style.left=Math.max(170,Math.min(innerWidth-170,p.x))+'px'
    tip.style.top=(p.y<108?p.y+32:p.y-32)+'px'
    return 'pointer'
  }
  return canvas.hidden?'zoom-out':q?'crosshair':'not-allowed'
}
