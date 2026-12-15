// A local yield rule, evaluated against one snapshot before ants move.
// Only diagnostics persist. When a leader changes
// direction, enters the nest or flees, the next tick reflects her absence.
const radius=25
const near=(a,p,d)=>p&&(a.x-p.x)**2+(a.y-p.y)**2<d*d
const hauling=a=>!a.inside&&!a.visiting&&(a.task==='forage'||a.task==='relay'||a.task==='home'&&a.load)
const entrance=(s,a)=>a.rival?near(a,s.rival,88)?'Red entrance':null:
  near(a,s.home,88)?'Nest entrance':near(a,s.shaft,88)?'East shaft':null

export function prepareTraffic(s,dt=1/30){
  let slowed=0,delay=0,worst
  if(s.queue)s.queue.active=0
  let workers,ours=0,reds=0
  for(const a of s.ants){
    if(a.traffic)delete a.traffic
    if(!hauling(a))continue
    workers??=[]
    workers.push(a)
    if(a.rival)reds++
    else ours++
  }
  // Yielding needs three neighbors from the same colony. Two pairs
  // walking past each other cannot trigger the rule.
  if(ours<4&&reds<4)return
  for(const a of workers){
    if(!a.auto||!a.path.length||(a.rival?reds:ours)<4)continue
    const p=a.path[0],dx=p.x-a.x,dy=p.y-a.y
    let ahead=0,neighbors=0
    for(const b of workers){
      if(a===b||a.rival!==b.rival||!near(a,b,radius))continue
      neighbors++
      // Yield to loaded sisters in either direction. Among peers, follow
      // the worker ahead on the current segment. Id resolves exact ties
      // when several sisters emerge together at the same coordinates.
      if(!!b.load!==!!a.load){
        if(b.load)ahead++
      }else{
        const progress=(b.x-a.x)*dx+(b.y-a.y)*dy
        if(progress>0||progress===0&&b.id<a.id)ahead++
      }
    }
    if(neighbors<3||!ahead)continue
    const door=entrance(s,a)
    const food=s.foods[a.source]
    const patch=near(a,food,68)
    const cause=door||(patch?food.name+' harvest':'Narrow trail')
    const pace=Math.max(.35,1-ahead*((door||patch) ? .2 : .14))
    a.traffic={cause,pace,ahead}
    if(!a.rival){
      slowed++
      delay+=dt*(1-pace)
      if(!worst||pace<worst.traffic.pace||pace===worst.traffic.pace&&a.id<worst.id)worst=a
    }
  }
  if(!slowed)return
  // Preserve the peak of a queue through short lulls. Estimate the work
  // lost as the sum of each carrier's fractional slowdown over time.
  if(!s.queue||s.time-s.queue.last>10)s.queue={peak:0,delay:0}
  const q=s.queue
  q.active=slowed
  q.last=s.time
  q.delay+=delay
  if(slowed>q.peak){
    q.peak=slowed
    q.cause=worst.traffic.cause
    q.source=worst.source
    q.worker=worst.id
  }
}

export function trafficHTML(s){
  const q=s.queue
  if(!q||s.time-q.last>120)return ''
  const current=q.active&&s.ants.find(b=>!b.rival&&b.traffic&&hauling(b))
  const a=current||s.ants.find(b=>!b.rival&&b.id===q.worker)
  const source=s.foods[q.source]
  const gate=q.cause==='Nest entrance'
  const peak=q.peak+' worker'+(q.peak===1?'':'s')+' slowed at peak'
  const state=q.active?q.active+' yielding now':'Cleared '+Math.floor(s.time-q.last)+'s ago'
  const response=s.focus>=0?'Choose Balance to release the focused crew.':
    gate&&!s.shaft?'Dig an east shaft to split traffic. It costs 6 sugar. Two entrances need two guards during raids.':
    'Choose Trail to separate busy routes or change Worker duties.'
  const route=source?.seen?' · Patch '+(source.id+1):''
  const delay=q.delay<.1?'under 0.1':'about '+q.delay.toFixed(1)
  const detail='<div class="list"><span><strong>'+state+' · peak at '+q.cause+route+'</strong>'+
    '<span class="detail">'+peak+' · '+delay+' worker-seconds lost. Amber marks show who yields. '+response+'</span></span>'+
    (a?'<button data-act="watch:'+a.id+'">Follow '+String(a.number).padStart(2,'0')+'</button>':'')+'</div>'
  return q.active?detail:'<details><summary>Traffic cleared'+route+'</summary>'+detail+'</details>'
}

export function drawTraffic(ctx,s,zoom){
  let active=false
  for(const a of s.ants){
    if(!a.traffic||!hauling(a)||a.rival&&!a.visible)continue
    if(!active){
      ctx.save()
      ctx.lineCap='round'
      ctx.lineWidth=2.5/zoom
      ctx.shadowColor='#231409'
      ctx.shadowBlur=3
      ctx.strokeStyle='#ffd27a'
      active=true
    }
    // Amber queue marks trail the abdomen. One mark per worker ahead.
    ctx.save()
    ctx.translate(a.x,a.y)
    ctx.rotate(a.angle)
    ctx.beginPath()
    for(let i=0;i<Math.min(a.traffic.ahead,3);i++){
      const x=-23-i*5/zoom
      ctx.moveTo(x,-4/zoom)
      ctx.lineTo(x,4/zoom)
    }
    ctx.stroke()
    ctx.restore()
  }
  if(active)ctx.restore()
}
