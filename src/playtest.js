// Consent applies only to this tab until stopped or reloaded. Never attach
// global input listeners. The client forwards game controls and numeric orders.
const key='ants-of-earth.study.1'
let retained,volatile=false
export let study=null
const sec=ms=>Math.round(ms/10)/100

function previous(){
  if(retained)return retained
  try{
    const data=JSON.parse(localStorage.getItem(key))
    if(data?.version===1&&Array.isArray(data.events))return retained=data
  }catch{}
}

export function studyHTML(button){
  const toggle=study?'Stop recording':'Start recording'
  const ready=study||previous()
  return '<details'+(study||volatile?' open':'')+'><summary>Playtest recorder · '+(study?'on':'off')+'</summary>'+
    '<p>Saves solo controls, pauses and colony events here as JSON. No microphone, typed text or uploads. For spoken feedback use the microphone button or Alt+V. Recording stops on reload or when you stop it.</p>'+
    (volatile?'<p>Storage unavailable. Export before closing.</p>':'')+
    '<div class="row">'+(study||!ready?button('study:toggle',toggle):button('study:clear','Erase local recording'))+
    (ready?button('study:export','Export JSON'):'')+'</div></details>'
}

export function studyControl(action,s){
  if(action==='toggle'){
    if(study){
      study.finish(s)
      study=null
    }else if(!previous())study=recorder(s)
  }
  if(action==='clear'&&!study){
    try{localStorage.removeItem(key)}catch{volatile=true;return}
    retained=null
    volatile=false
  }
  if(action==='export'){
    study?.save(s)
    const data=previous()
    if(!data)return
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
    a.download='ants-session.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
}

function recorder(s){
  const data=retained={version:1,events:[]}
  const start=performance.now(),events=data.events
  let saved=-Infinity,activity=start,freeze=start,last=s,delivered,lost,seen,solo,away,noticed,dug,still
  let drive,beyond
  const used=new Set()
  function add(s,kind,fields={}){
    if(events.length>=15000){
      if(events.length===15000)events.push({kind:'limit',tick:s.tick,wall:sec(performance.now()-start)})
      return
    }
    const event={kind,tick:s.tick,wall:sec(performance.now()-start),...fields}
    events.push(event)
    return event
  }
  function save(s){
    data.end={wall:sec(performance.now()-start),tick:s.tick}
    try{localStorage.setItem(key,JSON.stringify(data))}
    catch{volatile=true}
    saved=performance.now()
  }
  function run(s,kind='restart'){
    last=s
    delivered=s.stats.delivered
    lost=s.stats.lost
    seen=!!s.sighting
    activity=performance.now()
    drive=solo=away=noticed=dug=still=beyond=false
    used.clear()
    const mode=['oak','lean','crossing','park','natoma'].includes(s.mode)?s.mode:'oak'
    add(s,kind,{seed:s.seed,mode})
  }
  run(s,'start')
  save(s)
  function input(s,control,fields){
    activity=performance.now()
    const e=add(s,'input',{control,...fields})
    if(e&&!used.has(control)){e.first=true;used.add(control)}
  }
  function notice(s,a,via){
    if(!noticed&&a?.number===2&&!a.rival){
      noticed=true
      add(s,'attention',{via})
    }
  }
  return {
    run,save,
    key(s,k){
      if(/^[wasdxqehztnkcguplrvoijfmb+\- ]$|^(?:tab|escape|enter|shift|backspace|arrowleft|arrowright)$/.test(k))
        input(s,'key.'+(k===' '?'space':k))
    },
    click(s,id){
      // Discard parameters, even if a future button accepts free text.
      const name=id.split(':')[0]
      if(name!=='study'&&/^[a-zA-Z-]{1,32}$/.test(name))input(s,'click.'+name)
    },
    field(s,e){
      input(s,'field.'+e.button,{x:Math.round(e.clientX),y:Math.round(e.clientY)})
    },
    panel(s,name,a){
      add(s,'panel',{name})
      if(name==='inspect')notice(s,a,'inspect')
    },
    command(s,type,o){
      if(type==='switch'||type==='follow')beyond=true
      if(type==='follow')notice(s,s.ants.find(a=>a.id===o.id),'follow')
      if(type==='drive'&&drive&&drive.tick+drive.steps===s.tick&&drive.dx===o.dx&&drive.dy===o.dy){
        drive.steps++
        return
      }
      const args={}
      for(const k of ['x','y','dx','dy','id','helper','east','queue','partner','scentId','repeat']){
        if(Number.isFinite(o[k])||typeof o[k]==='boolean')args[k]=o[k]
      }
      if(Array.isArray(o.points))args.points=o.points.filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p.y)).map(({x,y})=>({x,y}))
      if(/^[a-z]+$/.test(o.role||''))args.role=o.role
      if(/^[a-z]+$/.test(o.plan||''))args.plan=o.plan
      const event=add(s,'command',{type,...args})
      drive=type==='drive'&&event
      if(drive)drive.steps=1
    },
    watch(s){
      if(s!==last)run(s,'visit')
      if(s.stats.delivered>delivered)add(s,'delivery',{total:delivered=s.stats.delivered})
      if(s.stats.lost>lost)add(s,'death',{total:lost=s.stats.lost})
      if(!seen&&s.sighting){seen=true;add(s,'rival')}
      if(!dug&&s.ants.some(a=>!a.rival&&a.task==='dig')){dug=true;add(s,'dig')}
      if(!solo){
        const b=s.ants.find(a=>!a.rival&&a.number===2)
        if(b?.auto&&!b.inside&&b.task==='forage'){solo=true;add(s,'solo')}
      }
      // Only record a fresh outward crossing with a hand-directed worker.
      // Switching to a scout who was already far away is not a departure.
      if(away?.after||s.habitat&&s.habitat!=='home')return
      const a=s.ants.find(a=>a.id===s.player),p=s.foods[0],h=s.home
      if(!a||a.inside||!p){beyond=false;return}
      const x=a.x-h.x,y=a.y-h.y,dx=p.x-h.x,dy=p.y-h.y
      const t=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1)))
      const outside=Math.hypot(x-t*dx,y-t*dy)>180
      if((!away||solo)&&outside&&!beyond&&!a.auto&&['move','drive','forage','shadow'].includes(a.task)){
        add(s,'offLine',{afterSolo:!!solo})
        away={after:!!solo}
      }
      beyond=outside
    },
    frame(s,paused){
      const now=performance.now()
      if(paused&&freeze===null)freeze=now
      if(!paused&&freeze!==null){
        if(now-freeze>=30000)add(s,'pause',{seconds:sec(now-freeze)})
        freeze=null
        activity=now
      }
      if(!paused&&!still&&now-activity>=60000&&!drive){still=true;add(s,'idle')}
      if(drive&&drive.tick+drive.steps<s.tick){drive=null;activity=now}
      if(now-saved>=5000)save(s)
    },
    finish(s){
      if(freeze!==null&&performance.now()-freeze>=30000)add(s,'pause',{seconds:sec(performance.now()-freeze)})
      add(s,'stop')
      save(s)
    }
  }
}
