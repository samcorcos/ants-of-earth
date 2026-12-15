import {globe,islands,sites} from './pacific-data.js'

// Reproject the entire public-domain globe onto a draggable orthographic
// disk. The latitude is fixed on the islands. Only longitude changes.
const rad=Math.PI/180,tilt=20*rad
let coastReady,sat,world,disk,ctx,pixels,source,last,loading
const size=640
export function ready(){
  return loading??=initialize()
}
export function islandReady(){
  if(!coastReady){
    sat=new Image()
    sat.src=islands
    coastReady=sat.decode()
  }
  return coastReady
}
async function initialize(){
  world=new Image()
  world.src=globe
  disk=document.createElement('canvas')
  disk.width=disk.height=size
  ctx=disk.getContext('2d')
  await Promise.all([islandReady(),world.decode()])
  const tex=document.createElement('canvas')
  tex.width=world.width;tex.height=world.height
  const t=tex.getContext('2d')
  t.drawImage(world,0,0)
  source=t.getImageData(0,0,tex.width,tex.height).data
  pixels=ctx.createImageData(size,size)
  const uv=[]
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5)*2/size-1,y=1-(j+.5)*2/size
    if(x*x+y*y>1)continue
    const z=Math.sqrt(1-x*x-y*y)
    const lon=Math.atan2(x,z*Math.cos(tilt)-y*Math.sin(tilt))/rad
    const lat=Math.asin(y*Math.cos(tilt)+z*Math.sin(tilt))/rad
    uv.push((j*size+i)*4,Math.floor((lon+180)*4),Math.min(719,Math.floor((90-lat)*4))*1440,Math.min(1.2,.52+.64*z-.25*x+.12*y))
  }
  source={tex:source,uv:new Float32Array(uv)}
}
export function earth(c,longitude){
  if(last!==longitude){
    const {uv,tex}=source,d=pixels.data,dx=(1440+Math.round(longitude*4)%1440)%1440
    for(let i=0;i<uv.length;i+=4){
      const k=uv[i],u=4*((uv[i+1]+dx)%1440+uv[i+2]),light=uv[i+3]
      d[k]=tex[u]*light;d[k+1]=tex[u+1]*light;d[k+2]=tex[u+2]*light;d[k+3]=255
    }
    ctx.putImageData(pixels,0,0)
    last=longitude
  }
  const sky=c.createRadialGradient(520,370,245,520,370,412)
  sky.addColorStop(0,'#5990a5');sky.addColorStop(.82,'#143440');sky.addColorStop(1,'#08171c')
  c.fillStyle=sky;c.fillRect(0,0,1040,760)
  for(let i=0;i<480;i++){
    c.fillStyle=i%4?'#ddd5ab45':'#ddd5ab76'
    c.fillRect((i*27.768)%1040,(i*123.045)%760,1.6,1.6)
  }
  c.drawImage(disk,208,58,624,624)
  c.beginPath();c.arc(520,370,312,0,Math.PI*2)
  c.strokeStyle='#98d6df';c.lineWidth=1.8;c.stroke()
  return globePoint(longitude,-156.5,20.5)
}
export function globePoint(longitude,x,y){
  const lon=(x-longitude)*rad,lat=y*rad
  if(Math.sin(tilt)*Math.sin(lat)+Math.cos(tilt)*Math.cos(lat)*Math.cos(lon)<0)return
  return {x:520+312*Math.cos(lat)*Math.sin(lon),
    y:370-312*(Math.cos(tilt)*Math.sin(lat)-Math.sin(tilt)*Math.cos(lat)*Math.cos(lon))}
}

export function islandGroup(c){
  c.drawImage(sat,0,0,1040,760)
  c.fillStyle='#10273166';c.fillRect(0,0,1040,760)
  const pins={}
  for(const [id,{edge,station}] of Object.entries(sites)){
    const coord=([x,y])=>({x:(x+162)*1040/9,y:(24-y)*760/7})
    c.beginPath()
    for(const p of edge){const q=coord(p);c.lineTo(q.x,q.y)}
    c.fillStyle='#647c44';c.fill()
    c.lineWidth=2;c.strokeStyle='#e4d798';c.stroke()
    pins[id]=coord(station)
  }
  return pins
}

export function island(c,p){
  c.fillStyle='#17535f';c.fillRect(-50000,-50000,100000,100000)
  const path=new Path2D()
  for(const q of p.shore)path.lineTo(q.x,q.y)
  path.closePath()
  c.save();c.clip(path)
  const origin=p.project([-162,24])
  c.drawImage(sat,origin.x,origin.y,9*p.scale,7*p.k)
  c.fillStyle='#77945444';c.fill(path)
  c.restore()
  c.strokeStyle='#cbdc96';c.lineWidth=34
  c.stroke(path)
}
