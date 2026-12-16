// Rain breaks exposed scent lines. The two forks and timing are a game
// abstraction. A marker must actually reach dry ground and renew the trail.
import {onRelay} from './relay-duty.js'
import {supplyRoute,supplyTime} from './supply.js'
import {runway} from './relief.js'
import {dist,passable} from './terrain.js'
const forks=[{x:1575,y:925},{x:1650,y:1160}]
const delay=75,hold=18
const local=a=>!a.rival&&!a.visiting
const lookup=(w,id)=>w.nodes.find(n=>n.id===id)
const alive=n=>n?.owner==='us'&&n.sim&&!n.sim.over
const warned=(w,n)=>n?.wetTrail?.until>w.time&&n.wetTrail.seed===n.sim?.seed
const sugar=n=>alive(n)&&n.sim.pledge?.kind==='sugar'
const routeText='At peak, packed sugar pledges over two or more legs wait up to 75s for washed-out scent trails. Enable emergency sharing at a nearby nest while lanes are open.'
const waiting='Renewing a washed-out trail'

// A previous save first loaded at peak gets no surprise penalty. A replanted
// colony also needs its own notice. Four survivors is the exposed minimum.
export function warnRain(w,n,start,until,log){
  if(!w.won||!alive(n)||warned(w,n))return
  n.wetTrail={seed:n.sim.seed,start,until}
  log(w,n.name+' · peak rain adds up to 75s to long sugar pledges. Assign trail markers in Atlas.',n.id)
}

export function markerOrder(w,id,size){
  const n=lookup(w,id)
  if(!w.won||!sugar(n)||!Number.isInteger(size)||size<0||size>2)return 'Choose a sugar pledge after victory'
  n.sim.pledge.markers=size
  return n.name+(size?' · up to '+size+' markers on open forks. One sugar each.':' · no new markers')
}

const ready=(s,a)=>local(a)&&a.auto&&!a.errand&&!a.load&&!a.haul&&!a.afterDrop&&
  (a.role==='general'||a.role==='carrier')&&a.task==='idle'&&a.health>=.8&&
  !s.group?.members.some(m=>m.id===a.id)&&!onRelay(s,a)&&(a.inside||dist(a,s.home)<75)

function markRun(w,from,to,p,walk,log){
  const first=!p.washout
  const run=p.washout??={workers:[],saved:0}
  const assigned=run.workers.length
  const s=from.sim
  // A carrier unloading tomorrow's shipment may be busy when the first
  // load arrives. Recheck unfilled forks while marking can still pay off.
  // Never reassign a worker the player recalled or spend twice on a fork.
  const slots=Math.min(2,p.markers||0)-assigned
  if(!first&&(slots<=0||run.start!=null&&remaining(w,run)<=38))return
  const free=slots>0?s.ants.filter(a=>ready(s,a)):[]
  const size=Math.floor(Math.max(0,Math.min(slots,free.length,s.sugar-8,s.ants.filter(local).length-3-assigned)))
  if(!first&&!size)return
  for(const a of free.slice(0,size)){
    const target=passable(s,forks[run.workers.length])
    run.workers.push({id:a.id,number:a.number,target})
    s.sugar--
    a.errand='marker'
    walk(s,a,target,'move','Marking dry ground for the convoy')
  }
  const crew=size?size+' marking · '+size+' sugar spent':'no markers'
  log(w,from.name+' → '+to.name+' · washed-out trail · '+crew,from.id)
}

export function stopMarkers(s){
  const p=s.pledge
  if(!p?.washout)return
  for(const m of p.washout.workers)if(!m.done)finish(m,s.ants.find(a=>a.id===m.id))
  delete p.washout
}

// Work can begin with the first packed load. The delay starts only when
// fully packed. Until departure, urgent aid still has the ordinary lanes.
export function waitForTrail(w,from,to,p,route,walk,log){
  const s=from.sim
  if(p.kind!=='sugar'||!warned(w,to)||!to.sim?.climate?.closed||
    to.sim.ants.filter(local).length<4||route?.length<3){
    stopMarkers(s)
    return false
  }
  if(route&&p.packed)markRun(w,from,to,p,walk,log)
  const run=p.washout
  if(!run)return false
  if(p.packed<p.needed)return false
  run.start??=w.time
  if(remaining(w,run))return true
  if(route){
    p.lastRain={wait:delay-run.saved,saved:run.saved}
    stopMarkers(s)
  }
  return false
}

const remaining=(w,run)=>Math.max(0,Math.floor(delay-run.saved-(w.time-run.start)+1e-6))

function finish(m,a){
  m.done=true
  if(a?.errand!=='marker')return
  delete a.errand
  if(a.reason===waiting)a.wait=0
}

export function walkMarkers(w,run,s,walk){
  for(const m of run.workers){
    if(m.done)continue
    const a=s.ants.find(x=>x.id===m.id)
    if(a?.errand!=='marker'||!a.auto||a.load||a.haul||
      !['idle','move','tunnel'].includes(a.task)){finish(m,a);continue}
    if(a.task!=='idle'||a.inside)continue
    if(m.back||dist(a,m.target)>5){finish(m,a);continue}
    if(m.until==null){
      m.until=w.time+hold
      a.reason=waiting
      a.wait=hold+1
    }
    if(w.time<m.until)continue
    const saved=Math.min(38,run.start==null?delay-run.saved:remaining(w,run))
    run.saved+=saved
    m.back=true
    walk(s,a,s.home,'move','Trail renewed · returning')
  }
}

// Marking can overlap packing. Show the later hold separately from the
// current route time. A bridge can go busy before the convoy departs.
export function washLabel(w,p){
  const run=p?.washout
  if(!run||p.state!=='packing')return ''
  return run.start==null?'Rain · packing':remaining(w,run)?'Rain · ≤'+remaining(w,run)+'s':'Rain · clear'
}

export function activeMarker(w,n,id){
  const p=n?.sim?.pledge,run=p?.washout
  if(!w.won||!run||!sugar(n)||!alive(lookup(w,p.to)))return
  const m=run.workers.find(m=>m.id===id)
  if(!m||m.done||m.back)return
  const a=n.sim.ants.find(a=>local(a)&&a.id===id&&a.number===m.number)
  if(a?.errand==='marker'&&a.auto&&!a.load&&!a.haul&&['idle','move','tunnel'].includes(a.task))return m
}
const report=(w,n,m)=>m.back?'marked':activeMarker(w,n,m.id)?phase(w,m):'interrupted'
const phase=(w,m)=>m.until==null?'walking':Math.max(0,Math.ceil(m.until-w.time))+'s left'

export function markerGoal(w,a){
  const n=lookup(w,w.active),m=activeMarker(w,n,a.id)
  if(m)return ['Marking · '+phase(w,m),'Stay on Auto to reopen the sugar trail to '+lookup(w,n.sim.pledge.to).name+'. Taking control interrupts this fork.']
}

export function washHTML(w,n,recipientOnly=false){
  if(!w.won||!alive(n))return ''
  return w.nodes.filter(d=>sugar(d)&&d.sim.pledge.washout&&
    (d.sim.pledge.to===n.id||!recipientOnly&&d===n)).map(d=>{
    const p=d.sim.pledge,r=p.washout,to=lookup(w,p.to)
    if(!alive(to))return ''
    const route=supplyRoute(w,d.id,p.to),left=runway(to)
    const hold=r.start==null?'hold starts when full':'up to '+remaining(w,r)+'s hold'
    const haul=route?supplyTime(route):null
    const status=hold+(haul?' + '+haul+'s travel':' · no open route')
    const crew=r.workers.map(m=>{
      const live=activeMarker(w,d,m.id)
      return live?'<button data-act="watchMarker:'+d.id+':'+m.id+'">Follow #'+m.number+' · '+phase(w,m)+'</button>':
        '<span>#'+m.number+' '+report(w,d,m)+'</span>'
    }).join('')
    return '<section class="wash"><b>Washed out · '+d.name+' → '+to.name+'</b>'+
      '<p>'+p.packed+'/'+p.needed+' sugar packed · '+status+'.<br>'+
      to.name+' · ~'+left+'s of sugar.'+(haul&&left<=haul?' Even immediate departure may be late.':'')+'</p>'+
      (crew?'<div class="row">'+crew+'</div>':'<p>No markers out.</p>')+
      (recipientOnly?'':'<button data-act="markerSettings:'+d.id+'">Review markers · '+(p.markers||0)+' pledged</button>')+'</section>'
  }).join('')
}

export function markerHTML(w,n,forecast=false){
  if(!w.won||!sugar(n)||(!forecast&&warned(w,lookup(w,n.sim.pledge.to))))return ''
  const p=n.sim.pledge,run=p.washout
  const status=run?'<p>Flood detour · '+run.saved+'s saved · '+
    (run.start==null?'packing':remaining(w,run)+'s to clear')+
    (run.workers.length?' · '+run.workers.map(m=>'#'+m.number+' '+report(w,n,m)).join(' & '):' · unmarked')+'</p>':
    p.lastRain?'<p>Last flood run · '+p.lastRain.wait+'s extra wait · '+p.lastRain.saved+'s saved</p>':''
  const controls=['None','One','Two'].map((name,i)=>'<button data-act="markers:'+n.id+':'+i+'"'+
    (i===(p.markers||0)?' class="active" aria-pressed="true"':'')+'>'+name+'</button>').join('')
  return '<p id="flood-'+n.id+'"><b>'+n.name+' · flood markers</b> · '+(p.markers||0)+' pledged<br>'+
    'Idle Auto generalists and carriers near home mark dry forks for 18s. Each costs 1 sugar and saves up to 38s. Keep 8 sugar and 3 other workers in reserve.</p>'+
    '<p>This limit applies to future trips and open forks now, while packing or with more than 38s left. Assigned workers stay. Taking control interrupts their work.</p>'+controls+status
}

export function floodHTML(w,n){
  if(!warned(w,n))return ''
  const donors=w.nodes.filter(d=>sugar(d)&&d.sim.pledge.to===n.id)
  return '<p>'+routeText+' Nests under four workers get priority passage.</p>'+donors.map(d=>markerHTML(w,d,true)).join('')
}

export function drawMarkers(ctx,w,s,zoom){
  if(!w.won||!s.pledge?.washout)return
  for(const m of s.pledge.washout.workers){
    if(m.done||m.back)continue
    ctx.save()
    ctx.translate(m.target.x,m.target.y)
    ctx.scale(1/zoom,1/zoom)
    ctx.lineWidth=2
    ctx.strokeStyle='#87dbfe'
    ctx.fillStyle='#102633'
    ctx.beginPath();ctx.arc(0,0,11,0,2*Math.PI);ctx.fill();ctx.stroke()
    const text=m.until==null?'#'+m.number+' · Mark trail':'#'+m.number+' · '+Math.max(0,Math.ceil(m.until-w.time))+'s'
    ctx.font='600 12px system-ui'
    ctx.textAlign='center'
    const width=ctx.measureText(text).width+16
    ctx.fillRect(-width/2,-41,width,21)
    ctx.fillStyle='#b4ebff'
    ctx.fillText(text,0,-26)
    ctx.restore()
  }
}
