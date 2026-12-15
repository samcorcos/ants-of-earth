// The camera observes the same authoritative worker positions as the plan view.
// All animated poses, geometry and lights are transient, outside saved state.
import {
  WebGLRenderer, PerspectiveCamera, Scene, Color, Fog, HemisphereLight, DirectionalLight,
  Vector3, Quaternion, Object3D, InstancedMesh, Mesh, MeshPhongMaterial,
  MeshLambertMaterial, MeshBasicMaterial, RingGeometry, PlaneGeometry, DodecahedronGeometry,
  SphereGeometry, CylinderGeometry, BufferGeometry, Float32BufferAttribute, CanvasTexture, DoubleSide, SRGBColorSpace
} from 'three'
import {drawYard} from './yard.js'
import {drawBiome} from './biomes.js'
import {drawHabitat} from './ecology.js'
import {beach,drawSea,drawRiver,riverWet,rim} from './locality.js'
import {drawShaft} from './entrances.js'

const cameras=new WeakMap()
const up=new Vector3(0,1,0)
const turn=2*Math.PI
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const v=(x,y,z)=>new Vector3(x,y,z)

// Instancing keeps the number of draws independent of joint and worker counts.
function batch(scene,mesh,material,limit){
  const instances=new InstancedMesh(mesh,material,limit)
  const obj=new Object3D(), tint=new Color()
  instances.frustumCulled=false
  scene.add(instances)
  instances.count=0
  return {
    add(position,rx,ry,rz,color,orientation){
      if(instances.count>=limit)return
      const i=instances.count++
      obj.position.copy(position)
      obj.scale.set(rx,ry,rz)
      if(orientation)obj.quaternion.copy(orientation)
      else obj.quaternion.identity()
      obj.updateMatrix()
      instances.setMatrixAt(i,obj.matrix)
      instances.setColorAt(i,tint.set(color))
    },
    begin(){instances.count=0},
    finish(){
      if(!instances.count)return
      instances.instanceMatrix.needsUpdate=true
      instances.instanceColor.needsUpdate=true
    }
  }
}

// A curved leaf with a central fold. Normal variation along the midrib
// catches the backlight even when walking into the shade.
function grassBlade(){
  const positions=[],indices=[]
  for(let i=0;i<=5;i++){
    const t=i/5, width=(1-t*t)*.76+.01
    const bent=2.4*t*t*t
    positions.push(-width,t-.5,bent, 0,t-.5,bent+width*.44, width,t-.5,bent)
    if(!i)continue
    const k=(i-1)*3
    indices.push(k,k+1,k+3,k+1,k+4,k+3,k+1,k+2,k+4,k+2,k+5,k+4)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function start(canvas,reduced){
  const context=canvas.getContext('webgl2',{antialias:!reduced,alpha:false})
  if(!context)return null
  const renderer=new WebGLRenderer({canvas,context})
  const camera=new PerspectiveCamera(40,1,5,1300)
  const scene=new Scene()
  scene.background=new Color(0xe8e2b3)
  scene.fog=new Fog(0xc5cb92,148,555)
  scene.add(new HemisphereLight(0xfff6dc,0xf0b87e,1.49))
  const sun=new DirectionalLight(0xfff1d8,2.4)
  sun.position.set(-64,93,48)
  scene.add(sun)
  const fill=new DirectionalLight(0xbde7ff,2.2)
  fill.position.set(12,37,-98)
  scene.add(fill)
  const groundImage=document.createElement('canvas')
  groundImage.width=reduced?1600:3200;groundImage.height=reduced?1100:2200
  const map=new CanvasTexture(groundImage)
  map.colorSpace=SRGBColorSpace
  const terrain=new Mesh(new PlaneGeometry(3200,2200),new MeshBasicMaterial({map}))
  terrain.position.set(1600,0,1100)
  terrain.rotation.x=-Math.PI/2
  scene.add(terrain)
  const base=new Mesh(new PlaneGeometry(6200,5000),new MeshBasicMaterial({color:0x917441,depthWrite:false}))
  base.renderOrder=-1
  base.position.set(1600,-1,1100);base.rotation.x=-Math.PI/2
  scene.add(base)
  const alarm=new Mesh(new RingGeometry(.972,1,96),
    new MeshBasicMaterial({color:0xff8059,transparent:true,depthWrite:false}))
  alarm.rotation.x=-Math.PI/2
  alarm.renderOrder=3
  scene.add(alarm)
  const chitin=new MeshPhongMaterial({specular:0x827064,shininess:44})
  const shell=batch(scene,new SphereGeometry(1,reduced?10:16,reduced?7:10),chitin,900)
  const limbs=batch(scene,new CylinderGeometry(.75,1,1,6),chitin,1500)
  const stone=batch(scene,new DodecahedronGeometry(1,0),new MeshLambertMaterial(),1200)
  const blade=batch(scene,grassBlade(),new MeshLambertMaterial({side:DoubleSide}),1400)
  const disk=document.createElement('canvas')
  disk.width=disk.height=64
  const c=disk.getContext('2d')
  const g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#ffffffeb');g.addColorStop(.51,'#ffffff82');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,64,64)
  const shadow=batch(scene,new PlaneGeometry(2,2).rotateX(-Math.PI/2),
    new MeshBasicMaterial({map:new CanvasTexture(disk),transparent:true,opacity:.72,depthWrite:false}),1600)
  return {reduced,low:reduced,scene,renderer,camera,map,base,alarm,shell,limbs,stone,blade,shadow,
    groups:[shell,limbs,stone,blade,shadow],poses:new Map(),track:new Vector3()}
}

function shadowAt(r,x,z,w,d,yaw){
  r.shadow.add(v(x,.09,z),w,1,d,0x210f09,yaw)
}
function stick(list,p,q,radius,col,thickness=radius){
  const axis=q.clone().sub(p)
  const length=axis.length()
  if(length<.001)return
  list.add(p.clone().lerp(q,.5),radius,length+.08,thickness,col,
    new Quaternion().setFromUnitVectors(up,axis.normalize()))
}

// Smooth turn-in and travel-based stride. Move the stance foot backward at
// walking speed so it plants in the soil as the body passes over it.
function worker(r,s,a){
  const old=r.poses.get(a)
  const dT=s.time-(old?.time??0)
  const live=old&&dT>=0&&dT<.7
  const travel=live?Math.hypot(a.x-old.x,a.y-old.y):0
  const angle=live?old.angle+clamp(Math.atan2(Math.sin(a.angle-old.angle),Math.cos(a.angle-old.angle)),-18*dT,18*dT):a.angle
  const yaw=new Quaternion().setFromAxisAngle(up,-angle)
  const gait=((live?old.gait:0)+travel/18)%1
  const effort=live?old.effort+(Number(a.moving)-old.effort)*Math.min(1,dT*17):0
  r.poses.set(a,{x:a.x,y:a.y,time:s.time,angle,gait,effort})
  const lift=Math.cos(gait*turn*2)*effort*.48
  const h=7.7+lift-(a.load ? .6 : 0)
  const shell=a.rival?0x8b311c:0x291816
  const brown=a.rival?0x923b19:0x3d2418
  const leg=a.rival?0x802710:0x2c1710
  const P=(x,y,z)=>v(x,y,z).applyQuaternion(yaw).add(v(a.x,0,a.y))
  const limb=(p,q,radius,color)=>{
    stick(r.limbs,p,q,radius,color)
    if(a.id!==s.player)return
    // Soft projections contact the ground at each toe.
    const x1=p.x+p.y*.55,z1=p.z-p.y*.32,x2=q.x+q.y*.55,z2=q.z-q.y*.32
    shadowAt(r,(x1+x2)/2,(z1+z2)/2,Math.hypot(z2-z1,x2-x1)*.89,radius*2.1,
      new Quaternion().setFromAxisAngle(up,-Math.atan2(z2-z1,x2-x1)))
  }
  const ball=(x,y,z,w,l,d,color)=>r.shell.add(P(x,y,z),w,l,d,color,yaw)
  // Gaster plates and a two-node waist.
  shadowAt(r,a.x+2,a.y-1,30,12,yaw)
  shadowAt(r,a.x,a.y,20,8,yaw)
  ball(-12,h+.8,0,7.2,5.5,5.9,shell)
  for(let i=0;i<4;i++){
    const x=-17.1+i*2.96
    const d=Math.sqrt(1-((x+12)/7.2)**2)
    ball(x,h+.82,0,1.75,5.72*d,6.08*d,shell)
  }
  ball(-5.4,h-.88,0,1.85,2.04,2.08,brown)
  ball(-2.6,h-.53,0,1.76,1.87,1.71,shell)
  ball(.6,h,0,2.86,2.7,2.58,shell)
  ball(4.2,h+.44,0,3.49,3.54,3.49,shell)
  ball(7.5,h+.4,0,2.74,2.06,2,brown)
  const scan=Math.sin(s.time*3.3+a.id)
  const headY=h+.23+scan*.27
  ball(12.6,headY,0,5.5,4.58,4.94,shell)
  for(const side of [-1,1]){
    ball(14,headY+.35,side*4.45,1.52,1.36,.91,0x090608)
    ball(14.5,headY+.9,side*5.22,.26,.25,.23,0xffe4ac)
    const jaw=P(18.77,headY-2.5,side*2)
    limb(P(16,headY-1.04,side*2.2),jaw,.99,brown)
    limb(jaw,P(19.7,headY-2.75,side*.4),.71,leg)
    // Geniculate antennae, sweeping independently at the elbow.
    const t=s.time*(4.6+.6*side)+side*1.86+a.id*3
    const root=P(15.3,headY+1.33,side*2.46)
    const elbow=P(21.8,headY+3+2.65*Math.sin(t*.6),side*(7.3+1.66*Math.cos(t)))
    const tip=P(28.3,headY+1.57+3*Math.sin(t+.2),side*(9.4+3.85*Math.sin(t)))
    limb(root,elbow,.45,brown)
    limb(elbow,tip,.29,leg)
    limb(tip,P(30,tip.y-.74,side*(9.4+3.85*Math.sin(t))),.41,shell)
    for(let j=-1;j<=1;j++){
      const step=(gait+(side*(j===0?-1:1)>0 ? .5 : 0))%1
      const swing=clamp((step-.6)/.4,0,1)
      const stride=effort*(swing?-5.4*Math.cos(Math.PI*swing):5.4-18*step)
      const raised=effort*Math.sin(Math.PI*swing)
      const hip=P(2.25+2.53*j,h-1.24,side*1.16)
      const coxa=P(2.45+3.5*j,h-2.58,side*4.25)
      const knee=P(1+9.4*j+.33*stride,h+3.41+raised,side*(10.08-1.32*j))
      const zz=side*(15-1.75*j-2.11*raised)
      const foot=P(j*14.52+stride,.85+3.55*raised,zz)
      const claw=P(j*14.52+stride+(j||-.7)*3.2,.32+3.66*raised,zz+side*2.33)
      limb(hip,coxa,1.13,brown)
      limb(coxa,knee,.89,leg)
      limb(knee,foot,.61,brown)
      limb(foot,claw,.41,leg)
      r.shell.add(knee,.77,.77,.77,shell)
      shadowAt(r,foot.x,foot.z,4,2.28,yaw)
      shadowAt(r,knee.x+1,knee.z-2,6.5,3.65,yaw)
    }
  }
  if(a.load){
    const cargo=a.load==='sugar'?0xffaa23:0xe67146
    r.stone.add(P(22,h-1.8,0),4.15,3.71,3.8,cargo,yaw)
    ball(22,h+.7,0,2.4,1.32,2.3,0xffdb9e)
  }
}

function food(r,f,a){
  const portion=f.amount/f.max
  const x=f.x,z=f.y
  const near=clamp((Math.hypot(a.x-x,a.y-z)-13)/45,.23,1)
  const scale=(.64+.36*portion)*near
  if(f.kind==='sugar'){
    if(f.name==='Honeydew'){
      shadowAt(r,x,z,11*scale,7*scale)
      r.shell.add(v(x,2*scale,z),8*scale,4*scale,7*scale,0xdbe768)
      return
    }
    // A split stone fruit. Put the accessible edge, rather than its pit, on
    // the harvest coordinate. The main shape stays put while the ant feeds.
    const plum=f.name==='Plum'
    const R=(plum?21:27)*(.66+.34*portion)
    const Z=z-R*.86
    const size=R*clamp((Math.hypot(a.x-x,a.y-Z)-7)/(R*.58),.28,1)
    const face=new Quaternion().setFromAxisAngle(v(1,0,0),.42)
    const P=(dx,y,dz)=>v(dx,y,dz).multiplyScalar(size).applyQuaternion(face).add(v(x,.43*size,Z))
    const lobe=(dx,y,dz,w,h,d,color)=>r.shell.add(P(dx,y,dz),w*size,h*size,d*size,color,face)
    shadowAt(r,x+2,Z-2,size*1.43,size*1.25)
    lobe(0,-.25,0,1.03,.53,.97,plum?0x662441:0xb83012)
    lobe(-.01,-.04,.025,.99,.37,.93,plum?0xaf5272:0xee7222)
    lobe(-.01,.12,.03,.925,.244,.875,plum?0xffbc62:0xffb343)
    lobe(-.09,.255,0,.55,.129,.62,0xcd5128)
    lobe(-.13,.335,.03,.33,.165,.52,0x88391e)
    for(let i=0;i<13;i++){
      const u=i/12
      const dx=.28*Math.sin(11*i),dz=-.38+.76*u
      const y=.335+.16*Math.sqrt(Math.max(0,1-(dx/.33)**2-(dz/.52)**2))
      lobe(dx-.13,y,dz,.041,.026,.095,i%2?0x632910:0xab5423)
    }
    for(let i=0;i<21;i++){
      const t=turn*i/21,dx=Math.cos(t),dz=Math.sin(t)
      stick(r.limbs,P(dx*.37-.08,.36,dz*.44),P(dx*(.6+.16*Math.cos(11*i)),.31,dz*.63),
        size*.023,i%3?0xe67921:0xffd05e)
    }
    for(let i=0;i<7;i++){
      const t=i*1.73,drop=.022+.023*Math.sin(t)**2
      lobe(.79*Math.cos(t),.244,.742*Math.sin(t),drop,drop,drop,0xffda8c)
    }
  }else{
    const big=f.heavy
    const body=(big?25:16)*scale
    shadowAt(r,x+4,z,body*1.9,body*1.16)
    r.shell.add(v(x+body*.75,5*scale,z),body*.5,body*.43,body*.51,0x2e261e)
    for(const side of [-1,1]){
      r.shell.add(v(x-body*.24,body*.24,z+side*body*.25),body*.93,body*.5,body*.32,
        big?0x256951:0xad794e)
      for(let i=-1;i<=1;i++){
        const p=v(x+i*body*.48,body*.2,z)
        const q=v(p.x+i*body*.16,p.y+1,z+body*side*.77)
        stick(r.limbs,p,q,.93,0x352011)
        stick(r.limbs,q,v(q.x+body*.22,1,q.z+side*.2*body),.62,0x5c3625)
      }
    }
  }
}

// A stable lattice follows the camera. Keep a low corridor between eye and
// subject so a tall plant or nearby stone cannot obscure the selected worker.
// Reuse the plan view's shorelines and gradients, with a separate texture
// so the moving water never requires uploading the entire yard again.
function waterways(r,s,x,z){
  const coast=s.habitat==='coast'
  if(!coast&&s.habitat!=='creek'){
    if(r.water)r.water.visible=false
    return
  }
  if(!r.water){
    const surface=document.createElement('canvas')
    surface.width=1600;surface.height=1100
    const map=new CanvasTexture(surface)
    map.colorSpace=SRGBColorSpace
    r.water=new Mesh(new PlaneGeometry(3200,2200),
      new MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    r.water.rotation.x=-Math.PI/2
    r.water.renderOrder=1
    r.scene.add(r.water)
  }
  const phase=s.ecology.age%150
  const rise=clamp(coast?(phase-60)/30:(phase-65)/35,0,1)
  // The ocean shape translates as a whole, the river widens around its bed.
  const level=coast?1:Math.round(rise*64)/64
  const state=s.habitat+'/'+level
  if(r.waterState!==state){
    const map=r.water.material.map
    const c=map.image.getContext('2d')
    c.setTransform(.5,0,0,.5,0,0)
    c.clearRect(0,0,3200,2200)
    if(coast)drawSea(c,s,level)
    else drawRiver(c,s,level)
    map.needsUpdate=true
    r.waterState=state
  }
  r.water.visible=true
  r.water.position.set(1600,.26,1100+(coast?210*(1-rise):0))
  if(coast){
    const wall=s.ecology.secured
    for(const [i,[X,Z,angle]] of rim.entries()){
      if(Math.hypot(x-X,z-Z)>440)continue
      const yaw=new Quaternion().setFromAxisAngle(up,-angle)
      if(wall)r.stone.add(v(X,.42,Z),10,6,7,i%2?0xefd8b8:0xffdeac,yaw)
      else r.stone.add(v(X,.4,Z+3*Math.sin(i*21)),8,1.4,2+i%3,i%3?0x595327:0x7c5c30,yaw)
    }
  }
}

function landscape(r,s,a){
  const x=a.x,z=a.y
  r.base.visible=x<520||z<520||x>2680||z>2040
  waterways(r,s,x,z)
  r.alarm.visible=!!s.incursion
  if(s.incursion){
    const entry=s.incursion.entry
    r.alarm.position.set(entry.x,.43,entry.y)
    r.alarm.scale.setScalar(76+8*Math.sin(s.time*4))
  }
  const house=s.habitat==='house'
  for(const o of s.obstacles){
    if(Math.hypot(x-o.x,z-o.y)>o.r+510)continue
    const height=o.r*(house ? .23 : .56)*clamp((Math.abs(o.x-x)+Math.max(0,z-o.y)-o.r*.56)/(o.r*.49),.12,1)
    r.stone.add(v(o.x,-height*.22,o.y),o.r,height,o.r,house?0xab8551:0x887660)
    shadowAt(r,o.x+o.r*.13,o.y-o.r*.14,o.r*1.38,o.r*1.23)
  }
  const gates=[s.home]
  if(s.shaft)gates.push(s.shaft)
  if(s.rival?.seen)gates.push(s.rival)
  for(const p of gates){
    if(Math.hypot(x-p.x,z-p.y)>410)continue
    for(let i=0;i<92;i++){
      const angle=i*2.4, radius=25+Math.cos(i*83)*5
      const size=2.5+1.55*Math.cos(i*7)
      r.stone.add(v(p.x+radius*Math.cos(angle),.38,p.y+radius*Math.sin(angle)),size,size*(.9+.46*Math.cos(i*6)),size,i%2?0xb97539:0x98502b)
    }
  }
  for(let i=Math.floor(x/24)-14;i<Math.floor(x/24)+15;i++){
    for(let j=Math.floor(z/24)-19;j<Math.floor(z/24)+6;j++){
      let rng=(Math.imul(i,7347339)^Math.imul(j,2383317)^s.seed)
      const rand=()=>((rng=Math.imul(rng,1664525)+1013904223|0)>>>0)/4294967296
      const X=i*24+rand()*22,Z=j*24+rand()*22
      const d=Math.hypot(X-x,Z-z)
      if(d>(r.low?310:436) || Z>z+70 || Math.abs(X-x)>(z-Z)*.82+114 ||
        gates.some(p=>Math.hypot(X-p.x,Z-p.y)<40))continue
      // Keep the driftwood crossing clear of procedural stones and reeds.
      if(s.habitat==='creek'&&Math.abs(X-910)<38&&Math.abs(Z-1410)<180)continue
      const gravel=rand()
      if(gravel<.77&&(!r.low||d<175)){
        const size=.29+rand()**3*3.5
        r.stone.add(v(X,0,Z),size*1.24,size*.69,size,house?0xd2a96c:gravel<.52?0xa87752:0x866045)
        if(d<170)shadowAt(r,X+size*.27,Z-size*.3,size*2.3,size*1.58)
      }
      if(house||(X>1820&&X<2280)||gravel<.82||
         (s.habitat==='coast'&&beach({x:X,y:Z}))||
         (s.habitat==='creek'&&riverWet({x:X,y:Z})))continue
      const tall=clamp((Math.abs(X-x)+Math.max(0,z-Z)-48)/82,0,1)
      if(tall<.07)continue
      const arid=s.habitat==='desert'||s.habitat==='coast'
      for(let k=0;k<(r.low?4:6);k++){
        const lean=rand()*turn
        const length=tall*(11+rand()*57)*(arid ? .48 : 1)
        const sway=1+.11*Math.sin(s.time*1.8+i+j)
        const root=v(X,0,Z)
        const tip=v(X+Math.sin(lean)*length*.52*sway,length,Z+Math.cos(lean)*length*.42)
        const thick=tall*(1.4+rand()*3.1)
        const axis=tip.clone().sub(root)
        const bend=new Quaternion().setFromUnitVectors(up,axis.clone().normalize())
        bend.multiply(new Quaternion().setFromAxisAngle(up,lean))
        r.blade.add(root.lerp(tip,.5),thick,axis.length(),thick,arid?0xb4a24d:k%2?0x537e34:0x91a836,bend)
      }
      if(d<220)shadowAt(r,X,Z,19*tall,16*tall)
    }
  }
  for(const f of s.foods){
    if(f.seen&&f.amount&&Math.hypot(f.x-x,f.y-z)<460)food(r,f,a)
  }
}

function refreshGround(r,s){
  const state=[s.seed,s.habitat,s.rooms,s.shaft?.x,s.rival?.seen,s.ecology?.phase,s.ecology?.secured,s.ecology?.swept,s.ecology?.guarded,Math.round(s.heat*5)].join('/')
  if(state===r.state)return
  const c=r.map.image.getContext('2d')
  if(r.reduced)c.setTransform(.5,0,0,.5,0,0)
  drawYard(c,s)
  drawBiome(c,s)
  drawShaft(c,s)
  if(s.ecology&&s.habitat!=='coast'&&s.habitat!=='creek')drawHabitat(c,s,p=>p,1)
  if(s.habitat==='creek'){
    c.fillStyle=s.ecology.secured?'#819355':'#93663e'
    c.beginPath()
    c.ellipse(1000,930,72,49,0,0,turn)
    c.fill()
  }
  r.map.needsUpdate=true
  r.state=state
}

// Sample real display intervals, never accelerated game time. Ignore isolated
// startup spikes. A longer recovery window prevents switching back and forth.
function quality(r,dt){
  if(r.reduced)return
  if(!r.samples)r.samples=[]
  if(dt<=0||dt>.25)return
  r.samples.push(dt)
  const count=r.low?90:12
  if(r.samples.length<count)return
  const seconds=r.samples.reduce((a,b)=>a+b,0)-Math.max(...r.samples)
  const fps=(count-1)/seconds
  if(!r.low&&fps<20)r.low=true
  else if(r.low&&fps>52)r.low=false
  r.samples.length=0
}

function render(r,canvas,s,a,dt,keys,still){
  quality(r,dt)
  const aspect=(canvas.clientWidth||960)/(canvas.clientHeight||540)
  // Spend a single high-resolution frame when pausing to study the animal.
  const limit=still?1240:r.reduced?480:r.low?576:1240
  const pixels=still?960000:r.reduced?129600:r.low?187000:960000
  const w=Math.max(1,Math.round(Math.min(canvas.clientWidth*devicePixelRatio||960,limit,Math.sqrt(pixels*aspect))))
  const h=Math.max(1,Math.round(w/aspect))
  if(w!==canvas.width||h!==canvas.height)r.renderer.setSize(w,h,false)
  r.camera.aspect=aspect
  r.camera.updateProjectionMatrix()
  refreshGround(r,s)
  if(r.world!==s||r.follow!==a||Math.abs(r.time-s.time)>1){
    r.track.set(a.x,7,a.y)
    r.world=s
    r.follow=a
    r.poses.clear()
    r.lead=v(0,0,0)
  }
  const driving=keys&&['w','a','s','d'].some(k=>keys.has(k))
  // Look a short distance down the actual path. Keep the world axes fixed
  // for steering and bound drift through reversals or accelerated travel.
  const old=r.poses.get(a)
  const aim=v(a.x,7,a.y)
  if(old&&s.time>old.time){
    const direction=v(a.x-old.x,0,a.y-old.y)
    const look=direction.multiplyScalar(.28/(s.time-old.time)).clampLength(0,driving?10:16)
    r.lead.lerp(look,1-Math.exp(-Math.max(0,dt)*5))
  }
  if(!still)r.track.lerp(aim.clone().add(r.lead),1-Math.exp(-Math.max(0,dt)*(driving?15:10)))
  r.track.sub(aim).clampLength(0,13).add(aim)
  r.time=s.time
  const distance=clamp(1/aspect,1,1.85)
  r.camera.position.copy(r.track).add(v(0,48*distance,100*distance))
  r.camera.lookAt(r.track)
  for(const g of r.groups)g.begin()
  worker(r,s,a)
  for(const b of s.ants){
    if(b===a||b.inside||(b.rival&&!b.visible)||Math.hypot(a.x-b.x,a.y-b.y)>460)continue
    worker(r,s,b)
  }
  landscape(r,s,a)
  for(const g of r.groups)g.finish()
  r.renderer.render(r.scene,r.camera)
}

export function field3D(canvas,s,dt,keys,reduced=false,still=false){
  const a=s.ants.find(p=>p.id===s.player)
  if(!a||a.inside||!canvas)return false
  try{
    if(!cameras.has(canvas))cameras.set(canvas,start(canvas,reduced))
    const r=cameras.get(canvas)
    if(!r||r.renderer.getContext().isContextLost())return false
    render(r,canvas,s,a,dt,keys,still)
    return true
  }catch(error){
    console.warn('3D unavailable, using overhead view',error)
    cameras.set(canvas,null)
    return false
  }
}
