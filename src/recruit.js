// Experimental recruitment. Known patch locations stay on the shared map.
// Supply counts do not travel by radio. Workers inspect nearby patches,
// remember their own visits and tell the nest on their return.
const names={classic:'Colony map',old:'Old trail',discovery:'Discovery'}
const close=(a,b,d)=>(a.x-b.x)**2+(a.y-b.y)**2<d*d
const atGate=(s,a)=>a.inside||close(a,s.home,88)||s.shaft&&close(a,s.shaft,88)
const strength=(p,t)=>p.level*2**((p.time-t)/30)
const active=s=>s.recruit&&s.recruit.mode!=='classic'

export function recruitOrder(s,mode){
  if(!Object.hasOwn(names,mode)||s.over)return 'Choose a foraging strategy'
  if(mode==='classic')delete s.recruit
  else{
    s.recruit??={cells:{},reports:{},memory:{}}
    s.recruit.mode=mode
  }
  return names[mode]+' · applies to the next trip'
}

export function sampleTrails(s){
  if(!active(s))return
  const {cells,memory,reports}=s.recruit
  if(s.tick%30===0){
    for(const key in cells)if(s.time-cells[key].time>120)delete cells[key]
    for(const id in memory)if(!s.ants.some(a=>a.id===Number(id)))delete memory[id]
  }
  for(const a of s.ants){
    if(a.rival||a.visiting)continue
    const notes=memory[a.id]??={}
    if(!a.inside){
      for(const f of s.foods){
        if(!f.seen||!close(a,f,96))continue
        notes[f.id]={amount:f.amount,time:s.time}
      }
      if(a.moving&&a.load&&s.tick%12===0&&s.foods[a.source]){
        const key=a.source+':'+Math.round(a.x/42)+':'+Math.round(a.y/42)
        const prev=cells[key]
        const level=Math.min(6,1+(prev?strength(prev,s.time):0))
        cells[key]={id:a.source,x:a.x,y:a.y,time:s.time,level}
      }
    }
    if(atGate(s,a))for(const id in notes){
      if(!reports[id]||reports[id].time<notes[id].time)reports[id]=notes[id]
    }
  }
}

function recent(s,f,n){
  return n&&n.time>=(f.fell||0)&&s.time-n.time<120?n:null
}

// Once per job, rather than once per food candidate or movement tick.
export function recruitSense(s,a){
  if(!active(s)||a.rival||!a.auto||s.focus>=0)return
  const {cells,memory,reports,mode}=s.recruit
  const here=atGate(s,a)
  const signals=new Map()
  for(const key in cells){
    const p=cells[key],f=s.foods[p.id]
    if(!f?.seen||!recent(s,f,p))continue
    if(!(here?atGate(s,p):close(a,p,88)))continue
    signals.set(p.id,Math.max(signals.get(p.id)||0,strength(p,s.time)))
  }
  const clues=new Map()
  for(const f of s.foods){
    if(!f.seen)continue
    const own=recent(s,f,memory[a.id]?.[f.id])
    const shared=here&&recent(s,f,reports[f.id])
    const note=shared&&(!own||shared.time>own.time)?shared:own
    const local=!a.inside&&close(a,f,96)
    const signal=signals.get(f.id)||0
    // A first visit is a probe, even if no one has brought news back.
    // Never send a second probe to unknown stores unless a beetle needs two.
    const amount=local?f.amount:note?.amount??(f.heavy?2:1)
    const explore=mode==='discovery'&&!note&&!local
    const score=local?4:mode==='old'?Math.min(14,signal*6):explore?5:Math.min(2,signal)
    const why=local?'Food in reach':explore?'Checking an untested patch':
      signal>=.5?'Following fresh scent':signal>0?'Checking a fading trail':
      !note?'Checking an untested patch':note===own?'Remembering my visit':'Following a nest report'
    clues.set(f.id,{amount,score,why:why+' · '+f.name})
  }
  return clues
}

function latest(s){
  const {cells,reports}=s.recruit
  let peak=0,source
  for(const key in cells){
    const p=cells[key],f=s.foods[p.id]
    if(!f?.seen||!atGate(s,p)||!recent(s,f,p))continue
    const level=strength(p,s.time)
    if(level>peak){peak=level;source=f}
  }
  if(!source)return 'Bring a load home to teach the first trail.'
  const report=recent(s,source,reports[source.id])
  const line=source.name+' '+(source.id+1)+' · '+(peak>=2?'strong':peak>=.5?'fresh':'fading')+' scent'
  if(!report)return line+' · awaiting a report.'
  const ago=Math.floor(s.time-report.time)
  // Orders already lists the productive sites. Only the player can compare
  // this live list with an older report. The worker reads the report alone.
  const heard='Workers reported '+report.amount+' left '+ago+'s ago.'
  const caution=!source.amount&&report.amount?' The patch is now empty. Try Discovery.':
    source.amount&&report.amount<3?' Try Discovery before the patch runs dry.':''
  return line+'. '+heard+caution
}

export function recruitHTML(s){
  const mode=s.recruit?.mode||'classic'
  const choice=Object.entries(names).map(([id,name])=>'<button data-act="recruit:'+id+'"'+
    (mode===id?' class="active" aria-pressed="true"':' aria-pressed="false"')+'>'+name+'</button>').join('')
  const detail=mode==='classic'?'Colony map uses current stocks. Old trail follows scent. Discovery checks untested patches.':
    mode==='old'?'Sisters favor strong trails. Scent halves every 30s and can outlast food.':
    'Free carriers probe untested patches, even when another trail smells stronger.'
  return '<details'+(active(s)?' open':'')+'><summary>Recruitment · '+names[mode]+'</summary><div class="row">'+choice+
    '</div><p>'+detail+(active(s)?'<br>'+latest(s)+(s.focus>=0?' Focus overrides recruitment. Choose Balance to resume.':' Changes apply next trip.'):'')+'</p></details>'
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
