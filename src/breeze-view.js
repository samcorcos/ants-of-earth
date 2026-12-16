import {banks,breeze,reach} from './breeze.js'
import {americanRiver} from './geography.js'

// A translucent strip of moving air on the site diagram and ground,
// always clipped to the patch on which we know the cover.
function path(seed){
  return banks(seed).map(({ax,ay,dx,dy})=>'M'+(ax-1110)+' '+(ay-1080)+'l'+dx+' '+dy).join('')
}

export function breezeDiagram(seed){
  const d=path(seed)
  if(!d)return ''
  return '<path d="'+d+'" fill="none" stroke-linecap="round" stroke="#68e6ea" stroke-opacity=".58" stroke-width="'+reach*80+'"/>'
}

export function riverBand(c){
  c.save()
  const river=new Path2D(americanRiver)
  c.lineCap=c.lineJoin='round'
  c.lineWidth=2*reach
  c.strokeStyle='#72e2e589'
  c.stroke(river)
  c.lineWidth=1.4
  c.strokeStyle='#b3eff3'
  c.stroke(river)
  c.restore()
}

export function breezeLayer(c,seed){
  const d=path(seed)
  if(!d)return
  const strip=typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas')
  strip.width=480;strip.height=320
  const g=strip.getContext('2d')
  g.lineCap='round'
  // Feather the tint inward. The outer edge and the gusts end at the
  // same boundary as the speed model. The selector keeps a crisp key.
  const line=new Path2D(d)
  g.strokeStyle='#3ccad50d'
  for(let i=0;i<8;i++){
    g.lineWidth=reach*80-i*5
    g.stroke(line)
  }
  // Fade where the sampled patch ends. The bank-facing edge still
  // follows the same distance threshold as every worker and forecast.
  g.globalCompositeOperation='destination-in'
  for(const [x,y] of [[480,0],[0,320]]){
    const fade=g.createLinearGradient(0,0,x,y)
    for(const [offset,alpha] of [[0,0],[.08,1],[.92,1],[1,0]])fade.addColorStop(offset,'rgba(0,0,0,'+alpha+')')
    g.fillStyle=fade
    g.fillRect(0,0,480,320)
  }
  c.drawImage(strip,1110,1080)
}

// A few visible gusts follow the same local boundary on bare soil.
export function gusts(c,s){
  if(!banks(s.seed).length)return
  c.save()
  c.lineCap='round'
  c.strokeStyle='#c7ffff'
  c.lineWidth=1.8
  for(let i=0;i<40;i++){
    const t=(s.time*.45+i*.371)%1
    const x=1120+(i*179%397)+42*t,y=1095+(i*117%288)+5*Math.sin(t*3.14+i)
    if(!breeze(x,y,s.seed)||!breeze(x+17,y,s.seed))continue
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo(x+9,y-4,x+17,y)
    c.globalAlpha=.63*Math.sin(Math.PI*t)
    c.stroke()
  }
  c.restore()
}
