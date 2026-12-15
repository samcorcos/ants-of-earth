import {nearWindow,windows,windowName,windowGrid} from './cover.js'
import {localRelief} from './landsat.js'
import {patchRoutes} from './patch-routes.js'

export function startMapHTML(){
  return `<div class="start-map">
  <div><canvas id="land" width="650" height="460" tabindex="0" aria-label="Fair Oaks. Click near a point or move with arrow keys."></canvas>
  <p>Click to select the closest gold dot. Arrow keys step between sites.</p></div>
  <div><div id="patch" aria-live="polite"></div>
  <div class="row"><button class="primary" id="settleLand">Start here</button><button id="rollLand">Random land</button><button data-act="place">Back</button></div>
  <p>Starting replaces this save. This solo yard models shade from June 2021 vegetation. Nests and trails are fictional.</p></div></div>`
}

function diagram(p,r){
  let tiles=''
  windowGrid(p.seed).forEach((row,j)=>row.forEach((n,i)=>{
    tiles+='<rect x="'+i*80+'" y="'+j*80+'" width="81" height="81" fill="'+(n<53?'#b58c53':n<65?'#637f43':'#28573d')+'"/>'
  }))
  const bends=r.way.map(q=>(q.x-1110)+' '+(q.y-1080)).join('L')
  return `<svg viewBox="0 0 480 320" role="img" aria-label="Nest on the left, fruit on the right. Green areas give shade.">
  ${tiles}<path d="M40 120L${bends}L440 120" stroke="#fff4ac" stroke-width="9" fill="none"/>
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
    c.fillStyle='#ffe692aa'
    for(const q of options)c.fillRect(q.x-1,q.y-1,2,2)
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
    const r=patchRoutes(p.seed)
    document.getElementById('patch').innerHTML=`<small>${p.shade} OF 24 CELLS GREEN</small><h2>${windowName(p.seed)}</h2>
      ${diagram(p,r)}
      <p>Carrier round trip in steady sun<br><b>Direct · ${r.direct}s &nbsp; ${r.label} · ${r.detour}s</b><br>Under clouds · ${r.cloud}s direct</p>`
    paint()
  }
  scene.onload=paint
  scene.src=localRelief
  canvas.onclick=e=>{
    const b=canvas.getBoundingClientRect()
    choose(nearWindow((e.clientX-b.left)*650/b.width,(e.clientY-b.top)*460/b.height))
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
