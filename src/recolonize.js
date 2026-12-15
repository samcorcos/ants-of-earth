// Regional budding. A queen crosses with two existing workers. Expansion
// spends a real surplus in a neighboring Red colony and risks both escorts.
// No local discoveries cross the regional boundary.
import {links} from './supply.js'
import {ageInfo} from './cohorts.js'
import {point,passable,dist,route} from './terrain.js'
import {worker} from './sim.js'
import {groupOrder} from './groups.js'

const live=n=>n?.sim&&!n.sim.over&&(n.owner==='us'||n.owner==='kin')
const residents=s=>s.ants.filter(b=>b.rival&&!b.visiting)
const absent=s=>!residents(s).length&&!s.rival.brood.some(b=>b.stage==='pupa')
const adjacent=(src,dst)=>links.some(pair=>pair.includes(src)&&pair.includes(dst))
const peace=600,retry=900,journey=75

function clearNest(s){
  const r=s.rival
  Object.assign(r,{sugar:0,protein:0,brood:[],larvae:0,pupae:0,energy:0,lay:0,hungry:0,focus:-1})
  delete r.intel
  delete r.exodus
  delete r.moved
  delete r.deferred
  delete r.diversions
  r.previousDeliveries=r.stats.delivered
  for(const f of s.foods){
    f.known=false
    delete f.redAlarm
  }
}

function party(s){
  const r=s.rival
  if(r.sugar<10||r.protein<4||r.hungry||r.nextBud>s.time||s.climate?.closed)return
  const team=residents(s)
  if(team.length<6)return
  const ready=team.filter(a=>a.auto&&!a.load&&a.task==='idle'&&a.health===1&&a.cooldown<=s.time&&
    (a.inside||dist(a,r)<80)&&ageInfo(s,a).early>240)
  if(ready.length>=2)return ready.slice(0,2)
}

function depart(w,from,to,escorts,log){
  const src=from.sim,s=to.sim
  src.rival.sugar-=6
  src.rival.protein-=2
  src.rival.nextBud=src.time+retry
  src.ants=src.ants.filter(a=>!escorts.includes(a))
  const north=(s.seed&1)===0
  const crossing=passable(s,{x:1780,y:north?940:1510})
  const source=src.rival.seen||src.contact?from.name:'a nearby nest'
  s.reclaim={source,crossing,north,eta:s.time+journey,escorts:escorts.map(a=>({
    career:a.career,age:src.time-(a.career?.born??src.time)
  }))}
  log(w,'Red scouts from '+source+' · rally at the crossing in '+to.name+' · '+journey+'s to arrival',to.id)
}

function arrive(s,t){
  t.ids=[]
  for(const [i,b] of t.escorts.entries()){
    const a=worker(s,true)
    const start=passable(s,{x:t.crossing.x-60+i*24,y:t.north?220:2090})
    const target=point(s.rival)
    const path=route(s,start,t.crossing).concat(route(s,t.crossing,target))
    Object.assign(a,start,{career:{...b.career,born:t.eta-b.age-journey},visiting:true,
      auto:false,task:'move',path,target,reason:'Escorting a founding queen'})
    delete a.reports
    delete a.raidMate
    t.ids.push(a.id)
  }
  delete t.escorts
}

function finish(w,n,t,settlers,log){
  const s=n.sim,r=s.rival
  if(s.group?.blockade)groupOrder(s,'dismiss')
  s.ants=s.ants.filter(b=>!t.ids.includes(b.id)||settlers.includes(b))
  delete s.reclaim
  if(!settlers.length){
    r.quietUntil=s.time+retry
    return log(w,'Red founding party scattered · '+n.name+' has at least 15 minutes of peace from local Red',n.id)
  }
  clearNest(s)
  delete r.quietUntil
  // The journey consumes two sugar and one protein. Each arriving worker
  // carries two sugar. The queen brings one brood meal.
  r.sugar=2*settlers.length
  r.protein=1
  for(const a of settlers){
    delete a.visiting
    Object.assign(a,{auto:true,task:'idle',path:[],target:null,wait:0,reason:'Exploring a new range'})
  }
  log(w,'Red settled the old entrance at '+n.name+' · their scouts need fresh food trails',n.id)
}

function progress(w,n,log){
  const s=n.sim,t=s.reclaim
  if(t.pending){
    if(s.group)delete t.pending
    else muster(s,t)
  }
  if(s.time+1e-6<t.eta)return
  if(!t.ids)arrive(s,t)
  const intact=s.ants.filter(a=>t.ids.includes(a.id)&&a.health===1&&a.task!=='flee'&&!a.scattered)
  for(const a of s.ants)if(t.ids.includes(a.id)&&!intact.includes(a))a.scattered=true
  const home=intact.filter(a=>dist(a,s.rival)<24)
  if(intact.length===home.length||s.time>=t.eta+70)finish(w,n,t,home,log)
}

export function recolonize(w,log){
  if(w.time<(w.climateStart??4500))return
  const sites=w.nodes.filter(live)
  for(const n of sites){
    const s=n.sim,r=s.rival
    if(s.reclaim){progress(w,n,log);continue}
    if(absent(s)&&r.quietUntil==null){
      clearNest(s)
      r.quietUntil=s.time+peace
      if(r.seen||s.contact)log(w,'Red trails faded at '+n.name+' · the old entrance is vacant',n.id)
    }
  }
  if(sites.some(n=>n.sim.reclaim))return
  for(const n of sites){
    const s=n.sim,r=s.rival
    if(r.quietUntil==null||r.quietUntil>s.time||s.climate?.closed||!absent(s))continue
    for(const from of sites){
      if(from===n||!adjacent(from.id,n.id))continue
      const team=party(from.sim)
      if(team)return depart(w,from,n,team,log)
    }
  }
}

function muster(s,t){
  // Wait for carriers to unload before assembling the crossing party. No
  // sugar, loads or specialist roles are silently discarded by this order.
  const size=s.groupSize||4
  const free=s.ants.filter(a=>!a.rival&&a.id!==s.player&&a.auto&&!a.haul&&!a.load&&!a.errand&&
    a.role!=='nurse'&&a.health>.4&&a.cooldown<=s.time&&['idle','scout','escort','forage','guard'].includes(a.task))
  if(free.length<(t.eta-s.time>50?size:Math.min(size,2)))return 'Waiting for free sisters to unload'
  const old=s.groupSize
  s.groupSize=size
  const result=groupOrder(s,'rally')
  if(old)s.groupSize=old
  else delete s.groupSize
  if(!s.group||s.group.mode!=='rally')return result
  s.group.anchor=point(t.crossing)
  s.group.blockade=true
  delete t.pending
  return s.group.members.length+' heading to the crossing'
}

export function blockade(s){
  const t=s.reclaim
  if(!t)return 'No Red founding party here'
  if(s.group?.blockade)return 'Sisters already holding the crossing'
  if(t.pending){delete t.pending;return 'Rally canceled'}
  if(s.group)groupOrder(s,'dismiss')
  t.pending=true
  return muster(s,t)
}

export function reclaimHTML(w,n){
  const s=n?.sim,t=s?.reclaim
  if(!live(n))return ''
  if(!t){
    if(s.rival.quietUntil==null||(!s.rival.seen&&!s.contact))return ''
    const wait=Math.ceil((s.rival.quietUntil-s.time)/60)
    return '<p>Red entrance vacant. '+(wait>0?'About '+wait+' min until a new founding attempt is possible.':'A nearby Red colony could send a queen if it can spare two workers.')+'</p>'
  }
  const eta=Math.max(0,Math.ceil(t.eta-s.time))
  return '<h2>Red queen · '+n.name+'</h2><p>Two escorts from '+t.source+
    (eta?' approach in '+eta+'s.':' are crossing now.')+
    ' Drive both back to keep the old entrance empty. Your party returns when the crossing ends.</p>'+
    (n.owner==='us'?'<button data-act="blockade:'+n.id+'" class="primary" '+(s.group?.blockade?'disabled':'')+'>'+
      (s.group?.blockade?'Holding the crossing':t.pending?'Cancel rally · waiting for workers':'Rally at the crossing · up to '+(s.groupSize||4))+'</button>':'')
}

export function drawReclaim(ctx,s,zoom){
  const t=s.reclaim
  if(!t)return
  ctx.save()
  ctx.translate(t.crossing.x,t.crossing.y)
  ctx.strokeStyle='#ffa57c'
  ctx.lineWidth=3/zoom
  ctx.setLineDash([9/zoom,5/zoom])
  ctx.beginPath()
  ctx.arc(0,0,54,0,2*Math.PI)
  ctx.stroke()
  // Put the countdown below the party's outer ring, clear of the pause banner.
  ctx.translate(0,116)
  ctx.scale(1/zoom,1/zoom)
  ctx.setLineDash([])
  ctx.fillStyle='#301911f5'
  ctx.beginPath()
  ctx.roundRect(-72,0,144,25,12)
  ctx.fill()
  ctx.strokeStyle='#fb997a87'
  ctx.lineWidth=1
  ctx.stroke()
  ctx.textAlign='center'
  ctx.fillStyle='#ffbd91'
  ctx.font='bold 12px sans-serif'
  const eta=Math.max(0,Math.ceil(t.eta-s.time))
  ctx.fillText('Red crossing'+(eta?' · '+eta+'s':''),0,17)
  ctx.restore()
}
