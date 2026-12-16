// The main map aligns ordinary clicks to a gold marker. In fine mode
// preview one integer waypoint in the same circle and send one real move.
// No timer or state here changes the server's trail or the current order.
const radius=23
export const nearTurn=(p,q)=>!!(p&&q&&Math.hypot(p.x-q.x,p.y-q.y)<=radius)
export const atTurn=(a,mark)=>a?.steps?.length===1&&nearTurn(a,mark)&&
  a.steps[0].x===a.x&&a.steps[0].y===a.y

export function arrivalHint(seed,tick,{pickup,lost,seconds}){
  if(seed.until)return 'A spilled ration may disappear before pickup.'
  const early=seed.ready-pickup
  const reach='Seed in '+(pickup-tick)+'s'
  if(early>0)return reach+', '+early+'s too early. Pausing costs guard time.'
  return reach+(lost?'. At this pace the flood strips the load.':
    ' · Back in '+seconds+'s if uncontested, with no pause.')
}

// Match start() at the gate, before the first trip of a new generation.
export function nextCohort(n,a){
  const family=n.family
  return family?.generation&&family.generation!==a?.cohort?.generation&&family.generation!==a?.keptFor?family:a?.cohort
}

// Use the same worker who can leave now, including a retained forager.
// Check only the owner's post and the known cache. A later departure,
// competing arrival, oncoming flood or other order can change the result.
export function turnEstimate(f,i,tick,n,a,p,project){
  if(!(n.guard>1)||a?.away||a&&a.owner!==n.owner)return
  const next=nextCohort(n,a)
  const trip=project(f,tick,next?.bias??0,p)
  const side=i?'East':'West'
  return 'Worker '+((next?.generation??0)+1)+' · '+side+' cache. '+arrivalHint(f.crops[i+1],tick,trip)
}

// Show the actual bed enlarged, with a cursor and the two planned legs.
// All drawing coordinates are in field units. The main map stays visible.
function trace(c,gate,mark,seed,p,detail){
  c.save()
  c.beginPath()
  c.arc(mark.x,mark.y,radius,0,Math.PI*2)
  c.lineWidth=detail ? .65:1.5
  c.strokeStyle='#ffecaccc'
  c.setLineDash([2,2])
  c.stroke()
  c.setLineDash([])
  c.beginPath()
  c.moveTo(gate.x,gate.y)
  c.lineTo(p.x,p.y)
  c.lineTo(seed.x,seed.y)
  c.lineWidth=detail?2:4
  c.strokeStyle='#122923'
  c.stroke()
  c.lineWidth=detail ? .95:2
  c.strokeStyle='#a2f6eb'
  c.stroke()
  c.beginPath()
  c.arc(p.x,p.y,detail?2:4,0,Math.PI*2)
  c.fillStyle='#f9fbea'
  c.fill()
  c.lineWidth=detail ? .8:1.5
  c.strokeStyle='#123432'
  c.stroke()
  c.restore()
}

const arrows={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}
export function fineTurn(holder,v,mark,project,redraw){
  holder.innerHTML=`<button data-aim aria-pressed="false">Fine turn · F</button>
    <span class="ff-instructions">Adjust the gold turn. Walking stops a taught order.</span>
    <div class="sf-closeup" hidden><div></div><div>
      <strong role="status"></strong>
      <p>Tap inside the ring or use arrows. Enter to walk, Esc to cancel.</p>
      <button data-walk>Walk to turn</button>
    </div></div>`
  const toggle=holder.querySelector('[data-aim]'),intro=holder.querySelector('span')
  const panel=holder.querySelector('.sf-closeup'),hint=panel.querySelector('strong')
  const lens=document.createElement('canvas')
  const half=31
  lens.width=lens.height=half*10
  lens.tabIndex=0
  lens.setAttribute('aria-label','Fine turn. Use the arrow keys to adjust, Enter to walk.')
  const c=lens.getContext('2d')
  let p,n,a
  function show(){
    const {f,i}=v,gate=f.gates[i],seed=f.crops[i+1]
    const note=turnEstimate(f,i,v.tick,n,a,p,project)
    if(!note){close();return}
    const dx=p.x-mark.x,dy=p.y-mark.y
    const offset=[dx&&(dx<0?'←':'→')+Math.abs(dx),dy&&(dy<0?'↑':'↓')+Math.abs(dy)].filter(Boolean).join(' ')||'Center'
    const text=offset+' · '+note
    if(hint.textContent!==text)hint.textContent=text
    c.setTransform(5,0,0,5,5*(half-mark.x),5*(half-mark.y))
    c.drawImage(v.bed,0,0,900,410)
    c.beginPath()
    c.arc(mark.x,mark.y,2.3,0,Math.PI*2)
    c.fillStyle='#ffd365'
    c.fill()
    trace(c,gate,mark,seed,p,true)
  }
  function close(){
    p=null
    lens.remove()
    panel.hidden=true
    intro.hidden=false
    toggle.textContent='Fine turn · F'
    toggle.setAttribute('aria-pressed','false')
    redraw()
  }
  function open(){
    p={...mark}
    panel.firstElementChild.append(lens)
    panel.hidden=false
    intro.hidden=true
    toggle.textContent='Cancel · F'
    toggle.setAttribute('aria-pressed','true')
    show()
    lens.focus({preventScroll:true})
    panel.scrollIntoView({block:'nearest'})
    redraw()
  }
  function aim(x,y){
    if(!p||!nearTurn({x,y},mark))return false
    if(p.x!==x||p.y!==y){
      p={x,y}
      show()
      redraw()
    }
    return true
  }
  function walk(){
    if(!p)return
    const {x,y}=p
    close()
    v.canvas.focus({preventScroll:true})
    v.send({action:'move',x,y})
  }
  lens.onpointerdown=e=>{
    const box=lens.getBoundingClientRect()
    aim(mark.x+Math.round(((e.clientX-box.left)/box.width*2-1)*half),
        mark.y+Math.round(((e.clientY-box.top)/box.height*2-1)*half))
    lens.focus({preventScroll:true})
  }
  toggle.onclick=()=>p?close():open()
  holder.querySelector('[data-walk]').onclick=walk
  return {
    update(node,worker){
      n=node
      a=worker
      holder.hidden=n.guard<=1||!!a?.away
      if(p)show()
    },
    paint(){
      if(p)trace(v.c,v.f.gates[v.i],mark,v.f.crops[v.i+1],p,false)
    },
    click(x,y){
      if(!aim(x,y))return false
      walk()
      return true
    },
    key(k){
      if(holder.hidden)return false
      if(k==='f'){toggle.click();return true}
      if(!p)return false
      if(k==='escape'){close();toggle.focus();return true}
      if(k==='enter'&&[lens,v.canvas].includes(document.activeElement)){walk();return true}
      if(!arrows[k])return false
      aim(p.x+arrows[k][0],p.y+arrows[k][1])
      return true
    }
  }
}
