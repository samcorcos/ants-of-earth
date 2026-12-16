import {fansOut,sweepingGeneral,atGate,knowsSite} from './search.js'
// Experimental recruitment. Known patch locations stay on the shared map.
// Supply counts do not travel by radio. Workers inspect nearby patches,
// remember their own visits and tell the nest on their return.
const names={classic:'Colony map',old:'Old trail',discovery:'Discovery',gate:'Scout reports'}
const close=(a,b,d)=>(a.x-b.x)**2+(a.y-b.y)**2<d*d
const strength=(p,t)=>p.level*2**((p.time-t)/30)
const active=s=>s.recruit&&s.recruit.mode!=='classic'

// Only a worker who saw a last breeding insect can carry the deadline.
// Keep it independent of the rounded count and any later change in stock.
function passRest(note,report){
  if(note?.restUntil!=null)report.restUntil=note.restUntil
  return report
}

export function recruitOrder(s,mode){
  if(!Object.hasOwn(names,mode)||s.over)return 'Choose a foraging strategy'
  if(mode==='classic')delete s.recruit
  else{
    s.recruit??={cells:{},reports:{},memory:{}}
    const r=s.recruit
    if((mode==='gate')!==(r.mode==='gate')){
      // Coarse gate reports and live counts are distinct observations.
      // Switching policy cannot recover amounts that workers never knew.
      delete r.latest
      if(mode==='gate')for(const id in r.reports){
        const n=r.reports[id]
        // Keep real witnesses if the report survived a change of strategy.
        // A newer exact count collected under Old trail has no such proof.
        if(n.estimate)delete n.estimate
        else r.reports[id]=passRest(n,{amount:reportAmount(s.foods[id],n.amount),time:n.time})
      }
      else for(const id in r.reports)r.reports[id].estimate=true
    }
    r.mode=mode
  }
  return names[mode]+(mode==='gate'?' · news spreads at the gate':' · applies to the next trip')
}

// The map belongs to the player. Scout reports encode only a rough
// opportunity. No one sends an exact supply count from across the yard.
const reportAmount=(f,n)=>n===0?0:Math.max(f.heavy?2:1,n>=4?3:1)
// A forager can use her own eyes between scent samples. Stock-driven
// choices must use the same reach as her next inspection.
export const canInspect=(s,a,f)=>!a.inside&&close(a,f,s.recruit?.mode==='gate'?180:96)

// Corroboration and warnings last two scent half-lives from inspection,
// including the trip back. A worker can't confirm her own report.
const fresh=(s,time)=>time!=null&&time<=s.time&&s.time-time<60
function gateReport(s,a,f,n,old){
  const report={amount:reportAmount(f,n.amount),time:n.time,worker:a.number}
  if(f.kind!=='sugar'||!n.amount)return passRest(n,report)
  if(fresh(s,n.redAt))report.redAt=n.redAt
  else if(report.amount>=3&&old?.amount>=3&&!fresh(s,old.redAt)){
    const other=old.worker===a.number?old.peer:old
    if(other?.worker&&other.time>=(f.fell||0)&&fresh(s,other.time))
      report.peer={worker:other.worker,time:other.time}
  }
  return report
}

function canShare(s,a,f,n,old){
  if(!old||old.time<n.time)return true
  // Two arrivals from the same inspection tick count independently.
  // If they disagree about Red, keep the warning.
  return s.recruit.mode==='gate'&&old.time===n.time&&fresh(s,n.time)&&old.worker!==a.number&&
    f.kind==='sugar'&&!fresh(s,old.redAt)&&(fresh(s,n.redAt)||!old.peer&&old.amount>=3&&n.amount>=4)
}

// Only the inspector of this particular witness can preview an undelivered
// warning. The nest and workers choosing jobs still use delivered news.
export function carriedReport(s,a){
  const r=s.recruit
  if(r?.mode!=='gate'||a.rival||a.visiting||atGate(s,a))return
  const notes=r.memory[a.id]
  const left=t=>Math.ceil(60-(s.time-t))+'s'
  let match
  for(const id in notes){
    const n=notes[id],old=r.reports[id],f=s.foods[id]
    if(!f?.seen||!recent(s,f,n)||!canShare(s,a,f,n,old))continue
    if(extraDew(s,f)&&!match){
      const rich=deliveredReport(s,f)?.amount>=3
      if(rich&&n.amount<4)match='She saw fewer than 4 drops. The gate still expects plenty. Return to an entrance to update her sisters.'
      if(!rich&&n.amount>=4)match='She saw at least 4 drops. Return to an entrance to call a hauler.'
    }
    if(!n.amount)continue
    const name=f.name+' #'+(+id+1)
    if(n.restUntil>s.time&&old?.restUntil!==n.restUntil&&!match)
      match='She saw one insect left at '+name+'. Reach an entrance to report a possible hatch.'
    if(f.kind!=='sugar')continue
    const news=gateReport(s,a,f,n,old)
    if(news.redAt!=null&&!fresh(s,old?.redAt))
      return 'She saw Red at '+name+'. Reach either entrance within '+left(news.redAt)+' to warn her sisters.'
    if(a.load==='sugar'&&a.source===f.id&&!fresh(s,old?.time)&&!match)
      match='She carries news of '+name+'. Other workers can hear her report when she reaches either entrance.'
    if(news.peer&&!fresh(s,old?.peer?.time))
      match='She found rich fruit at '+name+'. Reach either entrance within '+left(news.peer.time)+' to confirm #'+news.peer.worker+'’s report.'
  }
  return match
}

// Use only news carried to an entrance. A remote change in stock, Red's
// departure or a new pin on the player's map cannot start a second line.
function gatePlan(s){
  let rich=0,safe=0,pair,warning
  for(const id in s.recruit.reports){
    // A new windfall can reuse an old patch ID. Its previous report
    // cannot count as a safe alternative or corroborate the new crop.
    const r=s.recruit.reports[id],f=s.foods[id]
    if(!r.amount||!f?.seen||f.kind!=='sugar'||!recent(s,f,r))continue
    // A shared alarm already closes this trail to Auto workers. It
    // cannot divert the last tester from a still-accessible fruit.
    if(f.alarm>s.time)continue
    if(fresh(s,r.redAt)){
      if(!warning||warning.r.redAt<r.redAt)warning={id:+id,r}
    }else{
      safe++
      if(r.amount>=3){
        rich++
        if(fresh(s,r.peer?.time))pair={id:+id,r}
      }
    }
  }
  return {rally:rich===1&&pair,avoid:safe>0&&warning,warning}
}

export function gateScout(s,a,surface){
  const r=s.recruit
  if(r?.mode!=='gate'||a.rival||a.visiting||a.load||s.focus>=0)return false
  const notes=r.memory[a.id]||{}
  // A scout may already be heading home when she smells another site.
  // Her newest observations come along, even if the trip ends empty.
  if(!atGate(s,a))for(const id in notes){
    const f=s.foods[id],note=notes[id]
    if(!note.send||!recent(s,f,note))continue
    const gate=s.shaft&&Math.hypot(a.x-s.shaft.x,a.y-s.shaft.y)<Math.hypot(a.x-s.home.x,a.y-s.home.y)?s.shaft:s.home
    surface(s,a,gate,'move','Returning to recruit · '+f.name+' '+(+id+1))
    return true
  }
  // A scent is available even when someone else pinned the patch earlier.
  // Only the scout's own inspections suppress a local search.
  if(!a.inside){
    let near,limit=530
    for(const f of s.foods){
      const d=Math.hypot(a.x-f.x,a.y-f.y)
      if(d>=limit||!f.amount||recent(s,f,notes[f.id]))continue
      near=f
      limit=d
    }
    if(near){
      surface(s,a,near,'scout','Inspecting a nearby scent')
      return true
    }
  }
  return false
}

// During a search leg the worker can smell a nearby windfall before
// reaching her destination. Only her own recent checks suppress a turn.
const turn='Turning toward a sweet scent'
function followFruit(s,a,notes,surface){
  if(s.focus>=0||!sweepingGeneral(a)||a.reason===turn||!fansOut(s,a))return
  let near,limit=530**2
  for(const f of s.foods){
    const d=(a.x-f.x)**2+(a.y-f.y)**2
    if(d>=limit||d<180**2||f.kind!=='sugar'||recent(s,f,notes[f.id])||!f.amount)continue
    near=f
    limit=d
  }
  if(near)surface(s,a,near,'scout',turn)
}

export function sampleTrails(s,surface){
  if(!active(s))return
  const {cells,memory,reports,mode}=s.recruit
  if(s.tick%30===0){
    for(const key in cells)if(s.time-cells[key].time>120)delete cells[key]
    for(const id in memory)if(!s.ants.some(a=>a.id===Number(id)))delete memory[id]
  }
  for(const a of s.ants){
    if(a.rival||a.visiting)continue
    const notes=memory[a.id]??={}
    if(!a.inside){
      for(const f of s.foods){
        if(!f.seen||!canInspect(s,a,f))continue
        const old=notes[f.id]
        const note={amount:f.amount,time:s.time}
        if(f.amount===1&&f.clutch?.at>s.time)note.restUntil=f.clutch.at
        if(mode==='gate'&&f.kind==='sugar'&&f.amount){
          if(s.ants.some(b=>b.rival&&!b.inside&&close(a,b,180)&&close(b,f,180)))note.redAt=s.time
          else if(fresh(s,old?.redAt)&&old.redAt>=(f.fell||0))note.redAt=old.redAt
        }
        if(mode==='gate'&&a.role==='scout'&&a.auto){
          // Bring back a change that starts or stops a standing harvest.
          // Other changes within the same category can wait for the next trip.
          const send=!recent(s,f,old)||old.send||!!old.amount!==!!f.amount||
            extraDew(s,f)&&(old.amount>=4)!==(f.amount>=4)||
            fresh(s,note.redAt)&&!fresh(s,old.redAt)
          if(send)note.send=true
        }
        notes[f.id]=note
      }
      if(surface&&mode==='gate')followFruit(s,a,notes,surface)
      if(a.moving&&a.load&&s.tick%12===0&&s.foods[a.source]){
        const key=a.source+':'+Math.round(a.x/42)+':'+Math.round(a.y/42)
        const prev=cells[key]
        const level=Math.min(6,1+(prev?strength(prev,s.time):0))
        cells[key]={id:a.source,x:a.x,y:a.y,time:s.time,level}
      }
    }
    if(atGate(s,a))for(const id in notes){
      const n=notes[id],old=reports[id],f=s.foods[id]
      if(canShare(s,a,f,n,old)){
        reports[id]=mode==='gate'?gateReport(s,a,f,n,old):n
        if(mode==='gate'&&s.time-n.time<120)s.recruit.latest={id:+id,worker:a.number,time:s.time}
      }
      if(n.send)delete n.send
    }
  }
}

function recent(s,f,n){
  return n&&n.time>=(f.fell||0)&&s.time-n.time<120?n:null
}

export function deliveredReport(s,f){
  if(!active(s)||!f?.seen)return
  return recent(s,f,s.recruit.reports[f.id])
}

// A rich Scout report means at least four drops were seen. Its capacity
// can still be one. Never turn that capacity back into a remote stock count.
export function extraDew(s,f){
  return active(s)&&s.focus<0&&f?.name==='Honeydew'&&
    (s.habitat==='garden'?s.ecology?.rose?.thin:s.mesquite?.thin)
}

export function crowdedDew(s,f,clue){
  return active(s)?!!clue?.rich:f.amount>=4
}

export function dewNews(s,f){
  if(!active(s))return ''
  if(s.focus>=0)return 'Food focus pauses extra collecting.'
  if(!f.perennial&&f.alarm>s.time)return 'A trail alarm pauses extra collecting.'
  if(f.perennial&&s.sugar>=60)return 'Extra collecting pauses at 60 sugar.'
  const note=deliveredReport(s,f)
  if(!note)return 'No recent count at the gate. Check the stem and return to an entrance.'
  if(s.recruit.mode==='gate'&&fresh(s,note.redAt)&&gatePlan(s).avoid)
    return 'Red was spotted. Gate recruits try another trail first.'
  const rich=note.amount>=(s.recruit.mode==='gate'||note.estimate?3:4)
  const age=Math.floor(s.time-note.time)
  return 'Gate report · '+(rich?'4+ drops':'Fewer than 4 drops')+' seen '+age+'s ago. '+
    (rich?'A free hauler may check the stem before scouting.':'Bring back news of 4 drops to call a hauler.')
}

export function gateWarning(s,f){
  if(s.recruit?.mode!=='gate')return
  const report=deliveredReport(s,f)
  if(fresh(s,report?.redAt))return report.worker
}

// Once per job, rather than once per food candidate or movement tick.
export function recruitSense(s,a){
  if(!active(s)||a.rival||!a.auto||s.focus>=0)return
  const {cells,memory,reports,mode}=s.recruit
  const here=atGate(s,a)
  const plan=here&&mode==='gate'&&gatePlan(s)
  const signals=new Map()
  for(const key in cells){
    const p=cells[key],f=s.foods[p.id]
    if(!f?.seen||!recent(s,f,p))continue
    // Reports travel through the nest. Ground marks stay local, even
    // at a gate. Inside, x and y retain the worker's last entrance.
    if(!close(a,p,88))continue
    signals.set(p.id,Math.max(signals.get(p.id)||0,strength(p,s.time)))
  }
  const clues=new Map()
  const shift=s.opening
  for(const f of s.foods){
    if(!f.seen)continue
    // A short haul shift is a direct order for just this carrier. Other
    // sisters keep using their own reports, including warnings.
    if(mode==='gate'&&shift?.active&&shift.id===a.id&&shift.fruit===f.id){
      clues.set(f.id,{amount:1,score:0,why:'Your haul shift · '+f.name+' #'+(f.id+1)})
      continue
    }
    const own=recent(s,f,memory[a.id]?.[f.id])
    const shared=here&&recent(s,f,reports[f.id])
    const note=shared&&(!own||shared.time>own.time)?shared:own
    const local=canInspect(s,a,f)
    const signal=signals.get(f.id)||0
    if(mode==='gate'&&!local&&!note&&!signal&&s.pledge?.source!==f.id){
      // A previously sampled route may be rechecked after its count fades.
      // An unreported map pin does not license a probe.
      if(!knowsSite(s,a,f,here)){
        clues.set(f.id,{amount:0})
        continue
      }
    }
    // A first visit is a probe, even if no one has brought news back.
    // Never send a second probe to unknown stores unless a beetle needs two.
    const amount=local?f.amount:note?.amount??(f.heavy?2:1)
    if(mode==='gate'&&shared&&note===shared&&!local){
      // Extra recruits still need actual pantry demand. A warning alone
      // can't cut off the only reported source of sugar.
      let capacity=amount?(f.heavy?2:1):0
      let why=note.worker?'Recruited by #'+note.worker:'Following a nest report'
      if(amount&&f.kind==='sugar'&&s.pledge?.source!==f.id){
        if(plan.avoid&&fresh(s,note.redAt))capacity=0
        else if(plan.rally?.r===note){
          capacity=3
          why='#'+note.peer.worker+' and #'+note.worker+' agree'
        }else if(plan.avoid)why='Changing trails after #'+plan.avoid.r.worker+' saw Red at fruit #'+(plan.avoid.id+1)
      }
      const clue=passRest(note,{amount:capacity,score:amount>=3?4:1,why:why+' · '+f.name+' #'+(f.id+1)})
      if(f.name==='Honeydew'&&amount>=3)clue.rich=true
      clues.set(f.id,clue)
      continue
    }
    const explore=mode==='discovery'&&!note&&!local
    const score=local?4:mode==='old'?Math.min(14,signal*6):explore?5:Math.min(2,signal)
    const why=local?'Food in reach':explore?'Checking an untested patch':
      signal>=.5?'Checking fresh scent nearby':signal>0?'Checking faint scent nearby':
      !note?(mode==='gate'?'Rechecking an old site':'Checking an untested patch'):note===own?'Remembering my visit':'Following a nest report'
    const clue=passRest(note,{amount,score,why:why+' · '+f.name})
    if(f.name==='Honeydew'&&amount>=(!local&&note?.estimate?3:4))clue.rich=true
    clues.set(f.id,clue)
  }
  return clues
}

function latest(s){
  const {cells,reports}=s.recruit
  if(s.recruit.mode==='gate'){
    const n=s.recruit.latest
    const {rally,warning,avoid}=gatePlan(s)
    if(warning)return '#'+warning.r.worker+' saw Red at fruit #'+(warning.id+1)+' '+Math.floor(s.time-warning.r.redAt)+'s ago. '+
      (avoid?'Recruits try another trail first.':'No safer fruit reported. One tester can still go. A Guard can escort carriers.')
    if(rally)return '#'+rally.r.peer.worker+' and #'+rally.r.worker+' agree on fruit #'+(rally.id+1)+
      '. No other rich fruit reported. Up to three can go for '+Math.ceil(60-(s.time-rally.r.peer.time))+'s if sugar is needed.'
    const scout=s.ants.find(a=>a.auto&&a.role==='scout'&&a.task==='move'&&!atGate(s,a)&&a.reason?.startsWith('Returning to recruit'))
    if(scout)return 'Worker '+scout.number+' · '+scout.reason+'. Watch who leaves when she gets back.'
    const checking=s.ants.find(a=>!a.rival&&!a.visiting&&a.auto&&a.task==='scout'&&a.reason===turn)
    if(checking)return 'Worker '+checking.number+' is checking a sweet scent. She must inspect it and return before the nest hears her report.'
    if(!n||!s.foods[n.id].seen||reports[n.id]?.time<(s.foods[n.id].fell||0))return 'Find food and return to an entrance. You can also assign a Scout in Workers.'
    const report=reports[n.id],f=s.foods[n.id]
    return 'Worker '+n.worker+' reported '+f.name+' '+(n.id+1)+' · '+(s.time-report.time>=120?'old news':!report.amount?'empty':report.amount>=3?'rich':'a little')+' · '+Math.floor(s.time-n.time)+'s ago.'
  }
  let peak=0,source,mark
  for(const key in cells){
    const p=cells[key],f=s.foods[p.id]
    if(!f?.seen||!atGate(s,p)||!recent(s,f,p))continue
    const level=strength(p,s.time)
    if(level>peak){peak=level;source=f;mark=p}
  }
  if(!source)return 'Bring a load home to teach the first trail.'
  const report=recent(s,source,reports[source.id])
  const line=source.name+' '+(source.id+1)+' · '+(peak>=2?'strong':peak>=.5?'fresh':'fading')+' scent'+
    (s.shaft?' by the '+(close(mark,s.shaft,88)?'east shaft':'main entrance'):'')
  if(!report)return line+' · awaiting a report.'
  const ago=Math.floor(s.time-report.time)
  // Orders already lists the productive sites. Only the player can compare
  // this live list with an older report. The worker reads the report alone.
  const heard='Workers reported '+(report.estimate?(!report.amount?'empty':report.amount>=3?'a rich patch':'a small find'):report.amount+' left')+' '+ago+'s ago.'
  const caution=!source.amount&&report.amount?' The patch is now empty. Try Discovery.':
    source.amount&&report.amount<3?' Try Discovery before the patch runs dry.':''
  return line+'. '+heard+caution
}

export function recruitHTML(s){
  const mode=s.recruit?.mode||'classic'
  const consequences={
    classic:'Use known stocks to fill pantry gaps.',
    old:'Follow strong scents, even on exhausted trails.',
    discovery:'Test new patches before following strong trails.',
    gate:'With Fan out, searching generalists can turn toward sweet scents mid-trip.'
  }
  const choice=Object.entries(names).map(([id,name])=>'<button data-act="recruit:'+id+'"'+
    (mode===id?' class="active" aria-pressed="true"':' aria-pressed="false"')+'>'+name+'<span class="detail">'+consequences[id]+'</span></button>').join('')
  const detail=mode==='gate'?'One tester, two for a beetle. Two reports in 60s can recruit three to the only rich fruit. A sighting of Red favors another trail. Reports fade after 2 min.':
    mode==='classic'?'Free carriers respond on their next trip.':
    mode==='old'?'Sisters favor strong trails. Scent halves every 30s and can outlast food.':
    'Free carriers probe untested patches, even when another trail smells stronger.'
  return '<details'+(active(s)?' open':'')+'><summary>Recruitment · '+names[mode]+'</summary><div class="policyChoices">'+choice+
    '</div><p>'+detail+(active(s)?'<br>'+latest(s)+(s.focus>=0?' Send colony overrides recruitment. Restore balance to resume.':' Recruits choose on their next trip.'):'')+'</p></details>'
}

export function drawRecruit(ctx,s,zoom){
  if(!active(s))return
  ctx.save()
  const cells=s.recruit.cells
  for(const key in cells){
    const p=cells[key],f=s.foods[p.id]
    if(!f?.seen||!recent(s,f,p))continue
    const level=strength(p,s.time)
    ctx.globalAlpha=Math.min(.85,.45*level)
    ctx.beginPath()
    ctx.arc(p.x,p.y,(2+Math.min(4,level))/zoom,0,2*Math.PI)
    ctx.fillStyle=f.kind==='sugar'?'#ffe37b':'#ff9671'
    ctx.fill()
  }
  ctx.restore()
}
