// Personal view of the two orchard sites. The server owns every harvest,
// cargo, pact and arrival. Local insects and water are illustrations.
import {drawAnt,drawFood} from './art.js'

const W=1040,H=300
const honey='honeydew'
const active=o=>o.mode!=='rest'
const load=crop=>crop===honey?'sugar':'protein'
const seconds=r=>r.fast?20:83
const clock=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
const color=crop=>crop===honey?'o-amber':'o-coral'
const heading=crop=>crop===honey?'Honeydew':'Prey'
const trim=n=>n===1?'1 guard':n+' guards'

function oval(c,x,y,a,b,t,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,t,0,Math.PI*2);c.fill()
}
function stroke(c,points,ink,size){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.lineWidth=size;c.strokeStyle=ink;c.stroke()
}
function grade(c,x,y,x1,y1,a,b){
  const g=c.createLinearGradient(x,y,x1,y1)
  g.addColorStop(0,a);g.addColorStop(1,b)
  return g
}
function back(c){
  let seed=1348
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  c.lineJoin=c.lineCap='round'
  c.fillStyle=grade(c,0,0,W,H,'#526031','#bf8b52')
  c.fillRect(0,0,W,H)
  for(let i=0;i<4200;i++){
    const size=.35+rnd()**5*5
    oval(c,rnd()*W,rnd()*H,size,size*.69,rnd()*3,i%2?'#fff0aa31':'#4026194a')
  }
  const water=[]
  for(let y=-100;y<450;y+=5)water.push([510+26*Math.sin(y*.023)+22*Math.cos(y*.011),y])
  for(const [width,ink] of [[310,'#5b573b8a'],[276,'#483f2c'],[248,'#d6bd78'],[234,'#79aba1'],[196,'#388488'],[155,'#286170'],[108,'#295165']])stroke(c,water,ink,width)
  for(let i=0;i<230;i++){
    const [x,y]=water[Math.floor(rnd()*water.length)]
    oval(c,x+rnd()*198-99,y,.5+rnd(),rnd()*19,.09,'#a0cfbf58')
  }
  for(let i=0;i<140;i++){
    let x,y
    if(i%3===1){
      x=760+295*rnd();y=rnd()*300
    }else{
      const [u,v]=water[Math.floor(rnd()*water.length)]
      x=u+(i%2?1:-1)*(124+48*rnd());y=v
    }
    const r=4+rnd()**2*20
    oval(c,x+4,y+5,r*1.35,r,0,'#301b1566')
    const stone=grade(c,x,y-r,x+r*.55,y+r,'#ecddba','#59442f')
    oval(c,x,y,r*1.1,r*.88,rnd(),stone)
    oval(c,x-r*.38,y-r*.51,r*.34,r*.17,-.35,'#fff8d46b')
  }
  for(let i=0;i<82;i++){
    const x=250+rnd()*122,y=170+rnd()*172
    const k=x>310?1:-1
    stroke(c,[[x,y],[x+12*k,y-26],[x+42*k,y-37]],i%3?'#435d26b0':'#a2ac44ba',1+rnd()*4)
  }
  for(let i=0;i<40;i++){
    const x=rnd()*158,y=rnd()*339
    oval(c,x,y,66,28,-.6,grade(c,x,y-28,x,y+28,'#859841','#394f29'))
    stroke(c,[[x-58,y+39],[x+56,y-38]],'#e0cc6b77',1.8)
  }
  stroke(c,[[-40,277],[81,177],[225,82],[270,-25]],'#3f522a',16)
  stroke(c,[[-40,275],[81,175],[225,80],[270,-27]],'#9ca644',7)
  oval(c,126,146,105,42,-.6,grade(c,79,103,149,184,'#c1d357','#487931'))
  stroke(c,[[38,206],[205,91]],'#cfdb69',3)
  const bridge=[]
  for(let x=252;x<=792;x+=8)bridge.push([x,147+6*Math.sin((x-334)*.013)])
  for(const [w,col] of [[83,'#34241480'],[68,'#4f331e'],[60,'#9f693a'],[45,'#bd9059']])stroke(c,bridge,col,w)
  for(let i=0;i<175;i++){
    const y=116+rnd()*50
    const x=254+rnd()*487
    stroke(c,[[x,y],[x+18,y-1],[x+24+rnd()*24,y+2]],i%2?'#ffe2a548':'#4a280f7d',rnd()*2)
  }
  for(const x of [266,774]){
    for(let i=0;i<105;i++){
      const a=i*2.41,r=27+rnd()*16
      oval(c,x+Math.cos(a)*r,147+Math.sin(a)*r*.87,3+rnd()*5,4,a,i%2?'#d2954d':'#7c4829')
    }
    oval(c,x,147,27,22,0,'#392719')
    oval(c,x,147,21,16,0,'#1a100b')
  }
  for(const [x,y,angle] of [[935,120,-.42],[979,202,.51]]){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(.82,.82)
    drawFood(c,{id:91,kind:'protein',name:'Moth',amount:1,max:1,x:0,y:0},0)
    c.restore()
  }
}

function aphids(c,t){
  for(let i=0;i<7;i++){
    c.save()
    c.translate(62+i*20,192-i*14+(i%2?11:-9))
    c.rotate(-.58+.06*Math.sin(i+t))
    for(const side of [-1,1]){
      for(const leg of [-1,0,1]){
        const x=leg*5
        stroke(c,[[x,0],[x-1,side*9],[x+2,side*12]],'#372512',1)
      }
      stroke(c,[[-8,0],[-16,side*6],[-21,side*6]],'#372512',1)
    }
    oval(c,-6,0,5,5,0,'#4c6b26')
    oval(c,3,0,9,7,0,grade(c,0,-5,0,8,'#dbed6d','#587d2a'))
    oval(c,1,-3,4,2,0,'#f8ef967e')
    oval(c,14,0,2.5,2.5,0,'#ffd466')
    c.restore()
  }
}

function draw(view,now){
  if(!view.stage.isConnected)return
  const {ctx:c,banks,shipments,tick,updated,reduced}=view
  const t=reduced?0:now/1000
  c.clearRect(0,0,W,H)
  aphids(c,t)
  for(const [i,n] of banks.entries()){
    const o=n.orchard,x=i?774:266,dir=i?1:-1
    for(let j=0;j<o.honeydew+o.prey;j++){
      const nectar=j<o.honeydew
      const a=nectar?j:j-o.honeydew
      const X=x+(a%3-1)*19,Y=(nectar?74:209)+Math.floor(a/3)*16
      oval(c,X+1,Y+3,10,9,0,'#2310088a')
      oval(c,X,Y,9,8,-.2,nectar?'#f5b02d':'#db5b36')
      oval(c,X-2,Y-3,4,2,-.3,nectar?'#fff7b6':'#ffbf90')
    }
    if(n.owner&&active(o)){
      const phase=t%5/5
      const progress=1-Math.abs(phase*2-1)
      drawAnt(c,{id:-43-i,x:x+dir*(19+84*progress),y:160-12*Math.sin(progress*3.14),
        angle:(phase<.5)===(dir>0)?0:Math.PI,moving:!reduced,load:phase>.5?load(o.crop):null},t)
    }
  }
  for(const [i,r] of shipments.entries()){
    const elapsed=reduced?0:Math.min(1,(now-updated)/1200)
    const time=view.previousTick+elapsed*(tick-view.previousTick)
    const pct=Math.max(0,Math.min(1,1-(r.arrival-(reduced?tick:time))/seconds(r)))
    const left=r.from===4
    const x=266+508*(left?pct:1-pct)
    drawAnt(c,{id:-50-i,x,y:(left?135:160)+6*Math.sin((x-334)*.013),
      angle:left?0:Math.PI,load:load(r.crop),moving:!reduced},t)
  }
  if(!reduced&&!document.hidden){
    // The 2D scene has no continuous controls. Keep it inexpensive on
    // low-power clients while the player watches distant shipments.
    view.frame=requestAnimationFrame(function animate(time){
      if(!view.stage.isConnected)return
      if(time-now<1000/25)view.frame=requestAnimationFrame(animate)
      else draw(view,time)
    })
  }
}

function display(content,bluff){
  content.innerHTML=`<article class="orchard">
    <div class="f-split"><div><small>FAIR OAKS · FOLSOM LAKE</small><h2>Orchard crossing</h2></div>
      <button data-front="fieldBack">Return to region</button></div>
    <div class="o-view">
      <canvas width="1560" height="450" aria-hidden="true"></canvas>
      <canvas width="1560" height="450" aria-label="Aphids at Mill pond supply honeydew. Moths at Bluff supply prey. A log connects the two nests."></canvas>
      <div class="o-caption left"></div><div class="o-caption right"></div>
      <div class="o-passage"></div>
      <button data-front="orchard:4:sprint" class="left"></button>
      <button data-front="orchard:${bluff}:sprint" class="right"></button>
    </div>
    <div class="o-links"></div><div class="o-banks"></div>
    <details class="o-guide"><summary>How food keeps a nest alive</summary>
      <p>Workers gather honeydew from aphids for energy. Insect prey can supply protein for growing larvae in omnivorous species. With seven or fewer guards, one of each food calls up three reserves when a siege starts and at each 15-second harvest, even at rest.</p>
      <p>Tending costs one guard per minute. Exchange also sends one local food and one guard from each bank when both agree and there is room. A siege pauses exchanges and keeps that bank’s tenders home. A sprint sends just one load from your bank for three guards. Keep one guard at home. Each bin holds six.</p>
      <p>Food attracts rivals. If a nest changes hands, its stores stay there. Shipments fail if ownership changes or the pact expires before arrival. Rest stops new work. Trips underway continue.</p>
    </details></article>`
  const stage=content.querySelector('.o-view')
  const [ground,water]=stage.querySelectorAll('canvas')
  const soil=ground.getContext('2d'),ctx=water.getContext('2d')
  for(const c of [soil,ctx])c.setTransform(1.5,0,0,1.5,0,0)
  back(soil)
  return {stage,ctx,reduced:window.matchMedia('(prefers-reduced-motion: reduce)').matches}
}

function sprintReason(a,b,access,remaining,ships){
  if(!active(a.orchard))return 'Choose Tend or Exchange'
  if(!b.owner)return 'Other bank is wild'
  if(!access)return 'Pact needed'
  if(!active(b.orchard))return 'Other bank is resting'
  if(remaining<=20)return 'Pact ends too soon'
  if(ships.some(r=>r.fast&&r.from===a.id))return 'Sprint underway'
  if(a.guard<4)return 'Need 4 guards'
  if(!a.orchard[a.orchard.crop])return 'Waiting for '+a.orchard.crop
  if(b.orchard[a.orchard.crop]+ships.filter(r=>r.to===b.id).length>=6)return 'Other bin full or reserved'
  return ''
}

function bankHTML(s,n,esc,owner){
  const o=n.orchard
  const me=n.owner===s.me.id
  const siege=n.siegeUntil>s.tick
  const defend=siege&&n.guard<=7
  const diet=defend?o.honeydew&&o.prey?'Reserve rations ready · +3 guards at the next harvest.':
    'Under siege. Need '+(!o.honeydew&&!o.prey?'both foods':!o.prey?'prey':'honeydew')+' to call three reserve guards.':''
  const rich=o.changeIn<=o.harvestIn?!o.rich:o.rich
  const amount=Math.min(6-o[o.crop],rich?3:1)
  const consumption=!active(o)?'Tend for 1 guard per harvest. Exchange also trades food with the opposite bank.':
    o.mode==='exchange'&&siege&&n.siegeUntil-s.tick>o.harvestIn?'Under siege. Keeping tenders at home this harvest.':
    !amount?'Local bin full. No guard needed to gather.':
    'Gather '+amount+' '+o.crop+' for 1 spare guard in '+o.harvestIn+'s.'
  const buttons=['rest','tend','exchange'].map(mode=>
    `<button data-front="orchard:${n.id}:${mode}" ${o.mode===mode?'disabled class="f-primary"':''}>${mode[0].toUpperCase()+mode.slice(1)}</button>`).join('')
  return `<section class="o-card"><div class="o-head"><b>${esc(n.name)} · ${trim(n.guard)}</b><span>${owner(s,n.owner)}</span></div>
    <div class="o-head"><span class="o-amber">${o.honeydew}/6 honeydew</span><span class="o-coral">${o.prey}/6 prey</span></div>
    ${me?'<div class="o-issue">'+buttons+'</div>':'<small>'+esc(o.mode.toUpperCase())+'</small>'}
    <p>${diet||consumption}</p>
    ${o.report?'<p class="o-note">'+esc(o.report)+'</p>':''}
  </section>`
}

export function orchardView(content,s,view,esc,owner){
  const mill=s.nodes.find(n=>n.id===4)
  const banks=[mill,s.nodes.find(n=>n.id===mill?.orchard?.peer)]
  if(banks.some(n=>!n?.orchard)){
    content.innerHTML='<article class="f-intro"><h2>The crossing is out of view</h2><button data-front="fieldBack">Return to region</button></article>'
    return null
  }
  if(!view?.stage.isConnected)view=display(content,banks[1].id)
  const [a,b]=banks
  const own=banks.find(n=>n.owner===s.me.id)
  const other=banks.find(n=>n!==own)
  const same=!!a.owner&&a.owner===b.owner
  const deal=own&&s.deals.find(p=>(p.from===other.owner||p.to===other.owner))
  const access=same||!!deal?.accepted
  const remaining=same?Infinity:access?deal.expires-s.tick:0
  const shipments=s.routes.filter(r=>r.type==='orchard'&&!r.broken)
  for(const [i,n] of banks.entries()){
    const side=i?'right':'left',o=n.orchard
    const label=content.querySelector('.o-caption.'+side)
    label.innerHTML='<small>'+heading(o.crop).toUpperCase()+' · '+(o.rich?'RICH':'LEAN')+'</small>Season turns in '+clock(o.changeIn)
    const sprint=content.querySelector('button.'+side)
    sprint.hidden=n.owner!==s.me.id
    const reason=sprintReason(n,banks[1-i],access,remaining,shipments)
    sprint.disabled=!!reason
    sprint.textContent=reason||'Run '+o.crop+' · 3 guards · 20s'
  }
  content.querySelector('.o-passage').innerHTML=shipments.map(r=>
    '<div class="'+color(r.crop)+'">'+(r.from===4?'→ ':'← ')+heading(r.crop)+' · '+Math.max(0,r.arrival-s.tick)+'s</div>').join('')
  let link=''
  if(own){
    if(!other.owner)link='The other bank is wild. Settle it to share food.'
    else if(!access){
      const ai=s.players.find(p=>p.id===other.owner)?.ai
      const action=deal?'accept':'offer'
      link=ai?'A rival holds the opposite bank.':deal?.from===s.me.id?'Pact offered. Awaiting a reply.':
        '<button data-front="'+action+':'+other.owner+'">'+(deal?'Accept pact':'Offer pact')+' to share food</button>'
    }else{
      link=same?'<strong>You hold both banks</strong>':'<strong>Pact · '+clock(remaining)+'</strong>'
      link+=remaining<=83?' · Too little time for a new exchange.':
        banks.every(n=>n.orchard.mode==='exchange')&&banks.some(n=>n.siegeUntil>s.tick)?' · Exchange paused until the siege ends.':
        banks.every(n=>n.orchard.mode==='exchange')?' · Exchange every minute when ready. Delivery takes 83s.':
        ' · Choose Exchange on both sides to trade one load each for one extra guard per side.'
    }
  }
  content.querySelector('.o-links').innerHTML=link+'<span>One honeydew + one prey bring 3 guards during a siege at 7 guards or fewer.</span>'
  content.querySelector('.o-banks').innerHTML=banks.map(n=>bankHTML(s,n,esc,owner)).join('')
  const now=performance.now()
  if(view.tick!==s.tick){
    view.previousTick=view.tick??s.tick
    view.updated=now;view.tick=s.tick
  }
  Object.assign(view,{banks,shipments})
  cancelAnimationFrame(view.frame)
  draw(view,now)
  return view
}
