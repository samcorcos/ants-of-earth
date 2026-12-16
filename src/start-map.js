import {approaches,crossings,hazel,landmark} from './hazel.js'
import {breezeDiagram,riverBand} from './breeze-view.js'
import {nearWindow,windows,windowName,windowGrid} from './cover.js'
import {localRelief} from './landsat.js'
import {patchRoutes} from './patch-routes.js'

export function startMapHTML(){
  return `<div class="start-map">
  <div><canvas id="land" width="650" height="460" tabindex="0" aria-label="Fair Oaks. Click near a point or move with arrow keys."></canvas>
  <div id="hazel" class="row"><small>HAZEL AVE</small> ${approaches.map((p,i)=>`<button type="button" data-hazel="${i}">${p.button||p.name}</button>`).join(' ')}</div>
  <p>Pick a gold dot or a site near Hazel Avenue. The blue band shows a simulated river breeze.</p></div>
  <div><div id="patch" aria-live="polite"></div>
  <div class="row"><button class="primary" id="settleLand">Start here</button><button id="rollLand">Random land</button><button data-act="place">Back</button></div>
  <p>Starting replaces this save. The map uses 2019 bridge locations and June 2021 vegetation. Nests and trails are fictional.</p></div></div>`
}

function diagram(p,r){
  let tiles=''
  windowGrid(p.seed).forEach((row,j)=>row.forEach((n,i)=>{
    tiles+='<rect x="'+i*80+'" y="'+j*80+'" width="81" height="81" fill="'+(n<53?'#b58c53':n<65?'#637f43':'#28573d')+'"/>'
  }))
  const bends=r.way.map(q=>(q.x-1110)+' '+(q.y-1080)).join('L')
  return `<svg viewBox="0 0 480 320" role="img" aria-label="Nest on the left, fruit on the right. Green areas give shade. The blue strip shows a river breeze.">
  ${tiles}${breezeDiagram(p.seed)}<path d="M40 120L${bends}L440 120" stroke="#fff4ac" stroke-width="9" fill="none"/>
  <path d="M40 120H440" stroke="#4b291a" stroke-dasharray="12 8" stroke-width="10"/>
  <g stroke="#ffe9b4" stroke-width="5"><circle cx="40" cy="120" r="20" fill="#142718"/><circle cx="440" cy="120" r="20" fill="#b33f21"/></g></svg>`
}

export function bindLand(begin){
  const canvas=document.getElementById('land'),c=canvas.getContext('2d')
  const scene=new Image(),options=windows()
  let p=nearWindow(457,195)
  function paint(){
    if(!scene.naturalWidth)return
    c.drawImage(scene,0,0)
    c.fillStyle='#081b205e'
    c.fillRect(0,0,650,460)
    riverBand(c)
    c.fillStyle='#ffe692aa'
    for(const q of options)c.fillRect(q.x-1,q.y-1,2,2)
    const current=hazel(p.seed)
    for(const pin of crossings){
      c.beginPath()
      c.arc(pin.x,pin.y,5,0,Math.PI*2)
      c.fillStyle=pin===current?'#ffe99b':'#67e9ff'
      c.fill()
      c.strokeStyle='#0a221c'
      c.lineWidth=2
      c.stroke()
    }
    c.fillStyle='#0d221dcf'
    c.fillRect(0,414,650,46)
    c.font='16px system-ui'
    c.fillStyle='#fff1c3'
    c.fillText('USGS Landsat 8   ·   Fair Oaks, CA',18,442)
    c.fillText(options.length+' sites     N ↑',512,442)
    c.fillRect(402,438,61,3)
    c.fillText('1 km',412,432)
    for(const [color,width] of [['#152116',6],['#ffe791',3]]){
      c.beginPath();c.arc(p.x,p.y,13,0,Math.PI*2)
      c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    c.fillRect(p.x-3,p.y-3,6,6)
  }
  function choose(q){
    p=q
    const r=patchRoutes(p.seed),pin=landmark(p.seed)
    for(const b of document.querySelectorAll('[data-hazel]')){
      const selected=pin===approaches[b.dataset.hazel]
      b.setAttribute('aria-pressed',String(selected))
      b.classList.toggle('primary',selected)
    }
    const name=pin?'Hazel Ave · '+pin.short:windowName(p.seed)
    document.getElementById('patch').innerHTML=`<small>${p.shade} OF 24 CELLS GREEN</small><h2>${name}</h2>
      ${diagram(p,r)}
      ${r.overlap?'<small>Simulated paths may cross mapped water here.</small>':''}
      <p>Carrier round trip in steady sun<br><b>Direct · ${r.direct}s &nbsp; ${r.label} · ${r.detour}s</b><br>Under clouds · ${r.cloud}s direct</p>`
    paint()
  }
  function visit(pin){
    const region=options.find(q=>landmark(q.seed)===pin)
    if(region)choose(region)
  }
  for(const b of document.querySelectorAll('[data-hazel]')){
    b.onclick=()=>visit(approaches[b.dataset.hazel])
  }
  scene.onload=paint
  scene.src=localRelief
  canvas.onclick=e=>{
    const b=canvas.getBoundingClientRect()
    const x=(e.clientX-b.left)*650/b.width,y=(e.clientY-b.top)*460/b.height
    const q=nearWindow(x,y)
    const pin=crossings.find(p=>Math.hypot(x-p.x,y-p.y)<5)
    if(pin&&Math.hypot(x-q.x,y-q.y)>2)return visit(pin)
    choose(q)
  }
  canvas.onkeydown=e=>{
    const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
    if(!delta)return
    e.preventDefault()
    const [x,y]=delta
    const distance=q=>Math.abs(q.x-p.x)*(x?1:4)+Math.abs(q.y-p.y)*(y?1:4)
    const next=options.filter(q=>(q.x-p.x)*x+(q.y-p.y)*y>0).sort((a,b)=>distance(a)-distance(b))[0]
    if(next)choose(next)
  }
  document.getElementById('rollLand').onclick=()=>choose(options[Math.floor(Math.random()*options.length)])
  document.getElementById('settleLand').onclick=()=>begin(p.seed,'park')
  choose(p)
}
