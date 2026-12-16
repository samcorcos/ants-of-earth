// A scout estimates when supplies run short from her last visit to the
// entrance. Outside, she can smell food but cannot read another ant's map.
import {dist,point} from './terrain.js'
import {nearFruit,lowBank,escortLimit} from './red-gate.js'
import {workerSeconds} from './economy.js'

const experienced=(s,r)=>s.mode==='oak'&&s.habitat&&r.stats.delivered-(r.previousDeliveries||0)>=40

export function briefScout(s,a){
  const r=s.rival
  if(!experienced(s,r)||r.moved||r.deferred)return
  const crew=Math.max(1,r.capacity-r.brood.length)
  a.scarceAt=s.time+(r.sugar-5)*workerSeconds/crew
}

function seek(s,a,surface){
  if(!(a.scarceAt<=s.time)||a.inside||a.load||a.task!=='scout'||a.cooldown>s.time||
    a.lastProbe>s.time-45)return
  let source,best=530
  for(const f of s.foods){
    if(f.kind!=='sugar')continue
    const d=dist(a,f)
    if(d>=best||!f.amount)continue
    const seen=a.reports?.[f.id]
    if(seen?.avoid>s.time||seen?.guarded>s.time)continue
    if(s.ants.some(b=>b!==a&&b.rival&&!b.inside&&b.source===f.id&&b.task==='forage'&&dist(a,b)<235))continue
    source=f
    best=d
  }
  if(!source)return
  a.source=source.id
  a.lastProbe=s.time
  s.rival.diversions=(s.rival.diversions||0)+1
  surface(s,a,source,'forage','Following a sweet scent')
}

// Called after a real deposit. The count is what this ant saw near the
// fruit. Competitors could have stripped the patch since she left it.
export function proposeMove(s,a){
  const r=s.rival
  if(!experienced(s,r)||a.load!=='sugar'||a.visiting||
    r.sugar>6||r.exodus||r.moved||r.deferred||r.outgoing||s.reclaim||s.climate?.closed||
    r.brood.length>1||!(a.reports?.[a.source]?.amount>=20))return
  const f=s.foods[a.source]
  // Even an unobstructed journey would take forty seconds at normal
  // scouting and loaded paces. A shorter commute is worth keeping.
  const commute=dist(f,r)*(1/70+1/53)
  if(commute<40||dist(f,s.home)<650)return
  const goal=nearFruit(s,f)
  if(s.habitat==='creek'&&lowBank(goal))return
  r.exodus={guide:a.id,food:f.id,at:s.time,goal}
  a.wait=.25
}

function turnBack(s,party,surface,notify){
  const r=s.rival,m=r.exodus
  if(party.some(b=>b.visible&&!b.inside))notify(s,'Red turned back · the old entrance still stands')
  for(const b of party){
    b.auto=true
    delete b.emigrating
    if(b.task!=='flee')surface(s,b,r,'flee','Retreating to the old entrance')
  }
  r.deferred={at:s.time,food:m.food}
  delete r.exodus
}

function escort(s,surface,notify){
  const r=s.rival,m=r.exodus,team=s.ants.filter(b=>b.rival&&!b.visiting)
  if(!m.ids){
    const guide=team.find(b=>b.id===m.guide)
    if(!guide||!guide.inside||guide.load||guide.task!=='idle'){delete r.exodus;return}
    const party=[guide]
    if(r.brood.length){
      const nurse=team.find(b=>b!==guide&&b.inside&&b.task==='idle'&&!b.load)
      if(!nurse){delete r.exodus;return}
      party.push(nurse)
    }
    m.ids=party.map(b=>b.id)
    for(const b of party){
      b.emigrating=b===guide?'queen':'brood'
      b.auto=false
      surface(s,b,m.goal,'move','Escorting the queen to a fresh food supply')
    }
  }
  const party=team.filter(b=>m.ids.includes(b.id))
  if(party.length!==m.ids.length||s.time>m.at+escortLimit||r.brood.length>=party.length||
    r.outgoing||party.some(b=>b.task==='flee'||b.cooldown>s.time)){
    return turnBack(s,party,surface,notify)
  }
  // A flood can push the queen toward a stale report. Only the guide
  // can find out that the fruit is gone, once she can smell the patch.
  if(s.habitat==='creek'){
    const guide=party.find(a=>a.id===m.guide),seen=guide?.reports?.[m.food]
    if(seen?.at>m.at&&!seen.amount&&!guide.inside&&dist(guide,s.foods[m.food])<180)
      return turnBack(s,party,surface,notify)
  }
  if(party.some(b=>b.inside||dist(b,m.goal)>12))return
  m.dig??=s.time
  if(s.time-m.dig<32)return
  // Every remaining resident must come up through the original tunnel.
  // Loaded workers keep their load. Anyone returning to the old door will
  // have to walk to the new entrance before descending to the pantry.
  const inside=team.filter(b=>b.inside)
  for(const b of inside)if(b.task!=='tunnel'||b.job!=='exit')
    surface(s,b,m.goal,'move','Leaving the old nest')
  if(inside.length)return
  for(const b of party){b.auto=true;delete b.emigrating}
  r.moved={at:s.time,food:m.food,old:point(r),guide:m.guide}
  r.protein=0
  r.sugar=Math.min(2,r.sugar)
  Object.assign(r,m.goal)
  r.seen=s.ants.some(b=>!b.rival&&!b.inside&&dist(b,r)<210)
  if(r.seen)notify(s,'Red moved to the fruit · their new entrance protects it','alarm')
  else if(party.some(b=>b.id===m.guide&&b.visible&&!b.inside))
    notify(s,'The Red queen went underground · scout closer to mark the entrance','alarm')
  delete r.exodus
}

export function migrationSense(s,surface,notify){
  const r=s.rival
  if(r.exodus)escort(s,surface,notify)
  if(!experienced(s,r)||r.moved||r.deferred||r.outgoing||
    r.quietUntil||s.reclaim||s.climate?.closed)return
  for(const a of s.ants)if(a.rival&&!a.visiting)seek(s,a,surface)
}

export function queenEscort(s){
  if(!s.rival.exodus)return
  return s.ants.find(b=>b.emigrating==='queen'&&!b.inside&&b.visible)
}

export function moveHint(s){
  const guide=queenEscort(s)
  if(!guide)return
  const m=s.rival.exodus
  const flood=s.habitat==='creek'&&s.ecology?.phase==='Flood'
  const title=m.dig?'Red is digging · '+Math.max(1,Math.ceil(32-s.time+m.dig))+'s':
    flood?'Flood · Red queen on the move':'Red queen on the move'
  const a=s.ants.find(b=>b.id===s.player)
  const shadow=a&&!a.inside&&!a.load&&dist(a,guide)<380
  return [title,(shadow?'Shadow the escort or choose':'Choose')+' Intercept in Orders → Field party. If Red settles, the entrance protects nearby food.']
}

// The queen travels with her guide. She is part of the colony, never an
// extra worker in the encounter count. Only show her within normal sight.
export function drawExodus(ctx,s,a,drawAnt){
  if(a.emigrating==='queen'){
    const x=a.x-47*Math.cos(a.angle),y=a.y-47*Math.sin(a.angle)
    drawAnt(ctx,{x,y,angle:a.angle,id:-77,rival:true,queen:true,moving:a.moving},s.time)
  }else if(s.rival.brood.length){
    ctx.save()
    ctx.translate(a.x,a.y)
    ctx.rotate(a.angle)
    ctx.beginPath()
    ctx.ellipse(24,0,10,4,0,0,Math.PI*2)
    ctx.fillStyle='#ffefc9'
    ctx.fill()
    ctx.restore()
  }
}
