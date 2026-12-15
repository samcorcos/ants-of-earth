import {terrain,route,dist,point,passable,exposed,heat,shadedRoute} from './terrain.js'
import {entrance,pantryPath,queenPath,nursePath,digPaths} from './tunnels.js'

function notify(s,text,kind='info'){
  s.message=text
  s.events.push({time:s.time,text,kind})
  if(s.events.length>40) s.events.shift()
}

function worker(s,rival=false){
  const a={...point(rival?s.rival:s.home),id:s.next++,rival,angle:-.6,moving:false,
    load:null,task:'idle',auto:true,inside:false,reason:'Ready to scout',progress:0,
    target:null,path:[],walked:[],crumbs:[],wait:0,source:-1,visible:!rival,
    health:1,cooldown:0,ux:entrance.x,uy:entrance.y}
  s.ants.push(a)
  return a
}

function colony(){
  return {sugar:4,protein:0,rooms:0,capacity:4,energy:0,
    brood:[{stage:'pupa',progress:.25},{stage:'larva',progress:0}],
    larvae:1,pupae:1,lay:0,hungry:0,focus:-1,stats:{delivered:0,fed:0,lost:0}}
}
export function createGame(seed=42){
  const s={...terrain(seed),...colony(),ants:[],seed,player:0,next:0,
    time:0,heat:0,trails:[],events:[],message:'',over:false,tick:0}
  Object.assign(s.rival,colony(),{rooms:1,capacity:7})
  const first=worker(s)
  first.auto=false
  first.crumbs=[point(first)]
  worker(s,true)
  worker(s,true)
  s.foods[6].known=s.foods[7].known=true
  notify(s,'Follow a scent to find food')
  return s
}

function reset(a,task='idle',reason='Awaiting orders'){
  Object.assign(a,{task,reason,path:[],target:null,progress:0,wait:0,moving:false,drive:null})
}
function walkNest(a,path,job,reason){
  a.outbound=null
  const old=a.walked
  let i=0
  while(i<Math.min(old.length,path.length)&&dist(old[i],path[i])<.01) i++
  const back=old.slice(Math.max(0,i-1)).reverse()
  if(a.inside && back.length && dist(back[0],{x:a.ux,y:a.uy})<.01) back.shift()
  reset(a,'tunnel',reason)
  a.inside=true
  a.path=back.concat(path.slice(i))
  a.job=job
  a.walked=old
  a.destination=path
}

function surface(s,a,to,job,reason,via=null){
  if(a.inside){
    walkNest(a,[entrance],'exit','Returning to daylight')
    a.outbound={to:point(to),job,reason,via}
    return
  }
  reset(a,job,reason)
  a.path=via?.length?via.map(point):route(s,a,to)
  a.target=point(to)
  if(a.auto&&!via) a.path=shadedRoute(s,a,to,a.path)
}

function nest(s,a,job='enter'){
  if(a.load) job='deposit'
  const c=a.rival?s.rival:s
  if(!a.inside&&dist(a,a.rival?c:s.home)>15){
    surface(s,a,a.rival?c:s.home,'home',a.load?'Bringing '+a.load+' to storage':'Returning to the nest')
    a.job=job
    return
  }
  if(!a.inside){
    a.ux=entrance.x
    a.uy=entrance.y
    a.walked=[entrance]
    a.crumbs=[]
  }
  const paths={deposit:pantryPath,feed:nursePath,dig:digPaths[c.rooms],visit:queenPath}
  const reasons={deposit:'Delivering to the pantry',feed:'Walking to the nursery',dig:'Reaching the dig site',visit:'Visiting the queen'}
  walkNest(a,paths[job]||pantryPath,job,reasons[job]||'Entering the nest')
}

function harvest(s,a,f){
  a.source=f.id
  const via=!a.rival&&a.auto&&dist(a,s.home)<35&&f.line?.length?f.line:null
  surface(s,a,f,'forage',via?'Following the '+f.name+' trail':'Seeking '+f.kind+' at '+f.name,via)
}

export function command(s,c){
  let a=s.ants.find(v=>v.id===s.player)
  if(!a||s.over) return
  if(['feed','dig'].includes(c.type)&&(a.task===c.type||(['home','tunnel'].includes(a.task)&&a.job===c.type))) return
  const f=s.foods.find(v=>v.id===c.id)
  switch(c.type){
    case 'assign':
      if(c.id!==-1&&(!f?.seen||!f.amount)) return notify(s,'Find an active food source first')
      s.focus=c.id
      for(const b of s.ants) if(!b.rival&&b.auto&&!b.load&&['idle','forage','scout','waiting'].includes(b.task)) reset(b)
      return notify(s,f?'Free workers will collect '+f.name:'Workers will balance stores')
    case 'switch': {
      const b=s.ants.find(v=>!v.rival&&v.id===c.id)
      if(!b) return
      if(a!==b) a.auto=true
      b.auto=false
      s.player=b.id
      return notify(s,'Following worker '+(b.id+1))
    }
    case 'auto':
      a.auto=true
      return notify(s,'Worker released to colony duties')
    case 'help': {
      const waiting=s.foods[a.source]
      const helpers=s.ants.filter(b=>b!==a&&b.auto&&!b.rival&&!b.load&&!['feed','dig'].includes(b.task))
      const b=helpers.sort((u,v)=>dist(a,u)-dist(a,v))[0]
      if(!b) return notify(s,'No free worker to answer')
      if(waiting?.heavy&&waiting.amount&&['forage','waiting'].includes(a.task)) harvest(s,b,waiting)
      else surface(s,b,a,'assist','Answering your call')
      return notify(s,'A worker is on her way')
    }
    case 'drive':
      if(a.inside||!(c.dx||c.dy)) return
      a.auto=false
      reset(a,'drive','Under direct control')
      a.drive={x:c.dx,y:c.dy}
      return
    case 'move':
      if(!Number.isFinite(c.x)||!Number.isFinite(c.y)) return
      a.auto=false
      return surface(s,a,c,'move','Walking to your marker')
    case 'food':
      if(a.load) return notify(s,'Take your load home first')
      if(!f?.seen||!f.amount) return notify(s,'No food available here')
      a.auto=false
      harvest(s,a,f)
      return
    case 'exit':
      if(!a.inside) return
      a.auto=false
      a.outbound=null
      return walkNest(a,[entrance],'exit','Returning to daylight')
    case 'enter':
      if(dist(a,s.home)>75) return notify(s,'Move closer to the nest entrance')
      break
    case 'retreat':
      a.auto=false
      if(a.inside) return
      surface(s,a,s.home,'flee','Retreating from danger')
      return
    case 'cancel':
      a.auto=false
      reset(a)
      return
    case 'dig':
      if(s.ants.some(b=>!b.rival&&a!==b&&(b.task==='dig'||(['home','tunnel'].includes(b.task)&&b.job==='dig')))) return notify(s,'One worker is already digging')
      if(s.rooms>=4) return notify(s,'All chambers excavated')
      if(!s.sugar) return notify(s,'Digging needs one sugar')
      break
    case 'feed':
      if(!s.protein) return notify(s,'Bring protein to the nest first')
      if(!s.larvae) return notify(s,'No hungry larvae')
      break
    case 'drop':
      if(!a.load) return notify(s,'No load to deliver')
      break
    case 'visit': case 'home': break
    default:return
  }
  a.auto=false
  nest(s,a,['home','drop'].includes(c.type)?'enter':c.type)
}

function work(s,a,c,dt){
  const job=a.task
  a.progress+=dt/({deposit:3,feed:6,dig:30}[job])
  if(a.progress<.999999) return
  reset(a)
  if(job==='deposit'&&a.load){
    const units=a.load==='sugar'?2:1
    c[a.load]+=units
    c.stats.delivered++
    if(!a.rival){
      notify(s,'Stored '+units+' '+a.load,'delivery')
      const f=s.foods[a.source]
      if(f){
        f.taught=true
        f.fades=s.time+240
      }
    }
    a.load=null
    a.source=-1
  }else if(job==='dig'&&c.sugar&&c.rooms<4){
    c.sugar--
    c.rooms++
    c.capacity+=3
    if(!a.rival) notify(s,'Chamber opened · room for three more','dig')
  }else if(job==='feed'&&c.protein){
    const larva=c.brood.find(b=>b.stage==='larva')
    if(larva){
      c.protein--
      c.stats.fed++
      larva.stage='pupa'
      larva.progress=0
      if(!a.rival) notify(s,'Larva fed · pupation begins')
    }
  }else if(!a.rival) notify(s,'Supplies ran out')
}

function travelTunnel(s,a,dt){
  const p=a.path[0]
  if(p){
    const d=dist({x:a.ux,y:a.uy},p)
    const t=Math.min(1,dt*95/(d||1))
    a.angle=Math.atan2(p.y-a.uy,p.x-a.ux)
    a.moving=true
    a.ux+=(p.x-a.ux)*t
    a.uy+=(p.y-a.uy)*t
    if(t===1){
      a.path.shift()
      const idx=a.walked.findIndex(v=>dist(v,p)<.01)
      if(idx<0) a.walked.push(p)
      else a.walked.length=idx+1
    }
    return
  }
  a.walked=a.destination.slice()
  if(a.job==='exit'){
    a.inside=false
    a.crumbs=[point(a.rival?s.rival:s.home)]
    reset(a)
    const out=a.outbound
    a.outbound=null
    if(out) surface(s,a,out.to,out.job,out.reason,out.via)
  }else{
    const labels={deposit:'Storing '+a.load,feed:'Feeding a larva',dig:'Excavating space for three more'}
    reset(a,labels[a.job]?a.job:'idle',labels[a.job]||'Resting in the nest')
  }
}

// Count committed labor as well as stores. Without this, a one-load deficit
// can send every worker outward while a hungry larva waits at the entrance.
function auto(s,a,c){
  if(a.load) return nest(s,a)
  const team=s.ants.filter(b=>b.rival===a.rival)
  const carriers={sugar:0,protein:0}
  const routes=new Map()
  let nurses=0, available=0
  for(const b of team){
    if(b.auto) available++
    if(b.load) carriers[b.load]++
    else if(b.task==='forage'||b.task==='waiting'||b.task==='tunnel'&&b.outbound?.job==='forage'){
      const source=s.foods[b.source]
      if(!source) continue
      carriers[source.kind]++
      routes.set(source.id,(routes.get(source.id)||0)+1)
    }else if(b.task==='feed'||(b.task==='tunnel'||b.task==='home')&&b.job==='feed'){
      nurses++
    }
  }
  if(Math.min(c.larvae,c.protein)>nurses) return nest(s,a,'feed')
  const base=a.rival?c:s.home
  const sugarNeed=12-c.sugar-2*carriers.sugar
  const proteinNeed=6-c.protein-carriers.protein
  let best, score=-Infinity
  for(const f of s.foods){
    if(!f.amount||!(a.rival?f.known:f.seen)) continue
    const focus=c.focus===f.id
    if((a.rival?f.redAlarm:f.alarm)>s.time&&!focus) continue
    const crew=routes.get(f.id)||0
    const partner=f.heavy&&crew%2===1
    if(!focus){
      if(!partner&&(crew>=f.amount||f.heavy&&available<2)) continue
      if(!partner&&(f.kind==='sugar'?sugarNeed:proteinNeed)<=0) continue
    }
    const need=f.kind==='sugar'?sugarNeed+(c.sugar<3?8:0):proteinNeed*2
    const heatCost=exposed(f.x,f.y)?s.heat*6:0
    const value=-heatCost+(focus?200:0)+need-dist(f,base)/180+(!a.rival&&f.taught?5:0)
      +(partner?22:0)-crew*2
    if(value>score){score=value;best=f}
  }
  if(best) return harvest(s,a,best)
  if(sugarNeed<=0&&proteinNeed<=0){
    if(!a.inside) return nest(s,a)
    a.reason=c.sugar>=12&&c.protein>=6?'Reserves full · waiting for demand':'Supplies inbound · waiting for carriers'
    a.wait=2+(a.id%7)/3
    return
  }
  const heading=(s.seed+137*a.id+67*Math.floor(s.time/10))*Math.PI/180
  const r=400+(s.tick+73*a.id)%1150
  surface(s,a,{x:base.x+Math.cos(heading)*r,y:base.y+Math.sin(heading)*r},'scout','Searching for fresh supplies')
}

function pick(s,a,f){
  a.load=f.kind
  a.source=f.id
  f.amount--
  if(!f.amount&&s.focus===f.id) s.focus=-1
  if(!a.rival){
    notify(s,'Collected '+f.kind+' · returning home','pickup')
    if(a.crumbs.length>1&&(!a.auto||!f.line)){
      const first=a.crumbs[0]
      const approach=dist(s.home,first)>20?route(s,s.home,first):[]
      f.line=approach.concat(a.crumbs.map(point))
      f.line.push(...route(s,a,f))
    }
  }
  nest(s,a)
}

function arrive(s,a){
  if(a.task==='home') return nest(s,a,a.job)
  if(a.task==='assist'){
    reset(a,'guard','Standing by for help')
    a.wait=20
    return
  }
  if(a.task==='forage'||a.task==='waiting'){
    const f=s.foods[a.source]
    if(f?.amount){
      if(f.heavy){
        const b=s.ants.find(b=>b!==a&&b.rival===a.rival&&!b.inside&&!b.load&&dist(b,f)<75&&(b.auto||b.task==='waiting'))
        if(!b){
          if(a.task!=='waiting'){
            reset(a,'waiting','Heavy prey · call a second worker')
            a.wait=60
            if(!a.rival) notify(s,a.reason)
          }
          if(a.wait>0) return
          reset(a)
          return
        }
        if(f.amount>=2) pick(s,b,f)
      }
      return pick(s,a,f)
    }
    if(!a.rival) notify(s,'This patch is empty')
  }
  reset(a)
}

function travel(s,a,dt){
  const driving=a.task==='drive'
  if(driving&&!a.drive) return reset(a)
  const p=driving?{x:a.x+a.drive.x*100,y:a.y+a.drive.y*100}:a.path[0]
  if(!p) return arrive(s,a)
  const speed=driving?100:a.task==='flee'?145:a.load?53:a.auto?70:94
  const d=dist(a,p)
  const surfaceSpeed=exposed(a.x,a.y)?1-.65*s.heat:1
  const t=d===0?1:Math.min(1,dt*speed*surfaceSpeed/d)
  a.angle=Math.atan2(p.y-a.y,p.x-a.x)
  a.moving=true
  const q={x:a.x+(p.x-a.x)*t,y:a.y+(p.y-a.y)*t}
  Object.assign(a,driving?passable(s,q):q)
  if(!a.rival&&!a.load&&(!a.crumbs.length||dist(a,a.crumbs.at(-1))>=24||t===1)){
    a.crumbs.push(point(a))
    if(a.crumbs.length>120) a.crumbs.shift()
  }
  if(driving) a.drive=null
  else if(t===1){
    a.path.shift()
    if(!a.path.length) arrive(s,a)
  }
}

function grow(s,c,dt){
  const rival=c!==s
  const workers=s.ants.filter(a=>a.rival===rival)
  c.energy+=dt*workers.length
  if(c.energy>=75&&c.sugar){
    c.sugar--
    c.energy-=75
  }
  c.energy=Math.min(75,c.energy)
  c.hungry=c.sugar?0:c.hungry+dt
  if(c.hungry===dt&&!rival) notify(s,'Out of sugar · workers weaken after two minutes','alarm')
  if(c.hungry>=120&&workers.length){
    lose(s,workers.at(-1),c,'sugar exhausted')
    c.hungry=60
  }
  c.lay+=dt
  if(c.lay>=100&&c.brood.length+workers.length<c.capacity&&c.sugar){
    c.lay=0
    c.brood.push({stage:'egg',progress:0})
  }
  for(const b of c.brood){
    if(b.stage==='larva') continue
    b.progress+=dt/(b.stage==='egg'?55:240)
    if(b.progress<.999999) continue
    if(b.stage==='egg'){
      b.stage='larva'
      b.progress=0
    }else{
      b.stage='born'
      worker(s,rival)
      if(!rival) notify(s,'A new worker emerges','birth')
    }
  }
  c.brood=c.brood.filter(b=>b.stage!=='born')
  c.larvae=c.brood.filter(b=>b.stage==='larva').length
  c.pupae=c.brood.filter(b=>b.stage==='pupa').length
}

function perceive(s){
  for(const a of s.ants) if(a.rival) a.visible=false
  for(const a of s.ants){
    if(a.inside) continue
    if(!a.rival){
      if(!s.rival.seen&&dist(a,s.rival)<210){
        s.rival.seen=true
        notify(s,'A rival nest under the slab','alarm')
      }
      for(const b of s.ants) if(b.rival&&!b.inside&&dist(a,b)<380){
        b.visible=true
        if(!s.contact){
          s.contact=true
          notify(s,'Rival scent · watch from a distance','alarm')
        }
      }
    }
    for(const f of s.foods) if(dist(a,f)<180){
      if(a.rival) f.known=true
      else if(!f.seen){
        f.seen=true
        notify(s,f.name+' found · '+f.kind+(f.heavy?' for two':''))
      }
    }
    if(!a.rival&&a.moving&&a.load&&s.tick%12===0){
      s.trails.push({...point(a),strength:1})
    }
  }
}


// Outnumbered workers break contact and drop their loads. A retreat can
// be canceled, but repeated exposure before resting can be fatal.
function lose(s,a,c,cause){
  c.stats.lost++
  s.ants.splice(s.ants.indexOf(a),1)
  if(a.rival) return
  const survivor=s.ants.find(v=>!v.rival)
  if(!survivor){
    s.over=true
    return notify(s,'Colony lost · '+cause,'alarm')
  }
  if(a.id===s.player){
    s.player=survivor.id
    survivor.auto=false
  }
  notify(s,'Worker lost · '+cause,'alarm')
}

function repel(s,a){
  if(a.cooldown>s.time) return
  a.cooldown=s.time+6
  a.health-=.35
  const f=s.foods[a.source]
  if(f) f[a.rival?'redAlarm':'alarm']=s.time+60
  if(a.health<=0) return lose(s,a,a.rival?s.rival:s,'overwhelmed by rivals')
  if(!a.rival) notify(s,a.load?'Ambush · load dropped, fleeing home':'Outnumbered · retreating to the nest','alarm')
  a.load=null
  surface(s,a,a.rival?s.rival:s.home,'flee','Escaping rivals · rest near home to recover')
}

function encounters(s){
  const outside=s.ants.filter(a=>!a.inside&&(!a.rival||a.visible))
  for(const a of outside){
    if(a.rival||a.cooldown>s.time) continue
    const b=outside.find(v=>v.rival&&v.cooldown<=s.time&&dist(a,v)<45)
    if(!b) continue
    const group=outside.filter(v=>v.cooldown<=s.time&&dist(a,v)<110)
    const defenders=p=>dist(a,p)<180?2:0
    const ours=group.filter(v=>!v.rival).length+defenders(s.home)
    const theirs=group.filter(v=>v.rival).length+defenders(s.rival)
    if(theirs>=ours) repel(s,a)
    if(ours>=theirs) repel(s,b)
  }
}

export function step(s,dt=1/30){
  if(s.over) return
  s.tick++
  s.time+=dt
  const temp=heat(s.time)
  if(s.heat<.4&&temp>=.4) notify(s,'Pavement heating up · the shaded crack stays cool')
  if(s.heat>=.4&&temp<.4) notify(s,'Pavement cooling · direct crossings are quick again')
  s.heat=temp
  for(const a of s.ants){
    const c=a.rival?s.rival:s
    if(a.inside||dist(a,a.rival?c:s.home)<70) a.health=Math.min(1,a.health+dt/25)
    a.moving=false
    a.wait-=dt
    if(a.task==='idle'){
      if(a.auto&&a.wait<=0) auto(s,a,c)
    }else if(a.task==='tunnel') travelTunnel(s,a,dt)
    else if(a.task==='feed'||a.task==='dig'||a.task==='deposit') work(s,a,c,dt)
    else if(a.task==='guard'){
      if(a.wait<=0) reset(a)
    }else travel(s,a,dt)
  }
  grow(s,s,dt)
  grow(s,s.rival,dt)
  if(s.tick%6===0){
    perceive(s)
    encounters(s)
  }
  if(s.tick%30===0){
    for(const f of s.foods) if(f.fades<s.time){
      f.taught=false
      f.line=null
    }
    for(const p of s.trails) p.strength-=1/60
    s.trails=s.trails.filter(p=>p.strength>0)
  }
}
