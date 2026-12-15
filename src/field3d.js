import {ledge,drawSunrise} from './sunrise.js'
// The camera observes the same authoritative worker positions as the plan view.
// All animated poses, geometry and lights are transient, outside saved state.
import {
  DataTexture, RepeatWrapping, LinearFilter, LinearMipmapNearestFilter, WebGLRenderer, PerspectiveCamera, Scene, Color, Fog, HemisphereLight, DirectionalLight,
  Vector3, Quaternion, Frustum, Matrix4, Sphere, Object3D, InstancedMesh, Mesh, MeshPhongMaterial,
  MeshLambertMaterial, MeshBasicMaterial, RingGeometry, PlaneGeometry, DodecahedronGeometry,
  SphereGeometry, CylinderGeometry, BufferGeometry, Float32BufferAttribute, CanvasTexture, DoubleSide, SRGBColorSpace
} from 'three'
import {parkLight} from './park.js'
import {muddy,shore} from './natoma.js'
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

// Software drivers can execute each instance as its own draw. Flatten
// the current instances on the CPU into one indexed batch per geometry.
// The topology, normals, Phong lighting and source colors stay unchanged.
function merged(scene,source,material,limit){
  const {position,normal,color,uv}=source.attributes
  const xyz=position.array,norm=normal.array,tint=color?.array
  const n=position.count,index=source.index?.array,m=index?.length??n
  const matrix=new Matrix4(),identity=new Quaternion(),rgb=new Color()
  material.vertexColors=true
  const mesh=new Mesh(new BufferGeometry(),material)
  mesh.frustumCulled=false
  scene.add(mesh)
  let capacity=0,count=0,pos,nor,col
  function grow(){
    capacity=Math.min(limit,capacity?capacity*2:32)
    const data=new BufferGeometry()
    function attr(name,previous){
      const a=new Float32BufferAttribute(capacity*n*3,3)
      if(previous)a.array.set(previous.array)
      data.setAttribute(name,a)
      return a
    }
    pos=attr('position',pos);nor=attr('normal',nor);col=attr('color',col)
    if(uv&&material.map){
      const a=new Float32BufferAttribute(capacity*n*2,2)
      for(let i=0;i<capacity;i++)a.array.set(uv.array,i*n*2)
      data.setAttribute('uv',a)
    }
    if(index){
      const indices=new Array(m*capacity)
      for(let i=0;i<capacity;i++)for(let j=0;j<m;j++)indices[i*m+j]=index[j]+i*n
      data.setIndex(indices)
    }
    mesh.geometry.dispose()
    mesh.geometry=data
  }
  return {
    begin(){count=0},
    add(p,rx,ry,rz,value,q){
      if(count>=limit)return
      if(count===capacity)grow()
      rgb.set(value)
      const t=matrix.makeRotationFromQuaternion(q||identity).elements
      const P=pos.array,N=nor.array,C=col.array
      const ix=rx?1/rx:0,iy=ry?1/ry:0,iz=rz?1/rz:0
      let j=count++*3*n
      for(let i=0;i<3*n;i+=3,j+=3){
        const x=xyz[i]*rx,y=xyz[i+1]*ry,z=xyz[i+2]*rz
        P[j]=t[0]*x+t[4]*y+t[8]*z+p.x
        P[j+1]=t[1]*x+t[5]*y+t[9]*z+p.y
        P[j+2]=t[2]*x+t[6]*y+t[10]*z+p.z
        const a=norm[i]*ix,b=norm[i+1]*iy,c=norm[i+2]*iz
        N[j]=t[0]*a+t[4]*b+t[8]*c
        N[j+1]=t[1]*a+t[5]*b+t[9]*c
        N[j+2]=t[2]*a+t[6]*b+t[10]*c
        C[j]=rgb.r*(tint?tint[i]:1)
        C[j+1]=rgb.g*(tint?tint[i+1]:1)
        C[j+2]=rgb.b*(tint?tint[i+2]:1)
      }
    },
    finish(){
      mesh.visible=!!count
      if(!count)return
      mesh.geometry.setDrawRange(0,count*m)
      for(const a of [pos,nor,col]){
        a.clearUpdateRanges()
        a.addUpdateRange(0,count*n*3)
        a.needsUpdate=true
      }
    }
  }
}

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

// A continuous, slightly tapered abdomen. Shallow ridges separate the
// tergites. Shared normals keep a highlight moving across the plated shell.
function gaster(detail){
  const pos=[],indices=[],colors=[]
  const shape=[[-1,.02],[-.94,.31],[-.79,.57],[-.67,.705],[-.64,.682],[-.61,.742],
    [-.38,.9],[-.28,.947],[-.25,.912],[-.22,.97],[.01,.997],[.16,1],[.19,.96],[.22,.997],
    [.39,.949],[.57,.86],[.6,.81],[.63,.816],[.8,.639],[.93,.386],[1,.035]]
  for(let i=0;i<shape.length;i++){
    const [x,r]=shape[i],edge=[4,8,12,16].includes(i)
    for(let j=0;j<detail;j++){
      const a=turn*j/detail
      pos.push(x,Math.cos(a)*r-.085*x,Math.sin(a)*r)
      colors.push(...(edge?[.75,.61,.5]:[1,1,1]))
      if(i){
        const u=i*detail+j,b=i*detail+(j+1)%detail
        indices.push(u-detail,b-detail,u,b-detail,b,u)
      }
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// The plan map has roughly one texel per world unit. Fine soil needs a
// shorter wavelength. Bake one tile of lit grit on lens creation. Mipmaps
// suppress aliasing while walking and away from the focal plane.
function gritTexture(){
  const size=512,mask=size-1,area=size**2
  const height=new Float32Array(area),value=new Float32Array(area)
  let seed=75243
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<24000;i++){
    const x=rand()*size,y=rand()*size
    const r=1.2+rand()**4*6.2,q=r*(.55+rand()*.5)
    const shade=(rand()-.48)*.49,angle=rand()*turn
    const sin=Math.sin(angle),cos=Math.cos(angle)
    for(let j=Math.floor(y-r);j<=y+r;j++)for(let k=Math.floor(x-r);k<=x+r;k++){
      const u=((k-x)*sin+(j-y)*cos)/r,v=((j-y)*sin-(k-x)*cos)/q
      const d=1-u*u-v*v
      if(d<=0)continue
      const at=(j&mask)*size+(k&mask)
      height[at]=height[at]*.25+Math.sqrt(d)*(.6+.23*r)
      value[at]=shade
    }
  }
  const pixels=new Uint8Array(area*4)
  for(let i=0;i<area;i++){
    const h=height[i]
    const light=height[(i+1)&(area-1)]-height[(i+size)&(area-1)]
    const occ=Math.max(0,height[(i+size*2-3)&(area-1)]-h)
    const tone=clamp(.5+value[i]+light*.17-occ*.12+h*.05+(rand()-.5)*.17,.13,1)
    pixels.fill(tone*255,i*4,i*4+3)
    pixels[i*4+3]=255
  }
  // Combine two spatial scales once. A single filtered texture lookup
  // keeps the foreground affordable on software WebGL.
  const copy=pixels.slice()
  for(let i=0;i<area;i++){
    const j=((i*2)&mask)+((Math.floor(i/size)*2)&mask)*size
    const mix=copy[i*4]*.61+copy[j*4]*.39
    pixels.fill(mix,i*4,i*4+3)
  }
  const grit=new DataTexture(pixels,size,size)
  grit.wrapS=grit.wrapT=RepeatWrapping
  grit.magFilter=LinearFilter
  grit.minFilter=LinearMipmapNearestFilter
  grit.generateMipmaps=true
  grit.needsUpdate=true
  return grit
}

function mineral(material,grit,rocks=false){
  material.onBeforeCompile=shader=>{
    shader.uniforms.grit={value:grit}
    if(rocks){
      shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          site = (instanceMatrix * vec4(position,1.)).xyz;
        #else
          site = position;
        #endif
      `)
      shader.fragmentShader='varying vec3 site;\n'+shader.fragmentShader
    }
    shader.fragmentShader='uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      ${rocks?`
        vec2 pos = site.xz + site.y * vec2(-.29,.34);
        float dust = (1.-smoothstep(.5,.75,vColor.r));
        diffuseColor.rgb *= mix(1.,mix(.44,.97,smoothstep(-1.,6.,site.y)),dust);
      `:`
        vec2 pos = vMapUv * vec2(3200.,2200.);
        float dust = .72;
      `}
      float grain = texture2D(grit,pos/135.).r;
      diffuseColor.rgb *= max(.24,1.+(grain-.5)*2.32*dust);
    `)
  }
  return material
}

// Use the actual supporting planes of the nest pebbles. A circular or
// hemispherical proxy would make toes visibly hover over their facets.
export function footholds(geometry){
  const p=geometry.attributes.position,n=geometry.attributes.normal
  const faces=[]
  for(let i=0;i<n.count;i+=3){
    const normal=new Vector3().fromBufferAttribute(n,i)
    if(faces.some(f=>f.normal.dot(normal)>.999))continue
    const offset=normal.dot(new Vector3().fromBufferAttribute(p,i))
    faces.push({normal,offset})
  }
  const pebbles=[]
  return {
    reset(){pebbles.length=0},
    add(x,y,z,w,h,d){pebbles.push({x,y,z,w,h,d})},
    top(x,z){
      let height=0
      for(const p of pebbles){
        const a=(x-p.x)/p.w,b=(z-p.z)/p.d
        if(a*a+b*b>1)continue
        let top=1,bottom=-1
        for(const {normal:m,offset} of faces){
          const s=offset-m.x*a-m.z*b
          if(s<0&&m.y===0){top=-1;break}
          if(m.y>0)top=Math.min(top,s/m.y)
          else if(m.y<0)bottom=Math.max(bottom,s/m.y)
        }
        if(top>=bottom&&top>0)height=Math.max(height,p.y+top*p.h)
      }
      return height
    }
  }
}

function start(canvas,reduced){
  const context=canvas.getContext('webgl2',{antialias:!reduced,alpha:false})
  if(!context)return null
  const renderer=new WebGLRenderer({canvas,context})
  const camera=new PerspectiveCamera(40,1,5,1300)
  const scene=new Scene()
  const assemble=reduced?merged:batch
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
  const grit=gritTexture()
  const earth=mineral(new MeshBasicMaterial({map}),grit)
  const smooth=new MeshBasicMaterial({map})
  const terrain=new Mesh(new PlaneGeometry(3200,2200),earth)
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
  const shell=assemble(scene,new SphereGeometry(1,reduced?10:16,reduced?7:10),chitin,900)
  const plates=chitin.clone()
  plates.vertexColors=true
  const abdomen=assemble(scene,gaster(reduced?12:18),plates,50)
  const far=assemble(scene,new SphereGeometry(1,7,5),chitin,1200)
  const limbs=assemble(scene,new CylinderGeometry(.75,1,1,6),chitin,1500)
  const rock=new DodecahedronGeometry(1,0)
  const contacts=footholds(rock)
  const stone=assemble(scene,rock,mineral(new MeshLambertMaterial(),grit,true),1200)
  const blade=assemble(scene,grassBlade(),new MeshLambertMaterial({side:DoubleSide}),1400)
  const disk=document.createElement('canvas')
  disk.width=disk.height=64
  const c=disk.getContext('2d')
  const g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#ffffffeb');g.addColorStop(.51,'#ffffff82');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,64,64)
  const shadow=assemble(scene,new PlaneGeometry(2,2).rotateX(-Math.PI/2),
    new MeshBasicMaterial({map:new CanvasTexture(disk),transparent:true,opacity:.72,depthWrite:false}),1600)
  return {reduced,contacts,earth,smooth,terrain,low:reduced,scene,renderer,camera,map,base,alarm,shell,limbs,stone,blade,shadow,
    far,abdomen,frustum:new Frustum(),projection:new Matrix4(),bounds:new Sphere(),
    groups:[shell,limbs,stone,blade,shadow,far,abdomen],poses:new WeakMap(),track:new Vector3()}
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

function visible(r,x,y,z,radius){
  r.bounds.center.set(x,y,z)
  r.bounds.radius=radius
  return r.frustum.intersectsSphere(r.bounds)
}

// Alternating tripods. The foot stays in world space during stance, even
// while slowing down or turning. A large turn, missed step or unreachable
// foothold starts a new contact instead of stretching the limb.
const segmentLengths=[[12.1,13.1],[8.2,10.1],[9.7,11.9]]
export function legPose(P,h,pair,side,gait,effort,last,top){
  const phase=(gait+(side*(pair===0?-1:1)>0 ? .5 : 0))%1
  const swing=clamp((phase-.6)/.4,0,1)
  const stride=effort*(swing?-5.4*Math.cos(Math.PI*swing):5.4-18*phase)
  const lift=effort*Math.sin(Math.PI*swing)
  const hip=P(2.25+2.53*pair,h-1.24,side*1.16)
  const coxa=P(2.45+3.5*pair,h-2.58,side*4.25)
  const [femur,tibia]=segmentLengths[pair+1]
  const x=pair*14.52+stride,z=side*(15-1.75*pair-2.11*lift)
  let foot=P(x,.62+3.55*lift,z)
  let claw=P(x+(pair||-.7)*3.2,.26+3.66*lift,z+side*2.33)
  if(top){
    const touch=top(claw.x,claw.z)
    claw.y=Math.max(claw.y,touch+.26)
    const ankle=Math.max(touch*.76,top(foot.x,foot.z),top((foot.x+claw.x)/2,(foot.z+claw.z)/2)*.88)
    foot.y=Math.max(foot.y,ankle+.62)
  }
  if(last&&phase<=.6&&last.phase<=phase&&last.foot.distanceToSquared(foot)<16&&
    last.foot.distanceToSquared(coxa)<(femur+tibia-.2)**2){
    foot=last.foot
    claw=last.claw
  }
  // Intersection of two spheres. Pick the dorsal solution in the plane
  // containing the ankle, hip and vertical rather than sliding a joint.
  const axis=foot.clone().sub(coxa)
  const d=axis.length()
  axis.multiplyScalar(1/d)
  const along=(d*d+femur*femur-tibia*tibia)/(2*d)
  const bend=up.clone().addScaledVector(axis,-axis.y).normalize()
  const knee=coxa.clone().addScaledVector(axis,along)
    .addScaledVector(bend,Math.sqrt(Math.max(0,femur*femur-along*along)))
  return {hip,coxa,knee,foot,claw,phase}
}

function worker(r,s,a,distant=false,spot={x:a.x,y:a.y,time:s.time}){
  const old=r.poses.get(a)
  const dT=spot.time-(old?.time??0)
  const live=old&&dT>=0&&dT<.7
  const travel=live?Math.hypot(spot.x-old.x,spot.y-old.y):0
  const angle=live?old.angle+clamp(Math.atan2(Math.sin(a.angle-old.angle),Math.cos(a.angle-old.angle)),-18*dT,18*dT):a.angle
  const yaw=new Quaternion().setFromAxisAngle(up,-angle)
  const gait=((live?old.gait:0)+travel/18)%1
  const effort=live?old.effort+(Number(!!a.moving)-old.effort)*Math.min(1,dT*17):0
  const feet=[]
  r.poses.set(a,{x:spot.x,y:spot.y,time:spot.time,angle,gait,effort,feet})
  const lift=Math.cos(gait*turn*2)*effort*.48
  const h=7.7+lift-(a.load ? .6 : 0)
  const shell=a.rival?0x8b311c:0x291816
  const brown=a.rival?0x923b19:0x3d2418
  const leg=a.rival?0x802710:0x2c1710
  const P=(x,y,z)=>v(x,y,z).applyQuaternion(yaw).add(v(spot.x,0,spot.y))
  const limb=(p,q,radius,color)=>{
    stick(r.limbs,p,q,radius,color)
    if(a.id!==s.player)return
    // Soft projections contact the ground at each toe.
    const x1=p.x+p.y*.55,z1=p.z-p.y*.32,x2=q.x+q.y*.55,z2=q.z-q.y*.32
    shadowAt(r,(x1+x2)/2,(z1+z2)/2,Math.hypot(z2-z1,x2-x1)*.89,radius*2.1,
      new Quaternion().setFromAxisAngle(up,-Math.atan2(z2-z1,x2-x1)))
  }
  const ball=(x,y,z,w,l,d,color)=>(distant?r.far:r.shell).add(P(x,y,z),w,l,d,color,yaw)
  // Gaster plates and a two-node waist.
  shadowAt(r,spot.x+2,spot.y-1,30,12,yaw)
  shadowAt(r,spot.x,spot.y,20,8,yaw)
  if(distant)ball(-12,h+.8,0,7.2,5.6,6,shell)
  else r.abdomen.add(P(-12,h+.8,0),7.2,5.63,6,shell,yaw)
  ball(-5.4,h-.88,0,1.85,2.04,2.08,brown)
  ball(-2.6,h-.53,0,1.76,1.87,1.71,shell)
  ball(.6,h,0,2.86,2.7,2.58,shell)
  ball(4.2,h+.44,0,3.49,3.54,3.49,shell)
  ball(7.5,h+.4,0,2.74,2.06,2,brown)
  const scan=Math.sin(spot.time*3.3+a.id)
  const headY=h+.23+scan*.27
  ball(12.6,headY,0,5.5,4.58,4.94,shell)
  for(const side of [-1,1]){
    ball(14,headY+.35,side*4.45,1.52,1.36,.91,0x090608)
    if(!distant)ball(14.5,headY+.9,side*5.22,.26,.25,.23,0xffe4ac)
    const jaw=P(18.77,headY-2.5,side*2)
    limb(P(16,headY-1.04,side*2.2),jaw,.99,brown)
    limb(jaw,P(19.7,headY-2.75,side*.4),.71,leg)
    // Geniculate antennae, sweeping independently at the elbow.
    const t=spot.time*(4.6+.6*side)+side*1.86+a.id*3
    const root=P(15.3,headY+1.33,side*2.46)
    const elbow=P(21.8,headY+3+2.65*Math.sin(t*.6),side*(7.3+1.66*Math.cos(t)))
    const tip=P(28.3,headY+1.57+3*Math.sin(t+.2),side*(9.4+3.85*Math.sin(t)))
    limb(root,elbow,.45,brown)
    limb(elbow,tip,.29,leg)
    const club=P(30.8,tip.y-1.07,side*(9.4+3.85*Math.sin(t)))
    if(distant)limb(tip,club,.41,shell)
    else{
      for(let i=0;i<3;i++){
        const start=tip.clone().lerp(club,i/3)
        limb(start,tip.clone().lerp(club,(i+1)/3),.35+i*.084,brown)
      }
    }
    for(let j=-1;j<=1;j++){
      const pose=legPose(P,h,j,side,gait,effort,live&&old.feet[feet.length],r.contacts.top)
      feet.push(pose)
      const {hip,coxa,knee,foot,claw}=pose
      limb(hip,coxa,1.13,brown)
      limb(coxa,knee,.89,leg)
      limb(knee,foot,.61,brown)
      limb(foot,claw,.41,leg)
      if(!distant)r.shell.add(knee,.77,.77,.77,shell)
      if(distant)continue
      if(a.id===s.player){
        const tip=claw.clone().sub(foot).normalize().multiplyScalar(1.45).add(claw)
        tip.y=Math.max(.18+r.contacts.top(tip.x,tip.z),tip.y)
        limb(claw,tip,.26,leg)
        if(claw.y<1)shadowAt(r,claw.x,claw.z,2.1,1.4,yaw)
      }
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
  const state=s.habitat+'/'+level+'/'+!!s.sunrise
  if(r.waterState!==state){
    const map=r.water.material.map
    const c=map.image.getContext('2d')
    c.setTransform(.5,0,0,.5,0,0)
    c.clearRect(0,0,3200,2200)
    if(coast)drawSea(c,s,level)
    else drawRiver(c,s,level)
    if(s.sunrise)drawSunrise(c)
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

// Place reed clumps directly along NHD segments, leaving the playable
// point and nest bare. Bend stems away from the center of the view.
function margin(r,s,a){
  for(let i=1;i<shore.length;i++){
    const [x,z]=shore[i-1],[u,w]=shore[i]
    const n=Math.ceil(Math.hypot(u-x,w-z)/40)
    for(let j=0;j<n;j++){
      const t=(j+.51+.25*Math.sin(3*i+42*j))/n
      const X=x+(u-x)*t,Z=z+(w-z)*t
      if(Math.hypot(X-1600,Z-775)<90||Math.hypot(X-1150,Z-1200)<105||
         Math.hypot(X-a.x,Z-a.y)>255||!visible(r,X,26,Z,50))continue
      const fade=clamp((Math.abs((X-a.x)*r.fz-(Z-a.y)*r.fx)-24)/34,0,1)
      if(fade<.16)continue
      const h=(42+14*Math.cos(2*i+j*3.7))*fade
      const root=v(X,0,Z),tip=v(X+4*fade*Math.sin(i+s.time),h,Z+h*.06)
      stick(r.limbs,root,tip,.85,0x889339)
      const end=tip.clone().add(v(0,h*.31,0))
      stick(r.limbs,tip,end,1.85,0x6f391c,2.15)
      for(let k=0;k<(r.low?4:7);k++){
        const arc=(k*2.4+i+j)
        const H=h*(.5+.37*Math.cos(k+i))
        const leaf=v(X+Math.sin(arc)*H*.8,H,Z+Math.cos(arc)*H*.8)
        const axis=leaf.clone().sub(root)
        const bend=new Quaternion().setFromUnitVectors(up,axis.clone().normalize())
        bend.multiply(new Quaternion().setFromAxisAngle(up,arc))
        r.blade.add(root.clone().lerp(leaf,.5),2,axis.length(),2,k%2?0xa1a239:0x7c842b,bend)
      }
      shadowAt(r,X,Z,11*fade,9*fade)
    }
  }
  // Tarsal impressions sample actual stance contacts. Each fades in
  // simulated time. Pausing the camera must not stamp the same leg twice.
  const marks=r.marks,pose=r.poses.get(a)
  if(r.stamp!==pose.time){
    for(const {claw} of pose.feet){
      if(claw.y>.3||!muddy(claw.x,claw.z)||marks.some(p=>p.claw===claw))continue
      marks.push({claw,time:pose.time})
    }
    r.stamp=pose.time
    while(marks.length>90||marks.length&&pose.time-marks[0].time>7)marks.shift()
  }
  for(const {claw:p,time} of marks){
    const k=clamp(1-(pose.time-time)/7,0,1)
    shadowAt(r,p.x,p.z,4*k,3*k)
    r.stone.add(v(p.x-.35,.02,p.z-.7),1.37*k,.24,.35*k,0x938160)
  }
}

function landscape(r,s,a){
  const x=a.x,z=a.y
  const {fx,fz}=r
  const across=(X,Z)=>Math.abs((Z-z)*fx-(X-x)*fz)
  const ahead=(X,Z)=>(X-x)*fx+(Z-z)*fz
  r.base.visible=x<520||z<520||x>2680||z>1680
  waterways(r,s,x,z)
  if(s.mode==='park'){
    // Cast the passing cloud in perspective without rebaking the map.
    const width=540*(1-parkLight(s.time))
    if(width>1)r.shadow.add(v(1350,.08,1210),width,1,width*.7,0x0b2737)
  }
  r.alarm.visible=!!s.incursion
  if(s.incursion){
    const entry=s.incursion.entry
    r.alarm.position.set(entry.x,.43,entry.y)
    r.alarm.scale.setScalar(76+8*Math.sin(s.time*4))
  }
  const house=s.habitat==='house'
  for(const o of s.obstacles){
    if(Math.hypot(x-o.x,z-o.y)>o.r+510||!visible(r,o.x,0,o.y,o.r*1.58))continue
    const height=o.r*(house ? .23 : .56)*clamp((across(o.x,o.y)+Math.max(0,ahead(o.x,o.y))-o.r*.56)/(o.r*.49),.12,1)
    r.stone.add(v(o.x,-height*.22,o.y),o.r,height,o.r,house?0xab8551:0x887660)
    shadowAt(r,o.x+o.r*.13,o.y-o.r*.14,o.r*1.38,o.r*1.23)
  }
  const gates=[s.home]
  if(s.shaft)gates.push(s.shaft)
  if(s.rival?.seen)gates.push(s.rival)
  for(const p of gates){
    if(Math.hypot(x-p.x,z-p.y)>410||!visible(r,p.x,0,p.y,42))continue
    for(let i=0;i<92;i++){
      const angle=i*2.4, radius=25+Math.cos(i*83)*5
      const size=2.5+1.55*Math.cos(i*7)
      const X=p.x+radius*Math.cos(angle),Z=p.y+radius*Math.sin(angle),h=size*(.9+.46*Math.cos(i*6))
      r.stone.add(v(X,.38,Z),size,h,size,i%2?0xb97539:0x98502b)
      if(Math.hypot(X-x,Z-z)<85)r.contacts.add(X,.38,Z,size,h,size)
    }
  }
  const range=r.low?14:19,span=r.bearing==null?14:range
  const south=r.bearing==null?6:range+1
  for(let i=Math.floor(x/24)-span;i<=Math.floor(x/24)+span;i++){
    for(let j=Math.floor(z/24)-range;j<Math.floor(z/24)+south;j++){
      let rng=(Math.imul(i,7347339)^Math.imul(j,2383317)^s.seed)
      const rand=()=>((rng=Math.imul(rng,1664525)+1013904223|0)>>>0)/4294967296
      const X=i*24+rand()*22,Z=j*24+rand()*22
      const d=Math.hypot(X-x,Z-z)
      if(d>(r.low?310:436) || ahead(X,Z)<-70 || across(X,Z)>ahead(X,Z)*.82+114 ||
        gates.some(p=>Math.hypot(X-p.x,Z-p.y)<40))continue
      if(s.sunrise&&ledge({x:X,y:Z}))continue
      // Keep the driftwood crossing clear of procedural stones and reeds.
      if(s.habitat==='creek'&&Math.abs(X-910)<38&&Math.abs(Z-1410)<180)continue
      if(s.mode==='natoma'&&muddy(X,Z))continue
      const gravel=rand()
      if(gravel<.77&&(!r.low||d<175)&&visible(r,X,0,Z,9)){
        const size=.29+rand()**3*3.5
        r.stone.add(v(X,0,Z),size*1.24,size*.69,size,house?0xd2a96c:gravel<.52?0xa87752:0x866045)
        if(d<85)r.contacts.add(X,0,Z,size*1.24,size*.69,size)
        if(d<170)shadowAt(r,X+size*.27,Z-size*.3,size*2.3,size*1.58)
      }
      if(house||(X>1820&&X<2280)||gravel<.82||
         (s.habitat==='coast'&&beach({x:X,y:Z}))||
         (s.habitat==='creek'&&riverWet({x:X,y:Z})))continue
      const tall=clamp((across(X,Z)+Math.max(0,ahead(X,Z))-48)/82,0,1)
      if(tall<.07||!visible(r,X,34,Z,67)||
        s.obstacles.some(o=>(X-o.x)**2+(Z-o.y)**2<(o.r+3)**2))continue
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
}

// At worker scale the cached overhead painted reeds lie flat. Replace the
// interior with damp earth and reflected light between the actual banks.
function wetGround(c,seed){
  let rng=seed
  const rand=()=>((rng=Math.imul(rng,1664525)+1013904223|0)>>>0)/4294967296
  const edge=new Path2D()
  for(const [x,z] of shore)edge.lineTo(x,z)
  c.save()
  c.clip(edge)
  const mud=c.createLinearGradient(840,740,1460,930)
  mud.addColorStop(0,'#383324e0')
  mud.addColorStop(.58,'#433429ed')
  mud.addColorStop(1,'#543d2bdd')
  c.fillStyle=mud
  c.fillRect(0,0,1700,2200)
  c.lineJoin='round'
  for(const [w,hue] of [[128,'#c598502a'],[52,'#ad81482e'],[21,'#a683484b']]){
    c.lineWidth=w;c.strokeStyle=hue;c.stroke(edge)
  }
  for(let i=0;i<15000;i++){
    const x=rand()*1600,z=720+rand()*1480
    if(!muddy(x,z))continue
    const a=rand()*Math.PI,r=.45+rand()**3*3
    c.beginPath()
    c.ellipse(x,z,r,r*.57,a,0,turn)
    c.fillStyle=i%3?'#221b187a':'#aa916435'
    c.fill()
    if(i%9)continue
    const width=r*4
    const sky=c.createRadialGradient(x,z,.2,x,z,width)
    sky.addColorStop(0,'#b8d2d598')
    sky.addColorStop(.6,'#849fb472')
    sky.addColorStop(1,'#352b21')
    c.fillStyle=sky
    c.beginPath()
    c.ellipse(x,z,width,r*1.8,a,0,turn)
    c.fill()
    c.lineWidth=.7
    c.strokeStyle='#2218139b';c.stroke()
    c.beginPath()
    c.ellipse(x,z,width,r*1.84,a,.14*turn,.42*turn)
    c.strokeStyle='#ded2ac8f';c.stroke()
  }
  c.restore()
}

function refreshGround(r,s){
  const state=[s.seed,s.mode,s.habitat,s.rooms,s.shaft?.x,s.rival?.seen,s.ecology?.phase,s.ecology?.secured,s.ecology?.swept,s.ecology?.guarded,s.mode==='natoma'?0:Math.round(s.heat*5)].join('/')
  if(state===r.state)return
  // Keep damp banks, water, polished tiles and the stone crossing smooth.
  r.terrain.material=(s.mode==='natoma'||s.sunrise||['house','coast','creek'].includes(s.habitat))?r.smooth:r.earth
  const c=r.map.image.getContext('2d')
  if(r.reduced)c.setTransform(.5,0,0,.5,0,0)
  drawYard(c,s,false)
  if(s.mode==='natoma')wetGround(c,s.seed)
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

// The simulation ticks at 30 Hz. On faster displays use the last two
// observed poses instead of predicting a future point past a turn. Never
// blend across a worker switch, long gap, pickup, pause or teleport.
export function trackMotion(memory,a,time,dt,still){
  const last=memory.current
  const current={x:a.x,y:a.y,time,load:a.load}
  const cut=still||!last||dt>=1/30||time-last.time>1/30+1e-6||time<last.time||
    last.load!==a.load||Math.hypot(last.x-a.x,last.y-a.y)>8
  if(cut||last.time!==time){
    memory.previous=cut?null:last
    memory.current=current
    memory.elapsed=0
  }else memory.elapsed+=dt
  const prev=memory.previous
  if(!prev)return current
  const t=clamp(memory.elapsed/(time-prev.time),0,1)
  return {x:prev.x+(a.x-prev.x)*t,y:prev.y+(a.y-prev.y)*t,time:prev.time+(time-prev.time)*t}
}

// Routes are centerlines. Two passing workers on the same trail can
// occupy one point in the simulation. Show the passing sister yielding a
// lane without moving the camera subject or changing the path in play.
export function passingSpot(lanes,a,b,time){
  const dx=b.x-a.x,dz=b.y-a.y,d=Math.hypot(dx,dz)
  if(b.rival||d>=70||!b.moving){
    lanes.delete(b)
    return {x:b.x,y:b.y,time}
  }
  let lane=lanes.get(b)
  if(!lane){
    const x=-Math.sin(b.angle),z=Math.cos(b.angle)
    const across=x*dx+z*dz
    const side=Math.abs(across)<4?(z>0?-1:1):Math.sign(across)
    lane={x:x*side,z:z*side}
    lanes.set(b,lane)
  }
  const t=clamp((70-d)/45,0,1)
  const offset=clamp(23-lane.x*dx-lane.z*dz,0,24)*t*t*(3-2*t)
  return {x:b.x+lane.x*offset,y:b.y+lane.z*offset,time}
}

// Aim along the next stretch of the actual path. Looking into a bend
// avoids an abrupt half-turn precisely as the worker crosses a waypoint.
export function trailBearing(a,previous,dt){
  let x=a.x,z=a.y,remaining=80
  for(const q of a.path||[]){
    const length=Math.hypot(q.x-x,q.y-z)
    if(!length)continue
    const t=Math.min(1,remaining/length)
    x+=(q.x-x)*t;z+=(q.y-z)*t
    remaining-=length
    if(remaining<=0)break
  }
  const next=Math.hypot(x-a.x,z-a.y)>4?Math.atan2(x-a.x,a.y-z):previous??(a.angle+Math.PI/2)
  if(previous==null)return next
  const delta=Math.atan2(Math.sin(next-previous),Math.cos(next-previous))
  const cap=2.55*Math.min(dt,.12)
  return previous+clamp(delta*(1-Math.exp(-dt*6)),-cap,cap)
}

function render(r,canvas,s,a,dt,keys,still,trail){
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
    r.poses=new WeakMap()
    r.motion={}
    r.bearing=null
    r.marks=[]
    r.stamp=null
    r.lanes=new WeakMap()
    r.lead=v(0,0,0)
  }
  const driving=keys&&['w','a','s','d'].some(k=>keys.has(k))
  // Lead short movements and bound drift through reversals or accelerated travel.
  // Steering always restores a fixed north-up camera.
  const old=r.poses.get(a)
  const at=trackMotion(r.motion,a,s.time,dt,still)
  const aim=v(at.x,7,at.y)
  if(old&&at.time>old.time){
    const direction=v(at.x-old.x,0,at.y-old.y)
    const look=direction.multiplyScalar(.28/(at.time-old.time)).clampLength(0,driving?10:16)
    r.lead.lerp(look,1-Math.exp(-Math.max(0,dt)*5))
  }
  if(!still)r.track.lerp(aim.clone().add(r.lead),1-Math.exp(-Math.max(0,dt)*(driving?15:10)))
  r.track.sub(aim).clampLength(0,13).add(aim)
  r.time=s.time
  const distance=clamp(1/aspect,1,1.85)
  r.bearing=trail&&!driving?trailBearing(a,still&&old?.time!==s.time?null:r.bearing,dt):null
  // Leave room for the upcoming trail in a narrow portrait frustum.
  const heading=r.bearing==null?0:r.bearing-.57*Math.min(1,aspect)
  r.fx=Math.sin(heading)
  r.fz=-Math.cos(heading)
  const offset=r.bearing==null?100:104
  r.camera.position.copy(r.track).add(v(-r.fx*offset*distance,(trail?59:48)*distance,-r.fz*offset*distance))
  r.camera.lookAt(r.track)
  r.camera.updateMatrixWorld()
  r.frustum.setFromProjectionMatrix(r.projection.multiplyMatrices(r.camera.projectionMatrix,r.camera.matrixWorldInverse))
  for(const g of r.groups)g.begin()
  r.contacts.reset()
  landscape(r,s,a)
  worker(r,s,a,false,at)
  for(const b of s.ants){
    if(b===a||b.inside||(b.rival&&!b.visible)||Math.hypot(a.x-b.x,a.y-b.y)>460)continue
    const spot=passingSpot(r.lanes,a,b,s.time)
    if(visible(r,spot.x,7,spot.y,37))worker(r,s,b,Math.hypot(a.x-b.x,a.y-b.y)>(r.low?106:174),spot)
  }
  for(const f of s.foods){
    if(f.seen&&f.amount&&Math.hypot(f.x-a.x,f.y-a.y)<460&&visible(r,f.x,8,f.y,62))food(r,f,a)
  }
  if(s.mode==='natoma')margin(r,s,a)
  for(const g of r.groups)g.finish()
  r.renderer.render(r.scene,r.camera)
}

export function field3D(canvas,s,dt,keys,reduced=false,still=false,trail=false){
  const a=s.ants.find(p=>p.id===s.player)
  if(!a||a.inside||!canvas)return false
  try{
    if(!cameras.has(canvas))cameras.set(canvas,start(canvas,reduced))
    const r=cameras.get(canvas)
    if(!r||r.renderer.getContext().isContextLost())return false
    render(r,canvas,s,a,dt,keys,still,trail)
    return true
  }catch(error){
    console.warn('3D unavailable, using overhead view',error)
    cameras.set(canvas,null)
    return false
  }
}
