// Display only. Orders contain an intended road, never a destination time,
// worker position, number of recruits, price or previous success.
const outward={root:[0,4,5,6],moss:[0,1,2,3,6]}
const label=road=>road==='moss'?'Moss':'Root'
const homeSeconds=road=>road==='moss'?12:9

export function liveRoad(d){
  const f=d.freight,r=f?.run
  if(r?.phase==='retreat')return outward[r.from===4||r.from===5?'root':'moss']
  const road=r?.phase==='home'?r.back:r?.out??f?.auto?.out??f?.last?.out
  return outward[road]??[0]
}
export function carrierChoice(r,id){
  if(!r)return id===1?'moss':id===4?'root':null
  if(!r.drop&&['out','stores'].includes(r.phase))return id===3?'moss':id===5?'root':null
}
export function carrierKey(r,key){
  const up=['w','arrowup'].includes(key.toLowerCase())
  const down=['s','arrowdown'].includes(key.toLowerCase())
  return up?(r?3:1):down?(r?5:4):undefined
}
export function carrierPanel(content,s,n,view,esc){
  const d=n.detour,f=d.freight,r=f?.run
  const side=content.querySelector('.ff-live')
  const cool=d.readyAt-s.tick
  const price=cool>0?'Relief ready in '+cool+'s.':n.guard<2?'Keep a guard at the nest. Two required.':s.me.stock<8?'Need eight stock.':''
  const phase=r?.phase, at=r&&d.points[r.to].name
  const stores=phase==='stores',choose=!r||(!r.drop&&['out','stores'].includes(phase))
  const action=r?'return':'leave'
  const pending=s.routes.filter(a=>a.to===n.id&&!a.outpost&&['claim','raid','watch'].includes(a.type)&&!a.cut)
  const hostile=pending.filter(a=>a.type!=='watch').sort((a,b)=>a.arrival-b.arrival)
  const danger=pending.filter(a=>a.type==='watch').sort((a,b)=>a.arrival-b.arrival)[0]
  const cargo=s.routes.find(a=>a.type==='trade'&&a.from===n.id&&!a.broken&&a.owner===s.me.id)
  const attacks=hostile.length?'<p class="f-caution">'+hostile.length+' incoming · first '+esc(hostile[0].type)+' in '+(hostile[0].arrival-s.tick)+'s. Ties go to the attacker.</p>':''
  const alert=d.rootClosedUntil>s.tick?'Scout on Root for up to '+(d.rootClosedUntil-s.tick)+'s.':
    danger?'Scout approaching in '+(danger.arrival-s.tick)+'s.':''
  const until=r?.end-s.tick
  const away=phase==='out'?until+2*(outward[r.out].length-1-outward[r.out].indexOf(r.to)):0
  const remaining=phase==='home'?until+3*outward[r.back].indexOf(r.to):0
  const crossing=!r?4:choose?away+6:phase==='home'&&r.back==='root'&&r.to>3?until+(r.to===5?3:0):null
  const atRisk=crossing!==null&&(d.rootClosedUntil>s.tick+crossing||danger&&danger.arrival<=s.tick+crossing)
  const caution=alert?'<p class="f-caution">'+alert+(crossing===null?'':
    ' Root '+(r?'return':'outbound')+' crosses in '+crossing+'s.'+(atRisk?' Risk of interception.'+(r?' A lost load can leave 3 stock for a rival by the seeds.':''):''))+'</p>':''
  const light=phase==='home'?until+outward[r.back].indexOf(r.to):null
  const same=f?.auto&&f.last?.out===f.auto.out&&f.last?.back===f.auto.back
  const subtitle=!r?'Lead a supply run':stores?'Waiting at Stores':r.drop||phase==='retreat'?'Dropping the load':
    phase==='home'?'Home in '+remaining+'s':'Stores in '+away+'s'
  const steering=!r?'Choose an outward trail. Pick a separate road home on the way or at Stores.':
    stores?'Choose the way home in '+until+'s or lose the load.':
    phase==='out'&&!r.drop?(r.back?'Home via '+label(r.back)+'. Change before Stores.':'Which way home? Choose now or wait at Stores.'):
    'Heading to '+at+' · '+until+'s'
  for(const point of d.points){
    const button=view.stage.querySelector('[data-front="scout:'+point.id+'"]')
    const road=carrierChoice(r,point.id)
    button.disabled=!road||!r&&!!price
    button.classList.toggle('ff-visited',liveRoad(d).includes(point.id))
    button.classList.toggle('ff-here',point.id===(r?.from??0))
    button.setAttribute('aria-current',String(point.id===(r?.from??0)))
  }
  const route=road=>{
    const seconds=r?away+homeSeconds(road):road==='root'?6:8
    return '<button class="f-primary" data-front="carrier:'+action+':'+road+'" '+(!r&&price?'disabled':'')+'>'+
      (r?'Home via ':'Out via ')+label(road)+' · '+seconds+'s</button>'
  }
  content.querySelector('.ff-instructions').textContent=choose?steering+' Use the lit markers, W or S.':steering
  side.innerHTML='<div class="ff-totals"><b>'+n.guard+(n.guard===1?' guard':' guards')+'</b><b>'+s.me.stock+' stock</b></div>'+
    '<h2>'+subtitle+'</h2>'+attacks+caution+
    (r?'<p>'+steering+'</p>':(f?.report?'<p>'+esc(f.report)+'</p>':'')+
    '<p>Send one guard and 8 stock. Bring up to 8 more guards home. Quick relief shares the 75s recovery.</p>')+
    (!r&&f?.auto&&(n.guard<2||s.me.stock<20)?'<p class="f-caution">'+(n.guard<2?'Two guards needed to repeat.':'Carriers wait for 20 stock.')+'</p>':'')+
    (!r&&price?'<p class="f-caution">'+price+'</p>':'')+
    (r?.load?'<p>Carrying relief for '+r.load+' guards.</p>':d.bonusUntil>s.tick?'<p>Trade supplies a ninth guard if you reach Stores in under '+(d.bonusUntil-s.tick)+'s.</p>':
    cargo?'<p>Trade due in '+(cargo.arrival-s.tick)+'s. A delivery by pickup adds one guard.</p>':'')+
    '<div class="ff-buttons">'+(choose&&(r||!price)?route('root')+route('moss'):'')+
    (r&&!r.drop&&phase!=='retreat'?'<button data-front="carrier:drop">Drop 8 stock · '+(light?'home in '+light+'s':'run light')+'</button>':'')+
    (!r&&f?.last&&!same?'<button data-front="carrier:teach">Teach '+label(f.last.out)+' out → '+label(f.last.back)+' home</button>':'')+
    (f?.auto?'<button data-front="carrier:stop">Stop repeats</button>':'')+'</div>'+
    (f?.auto?'<p>Repeating '+label(f.auto.out)+' → '+label(f.auto.back)+' at harvest with 2–6 guards and 20 stock.</p>':'')+
    '<div class="ff-body"><p>Scouts between Pebbles and Root take the worker and cargo, even on a tie. Moss stays open.</p>'+
    '<p>Drop the load to run home after this leg. A trade from here in the 90s before pickup adds one guard.</p></div>'
}
