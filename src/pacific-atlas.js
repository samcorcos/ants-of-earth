import {board} from './pacific-board.js'
import {islandGroup,island} from './pacific-world.js'
import {layout,prepare} from './pacific-site.js'
import {drawAnt,drawFood} from './art.js'

// Same map coordinate in the orthographic Earth, island group, projected
// shoreline, ground and macro views. Cameras never move the simulation.
export function oceanPin(sea){
  const lat=sea.lat*Math.PI/180,lon=(sea.lon+90)*Math.PI/180
  return {x:310+178*Math.cos(lat)*Math.sin(lon),y:236-178*Math.sin(lat)}
}
export function shorePin(p){return {x:(p.lon+162)*650/9,y:(24-p.lat)*460/7}}

export function oceanDepth(w){
  const sim=w.pacific?.sim
  return sim?.ants.some(a=>a.id===sim.player&&!a.rival)?4:3
}
export function oceanView(ui,id,step){
  const watch=ui.world.pacific
  const cache=ui.islands??={}
  // During rest, display the route and rain that produced the last
  // deliveries. The watch has already advanced its month for the next run.
  const month=watch?.phase==='rest'?watch.history.at(-1)?.month:watch?.month
  const item=cache[id]??={place:layout(id,month??10)}
  const {place:p}=item
  const image=document.createElement('canvas')
  image.width=1300;image.height=920
  const c=image.getContext('2d')
  c.scale(2,2)
  const s=watch?.sim
  const worker=s?.ants.find(a=>a.id===s.player)
  const a=worker&&!worker.inside?worker:{x:1150,y:1200}
  const lon=p.lon+(a.x-1150)/p.scale,lat=p.lat-(a.y-1200+p.sign*55)/p.k
  const view={id,step,level:2-step-.5,lon,lat,image,left:0,top:0,w:650,h:460,worker,p}
  if(step===1){
    c.scale(650/1040,460/760)
    islandGroup(c)
    return {...view,...shorePin(view),k:460/(7*p.k)}
  }
  const whole=id==='hilo'?[-2492,2714,.0205]:[300,-770,.060]
  const [cx,cy,k]=step===2?whole:step===3?[1450,1230,.46]:[a.x,a.y,2.6]
  const tx=325-k*cx,ty=218-k*cy
  c.translate(tx,ty)
  c.scale(k,k)
  if(step===2)island(c,p)
  else{
    const sim=s||(item.preview??=prepare(id,10).s)
    item.terrain??=board({place:p,s:sim})
    c.drawImage(item.terrain,0,0)
    for(const key of ['road','beach']){
      if(watch?.route&&watch.route!==key)continue
      c.beginPath()
      for(const q of p[key])c.lineTo(q.x,q.y)
      c.lineJoin='round'
      c.strokeStyle='#12221fbf';c.lineWidth=5/k;c.stroke()
      if(key==='road')c.setLineDash([8/k,5/k])
      c.strokeStyle=key==='road'?'#cbf58d':'#ffd66a';c.lineWidth=2/k;c.stroke();c.setLineDash([])
    }
    if(sim.foods[0].amount)drawFood(c,sim.foods[0],sim.time)
    if(s)for(const ant of s.ants)if(!ant.inside&&!ant.rival)drawAnt(c,ant,s.time,ant,s.lineage?.species)
  }
  return {...view,x:tx+a.x*k,y:ty+a.y*k,k}
}
