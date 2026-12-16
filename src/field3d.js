import {breeze} from './breeze.js'
import {specimen,catchSite,liftingPair} from './carrion.js'
import {frameScale} from './descent.js'
import {ledge} from './sunrise.js'
import {rampHeight,rampHit,stream} from './creek3d.js'
// The camera observes the same authoritative worker positions as the plan view.
// All animated poses, geometry and lights are transient, outside saved state.
import {
  DataTexture, RepeatWrapping, LinearFilter, LinearMipmapNearestFilter, WebGLRenderer, PerspectiveCamera, Scene, Color, Fog, HemisphereLight, DirectionalLight,
  Vector3, Quaternion, Frustum, Matrix4, Sphere, Object3D, InstancedMesh, Mesh, MeshPhongMaterial,
  MeshLambertMaterial, MeshBasicMaterial, RingGeometry, PlaneGeometry, DodecahedronGeometry,
  SphereGeometry, CylinderGeometry, ConeGeometry, BufferGeometry, Uint32BufferAttribute, Float32BufferAttribute, CanvasTexture, DoubleSide, SRGBColorSpace
} from 'three'
import {green,parkLight} from './park.js'
import {muddy,shore} from './natoma.js'
import {drawYard} from './yard.js'
import {drawBiome} from './biomes.js'
import {drawHabitat} from './habitat-view.js'
import {beach,drawRiver,riverWet} from './locality.js'
import {drawSea,rim} from './mechanics/tide.view.js'
import {drawShaft} from './entrances.js'

const cameras=new WeakMap()
const up=new Vector3(0,1,0)
const turn=2*Math.PI
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const v=(x,y,z)=>new Vector3(x,y,z)

// Software drivers can execute each instance as its own draw. Flatten
// instances on the CPU into one indexed batch for each material.
// The topology, normals, Phong lighting and source colors stay unchanged.
function merged(scene,source,material,limit,mixed=false){
  const {position,uv}=source.attributes
  const n=position.count,index=source.index?.array,m=index?.length??n
  const matrix=new Matrix4(),identity=new Quaternion(),rgb=new Color()
  material.vertexColors=true
  const mesh=new Mesh(new BufferGeometry(),material)
  mesh.frustumCulled=false
  scene.add(mesh)
  let capacity=0,count=0,used=0,pos,nor,col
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
    if(mixed){
      // Each of the indexed worker meshes uses at most six indices per vertex.
      const indices=new Uint32BufferAttribute(capacity*n*6,1)
      if(mesh.geometry.index)indices.array.set(mesh.geometry.index.array)
      data.setIndex(indices)
    }else if(index){
      const indices=new Array(m*capacity)
      for(let i=0;i<capacity;i++)for(let j=0;j<m;j++)indices[i*m+j]=index[j]+i*n
      data.setIndex(indices)
    }
    mesh.geometry.dispose()
    mesh.geometry=data
  }
  return {
    begin(){count=0;used=0},
    add(p,rx,ry,rz,value,q,shape=source){
      const {position,normal,color}=shape.attributes
      const xyz=position.array,norm=normal.array,tint=color?.array
      const end=count+position.count
      if(end>limit*n)return
      while(end>capacity*n)grow()
      if(mixed){
        const faces=shape.index.array,out=mesh.geometry.index.array
        for(let i=0;i<faces.length;i++)out[used++]=faces[i]+count
      }else used+=m
      rgb.set(value)
      const t=matrix.makeRotationFromQuaternion(q||identity).elements
      const P=pos.array,N=nor.array,C=col.array
      const ix=rx?1/rx:0,iy=ry?1/ry:0,iz=rz?1/rz:0
      let j=count*3
      count=end
      for(let i=0;i<xyz.length;i+=3,j+=3){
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
      mesh.geometry.setDrawRange(0,used)
      if(mixed){
        const index=mesh.geometry.index
        index.clearUpdateRanges()
        index.addUpdateRange(0,used)
        index.needsUpdate=true
      }
      for(const a of [pos,nor,col]){
        a.clearUpdateRanges()
        a.addUpdateRange(0,count*3)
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

// A continuous mesosoma and a slightly tapered gaster. Shallow ridges separate the
// tergites. Shared normals keep a highlight moving across the plated shell.
const middleBody=[
  // Longitudinal station, vertical radius, transverse radius, center height.
  [-2.57,.68,.71,-.51],[-2.05,1.32,1.38,-.39],[-1.26,2.21,2.04,-.19],
  [-.38,2.78,2.52,-.06],[.57,2.73,2.58,-.04],[1.44,2.51,2.37,-.17],
  [1.82,2.36,2.29,-.15],[2.35,2.87,2.76,.06],[3.1,3.18,3.18,.28],
  [4.08,3.39,3.35,.39],[4.42,3.29,3.28,.37],[4.64,3.45,3.46,.39],
  [5.69,3.31,3.38,.51],[6.41,2.97,3.03,.59],[7.11,2.27,2.33,.56],
  [7.7,1.62,1.68,.45],[8.39,1.29,1.28,.35]
]
function bodyMesh(detail,middle=false){
  const pos=[],indices=[],colors=[]
  const shape=middle?middleBody:[[-1,.02],[-.94,.31],[-.79,.57],[-.67,.705],[-.64,.682],[-.61,.742],
    [-.38,.9],[-.28,.947],[-.25,.912],[-.22,.97],[.01,.997],[.16,1],[.19,.96],[.22,.997],
    [.39,.949],[.57,.86],[.6,.81],[.63,.816],[.8,.639],[.93,.386],[1,.035]]
  for(let i=0;i<shape.length;i++){
    const [x,r,width=r,center=-.085*x]=shape[i]
    const edge=middle?(i===6||i===10):[4,8,12,16].includes(i)
    for(let j=0;j<detail;j++){
      const a=turn*j/detail
      pos.push(x,Math.cos(a)*r+center,Math.sin(a)*width)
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

function mineral(material,grit,rockShade){
  material.onBeforeCompile=shader=>{
    shader.uniforms.grit={value:grit}
    if(rockShade){
      shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          site = (instanceMatrix * vec4(position,1.)).xyz;
        #else
          site = position;
        #endif
      `)
      // The planar shadows go under a pebble. Let the pebble itself
      // receive the nearest soft contact without a second render pass.
      shader.uniforms.animal={value:rockShade}
      shader.fragmentShader='varying vec3 site; uniform vec4 animal[9];\n'+shader.fragmentShader
    }
    shader.fragmentShader='uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      ${rockShade?`
        vec2 pos = site.xz + site.y * vec2(-.29,.34);
        float dust = (1.-smoothstep(.5,.75,vColor.r));
        diffuseColor.rgb *= mix(1.,mix(.44,.97,smoothstep(-1.,6.,site.y)),dust);
        vec2 nearBody = site.xz - animal[0].xz;
        if (dot(nearBody,nearBody)<44.*44. && site.y<6.) {
          float shade = 1.;
          for (int i=0; i<9; i++) {
            vec3 d = site - animal[i].xyz;
            d.xz += vec2(.44,-.3)*d.y;
            d.y *= .63;
            shade = min(shade,dot(d,d)*animal[i].w);
          }
          diffuseColor.rgb *= mix(.22,1.,smoothstep(.06,1.,shade));
        }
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
  const faces=[],edges=[]
  for(let i=0;i<n.count;i+=3){
    const normal=new Vector3().fromBufferAttribute(n,i)
    if(normal.y>0)for(let j=0;j<3;j++){
      const a=new Vector3().fromBufferAttribute(p,i+j)
      const b=new Vector3().fromBufferAttribute(p,i+(j+1)%3)
      edges.push({a,e:b.sub(a)})
    }
    if(faces.some(f=>f.normal.dot(normal)>.999))continue
    const offset=normal.dot(new Vector3().fromBufferAttribute(p,i))
    faces.push({normal,offset})
  }
  const pebbles=[]

  // Even if both joints clear a stone, their link can pass through
  // its edge. Intersect the link's projection with the upward facets.
  // The steepest tangent from the claw clears the entire silhouette.
  function link(a,b,length,padA,padB){
    const distance=Math.hypot(b.x-a.x,b.z-a.z)
    if(distance<1e-8)return b.clone().sub(a).setLength(length).add(a)
    const span=length/distance
    const dx=(b.x-a.x)*span,dz=(b.z-a.z)*span
    const mx=a.x+dx*.5,mz=a.z+dz*.5,rx=Math.abs(dx)*.5,rz=Math.abs(dz)*.5
    let rise=(b.y-a.y)*span
    for(const p of pebbles){
      if(Math.abs(p.x-mx)>p.w+rx||Math.abs(p.z-mz)>p.d+rz)continue
      const x=(a.x-p.x)/p.w,z=(a.z-p.z)/p.d,u=dx/p.w,v=dz/p.d
      for(const {a:q,e} of edges){
        const det=u*e.z-v*e.x
        if(Math.abs(det)<1e-9)continue
        const t=((q.x-x)*e.z-(q.z-z)*e.x)/det
        if(t<=0||t>=1)continue
        const k=((q.x-x)*v-(q.z-z)*u)/det
        if(k<0||k>1)continue
        const y=p.y+p.h*(q.y+k*e.y)+padA+(padB-padA)*t
        rise=Math.max(rise,(y-a.y)/t)
      }
    }
    return v(dx,rise,dz).setLength(length).add(a)
  }

  return {
    link,
    reset(){pebbles.length=0},
    add(x,y,z,w,h,d){pebbles.push({x,y,z,w,h,d})},
    // The shell is broad enough to hit stones that a ray through its
    // centre misses. Slide a shallow bowl over their upper bounds. Its
    // curvature lets the body start rising before it meets a sharp face.
    clearance(x,z,radius){
      let height=0
      for(const p of pebbles){
        const d2=(x-p.x)**2+(z-p.z)**2
        if(d2>26*26)continue
        const curve=radius+Math.max(p.w,p.d)**2/p.h
        height=Math.max(height,p.y+p.h-d2/(2*curve))
      }
      return height
    },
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

// A cupped clipping, tapered and notched along the cut edge. The two
// sides share their silhouette but have opposite normals. Each side of
// the folded midrib catches a different amount of light as it turns.
function leafMesh(){
  const outline=[[0,.15,.15],[1.9,.31,.33],[3.2,2.87,1.92],[5.2,4.31,3.44],
    [7.9,5.04,4.17],[9,4.16,4.4],[9.73,5.26,4.26],[12.2,5.37,3.77],
    [14,4.61,2.86],[15.1,4.02,1.51],[15.65,3.68,2.26],[17.2,2.48,1.74],
    [18.41,1.53,.69],[19.67,.07,.08]]
  const pos=[],idx=[],colors=[]
  const cols=[-1,-.48,-.03,0,.03,.48,1],stride=cols.length
  for(const side of [1,-1])for(let i=0;i<outline.length;i++){
    const [y,left,right]=outline[i]
    for(let j=0;j<stride;j++){
      const u=cols[j],x=u*(u<0?left:right)
      pos.push(x+.54*Math.sin(y*.36),y,.25*Math.abs(x)+y*y*.007)
      const vein=Math.abs(u)<.04,edge=Math.abs(u)===1
      const color=vein?[.58,.73,.16]:edge?[.16,.26,.018]:[.28,.44,.035]
      const k=side===1?1:.84
      colors.push(color[0]*k,color[1]*k,color[2]*k)
      if(!i||!j)continue
      const t=pos.length/3-1,b=t-stride
      if(side===1)idx.push(b-1,b,t,b-1,t,t-1)
      else idx.push(b-1,t,b,b-1,t-1,t)
    }
  }
  // Thin veins follow the folded surface on both sides of the clipping.
  for(const side of [1,-1])for(const dir of [1,-1])for(const row of [3,5,7,9]){
    const start=outline[row][0]+(dir===1 ? .39 : -.21)
    const [end,left,right]=outline[row+2]
    const reach=dir*(dir===1?right:left)*.82
    const base=pos.length/3
    for(const [x,y] of [[0,start],[0,start+.28],[reach,end+.1],[reach,end]]){
      pos.push(x+.54*Math.sin(y*.36),y,.25*Math.abs(x)+y*y*.007+.13*side)
      colors.push(.53,.68,.18)
    }
    if(side===dir)idx.push(base,base+3,base+2,base,base+2,base+1)
    else idx.push(base,base+1,base+2,base,base+2,base+3)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  return geometry
}

// An asymmetric peel under a few exposed facets of flesh. The narrow
// end sits in the jaws and follows the angle of the worker's head.
function fruitBite(plum){
  const pos=[],idx=[],colors=[]
  const outline=[[-3.6,.02],[-2.83,.53],[-1.13,.91],[.45,1],[1.98,.8],[3.3,.54],[4.1,.02]]
  const rind=new Color(plum?0x5e1842:0xc03b19)
  const flesh=new Color(plum?0xffbd58:0xffa52d)
  const edge=new Color(plum?0xa3284f:0xe66524)
  const steps=14
  for(let i=0;i<outline.length;i++)for(let j=0;j<steps;j++){
    const [x,r]=outline[i],angle=j*turn/steps
    const h=Math.cos(angle),z=Math.sin(angle)
    const rough=.15*Math.sin(i*23+j*8)
    pos.push(x+rough,r*((h>0?1.7:3.07)*h+rough)+.55*r*r,r*(3.45*z+rough))
    const tint=h<-.38?rind:h<0?edge:flesh
    const k=.85+rough
    colors.push(tint.r*k,tint.g*k,tint.b*k)
    if(!i)continue
    const u=i*steps+j,b=i*steps+(j+1)%steps
    idx.push(u-steps,b-steps,u,b-steps,b,u)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  return geometry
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
  const chitin=new MeshPhongMaterial({specular:0x79675c,shininess:39})
  // All of the worker's parts use the same Phong lighting. Pack their
  // different indexed meshes into one draw on a software renderer.
  const sphere=new SphereGeometry(1,reduced?10:16,reduced?7:10)
  const packed=assemble===merged
  const shell=packed?merged(scene,sphere,chitin,3200,true):batch(scene,sphere,chitin,900)
  const plates=chitin.clone()
  plates.vertexColors=true
  const part=(shape,material,limit)=>packed?
    {add:(p,w,h,d,color,q)=>shell.add(p,w,h,d,color,q,shape)}:batch(scene,shape,material,limit)
  const abdomen=part(bodyMesh(reduced?12:18),plates,50)
  const middle=part(bodyMesh(reduced?10:14,true),plates,50)
  const far=part(new SphereGeometry(1,7,5),chitin,1200)
  const limbs=part(new CylinderGeometry(.75,1,1,6),chitin,1500)
  const points=part(new ConeGeometry(1,1,7),chitin,400)
  const leaf=part(leafMesh(),plates,50)
  const peach=part(fruitBite(false),plates,50),plum=part(fruitBite(true),plates,50)
  const prey=Object.fromEntries(['Beetle','Moth','Cricket'].map(name=>[name,part(specimen(name),plates,20)]))
  const smallPrey=packed?Object.fromEntries(Object.keys(prey).map(name=>[name,part(specimen(name,true),plates,20)])):prey
  const rock=new DodecahedronGeometry(1,0)
  const contacts=footholds(rock)
  // Three body centres and six feet. Each vec4 stores xyz and 1/r².
  const shade=new Float32Array(4*9)
  const stone=assemble(scene,rock,mineral(new MeshLambertMaterial(),grit,shade),1200)
  const blade=assemble(scene,grassBlade(),new MeshLambertMaterial({side:DoubleSide}),1400)
  const disk=document.createElement('canvas')
  disk.width=disk.height=64
  const c=disk.getContext('2d')
  const g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#ffffffeb');g.addColorStop(.51,'#ffffff82');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,64,64)
  const shadow=assemble(scene,new PlaneGeometry(2,2).rotateX(-Math.PI/2),
    new MeshBasicMaterial({map:new CanvasTexture(disk),transparent:true,opacity:.72,depthWrite:false}),1600)
  return {reduced,contacts,shade,earth,smooth,terrain,low:reduced,scene,sun,fill,renderer,camera,map,base,alarm,shell,limbs,stone,blade,shadow,points,
    far,abdomen,middle,leaf,peach,plum,prey,smallPrey,frustum:new Frustum(),projection:new Matrix4(),bounds:new Sphere(),
    groups:packed?[shell,stone,blade,shadow]:[shell,limbs,stone,blade,shadow,far,abdomen,points,middle,leaf,peach,plum,...Object.values(prey)],poses:new WeakMap(),track:new Vector3()}
}

function shadowAt(r,x,z,w,d,yaw){
  const ground=r.world?.sunrise?rampHeight(x,z):0
  r.shadow.add(v(x,ground+.09,z),w,1,d,0x210f09,yaw)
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

export function clawTip(foot,claw,bed,support,scale){
  const length=1.45*scale
  const tip=claw.clone().sub(foot).setY(0).setLength(length).add(claw)
  tip.y=Math.max(.18*scale+support(tip.x,tip.z),claw.y-.18*scale)
  return bed.link(claw,tip,length,.18*scale,.14*scale)
}

// Alternating tripods. The foot stays in world space during stance, even
// while slowing down or turning. A large turn, missed step or unreachable
// foothold starts a new contact instead of stretching the limb.
const segmentLengths=[[12.1,13.1],[8.2,10.1],[9.7,11.9]]
export function legPose(P,h,pair,side,gait,effort,last,top,scale=1,lateral=0,step,floor,frame){
  const stance=frame?.stance||P
  const phase=(gait+(side*(pair===0?-1:1)>0 ? .5 : 0))%1
  const swing=clamp((phase-.6)/.4,0,1)
  const stride=effort*(swing?-5.4*Math.cos(Math.PI*swing):5.4-18*phase)
  const lift=effort*Math.sin(Math.PI*swing)
  const hip=P(2.25+2.53*pair,h-1.24,side*1.16)
  const coxa=P(2.45+3.5*pair,h-2.58,side*4.25)
  const femur=segmentLengths[pair+1][0]*scale,tibia=segmentLengths[pair+1][1]*scale
  // Dragging workers face one another, so their gait is sideways.
  // Shorten the step across the body to keep each foot in reach.
  // At a bend the outside feet sweep further forward. The front and
  // rear also reach across in opposite directions around the thorax.
  const restX=pair*14.52,restZ=side*(15-1.75*pair)
  const x=restX+stride*(step?step.forward-restZ*step.turn:lateral?0:1)
  const z=restZ-2.11*side*lift+stride*(step?step.across+restX*step.turn:lateral*.5)
  let foot=stance(x,.62+3.55*lift,z)
  let claw=stance(x+(pair||-.7)*3.2,.26+3.66*lift,z+side*2.33)
  // On the ramp each foot reaches the surface below its own contact.
  // The rigid body above it can pitch independently of the feet.
  if(floor){
    foot.y=floor(foot.x,foot.z)+(.62+3.55*lift)*scale
    claw.y=floor(claw.x,claw.z)+(.26+3.66*lift)*scale
  }
  if(top){
    const touch=top(claw.x,claw.z)
    claw.y=Math.max(claw.y,touch+.26*scale)
    const ankle=Math.max(touch*.76,top(foot.x,foot.z),top((foot.x+claw.x)/2,(foot.z+claw.z)/2)*.88)
    foot.y=Math.max(foot.y,ankle+.62*scale)
  }
  // A pivot can move the nominal footprint farther than a straight
  // stride. Keep a planted foot unless it would fold under the body.
  if(last&&phase<=.6&&last.phase<=phase&&
    last.foot.distanceToSquared(foot)<(step?100:16)*scale*scale&&
    (!step||side*((last.foot.z-coxa.z)*step.c-(last.foot.x-coxa.x)*step.s)>scale)&&
    last.foot.distanceToSquared(coxa)<(femur+tibia-.2*scale)**2){
    foot=last.foot
    claw=last.claw
  }else if(frame?.bed){
    // Raise the ankle over a ridge, leaving room for the lower tibia.
    // Set the foot length before solving the knee so it cannot stretch.
    const length=Math.hypot((pair||-.7)*3.2,2.33,.36)*scale
    foot.y=Math.max(foot.y,frame.bed.clearance(foot.x,foot.z,.72*scale)+.62*scale)
    const ankle=frame.bed.link(claw,foot,length,.26*scale,.62*scale)
    if(ankle.distanceToSquared(coxa)<(femur+tibia-.2*scale)**2)foot=ankle
  }
  // Intersection of two spheres. Pick the dorsal solution in the plane
  // containing the ankle, hip and vertical rather than sliding a joint.
  const axis=foot.clone().sub(coxa)
  const d=axis.length()
  axis.multiplyScalar(1/d)
  const along=(d*d+femur*femur-tibia*tibia)/(2*d)
  const bend=up.clone().addScaledVector(axis,-axis.y).normalize()
  // Rotate the front knee outward, away from the eye. The hinge still
  // lies on the same intersection, preserving both leg segment lengths.
  if(pair===1)bend.applyAxisAngle(axis,.56*side)
  const knee=coxa.clone().addScaledVector(axis,along)
    .addScaledVector(bend,Math.sqrt(Math.max(0,femur*femur-along*along)))
  return {hip,coxa,knee,foot,claw,phase}
}

// Distinctive field marks at a common viewing scale. These proportions
// are for the lens, not measurements or a species identification key.
// A role change or mate choice cannot turn a worker into another species.
const profiles={
  trail:{shell:0x241512,thorax:0x3d2418,head:0x291816,leg:0x442411,width:1.09,height:1,gaster:1,club:true,spines:1},
  guard:{shell:0x211914,thorax:0x873c18,head:0x522216,leg:0x542811,width:.94,height:.9,gaster:1.09,single:true},
  seed:{shell:0x733813,thorax:0x8f4017,head:0x863616,leg:0x643111,width:1.09,height:1.05,gaster:.98,beard:true},
  fungus:{shell:0x482012,thorax:0x6f3616,head:0x8d4219,leg:0x532711,width:1.09,height:1.02,gaster:.91,spines:3,lobes:true},
  rival:{shell:0x8b311c,thorax:0x923b19,head:0x8b311c,leg:0x802710,width:1,height:1,gaster:1,club:true}
}
export function fieldMarks(s,a){
  const species=s.lineage?.species
  return a.rival?profiles.rival:Object.hasOwn(profiles,species)?profiles[species]:profiles.trail
}

// Sugar is shown outside the jaws as a game token. Keep its gold center,
// plus a trace of the source, without revealing an undiscovered patch.
// The leafcutter bonus is credited only if this trip makes it home.
export function fieldSugar(s,a,form=fieldMarks(s,a)){
  if(a.load!=='sugar')return null
  const source=s.foods[a.source]
  const fruit=source?.seen?source.name:null
  const clipping=!!form.lobes&&a.source>=0&&a.tripRecord?.kind==='sugar'
  return {fruit,clipping}
}

// Inspectors walk the same route in the simulation. Fan them out in the
// lens, as with passing workers. Never add the queen to the simulation's
// worker list or put a brood member in a worker's food inventory.
export function convoySpot(s,a,spot,angle=a.angle){
  const h=s.searchNest
  if(!h||!a.inspecting)return spot
  const i=h.ids.indexOf(a.id)
  if(i<=0)return spot
  const escort=h.step==='escort',across=i===1?-34:34,back=24
  const dx=Math.cos(angle),dz=Math.sin(angle)
  return {x:spot.x-dx*back-dz*across,y:spot.y-dz*back+dx*across,time:spot.time,
    brood:escort&&a.inspecting==='brood'?s.brood[i-1]:null}
}

function transport(ball,limb,P,h,b){
  // The jaws cradle the middle of one passenger, crosswise. The pupa
  // already has eyes, tucked legs and a waist. The larva has no legs.
  const y=h-2.25
  if(b.stage==='egg'){
    ball(21.6,y,0,1.97,1.81,3.45,0xffedc1)
  }else if(b.stage==='larva'){
    for(let j=-3;j<=3;j++)ball(21.45+.23*j*j,y+.14*j,1.57*j,2.45-.15*j,2.3-.14*j,1.6,0xfce2b6)
    ball(24.8,y+.48,5,1.41,1.49,1.19,0xe3a55c)
  }else{
    const tint=b.progress>.68?0xebb679:0xffe4ad
    ball(22,y,-4.5,2.81,2.49,3.79,tint)
    ball(22,y,.65,1.92,1.99,2.58,tint)
    ball(22,y,4.53,2.87,2.4,2.7,tint)
    for(const side of [-1,1]){
      ball(22+2.42*side,y+.89,5,.5,.62,.72,b.progress>.56?0x652e20:0xe2ae76)
      for(let j=0;j<3;j++){
        const knee=P(22+side*(2.1+j*.4),y+1.17,1.14-j)
        limb(P(22+side,y+.41,1.6-j),knee,.25,0xffefcb)
        limb(knee,P(22+side*(2.1+j*.23),y+1.34,-1.73-j),.26,0xffefcb)
      }
    }
  }
}

// This is the surveyed shelter, not an entrance until settlement. Three
// short marks light as scouts arrive. The ring never obscures their feet.
function shelter(r,s){
  const h=s.searchNest,{x,y}=h.goal
  if(!visible(r,x,0,y,54))return
  const gold=h.step==='escort'
  for(let i=0;i<27;i++){
    const angle=i*turn/27,q=new Quaternion().setFromAxisAngle(up,-angle)
    const c=Math.cos(angle),z=Math.sin(angle)
    const mark=i%9===0
    const color=gold?0xffe694:mark&&i/9>=h.atSite?0x386051:0x74e7ca
    r.shadow.add(v(x+c*46,.24,y+z*46),mark?6:1.94,1,mark?6:8.6,color,q)
  }
  for(let i=-4;i<=4;i++){
    const X=x+4.3*i,Z=y+Math.sin(i)*3
    shadowAt(r,X,Z,9,4)
    shadowAt(r,X,Z,8,3)
  }
}

// Turn the formation with the animal instead of snapping a follower to
// the other side of the path as the inspectors turn back for the queen.
function poseBearing(old,a,time){
  const dt=time-(old?.time??0)
  const facing=a.task==='waiting'?-1.05:a.angle
  if(!old||dt<0||dt>=.7)return facing
  // Leave time for alternating support through a reversal at 30 Hz.
  const cap=(a.inspecting||a.queen?7:11)*dt
  const delta=facing-old.angle
  return old.angle+clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-cap,cap)
}

// The centre can stand still while the feet walk an arc. Convert the
// observed displacement to body coordinates once for all six legs.
// A middle foot sits 15 units from the centre, the rear row about 17.
export function turnStep(old,spot,angle,scale,travel){
  const yaw=angle-old.angle
  if(spot.time===old.time)return old.step
  if(Math.abs(yaw)<1e-5)return null
  const dx=(spot.x-old.x)/scale,dz=(spot.y-old.y)/scale
  const c=Math.cos(angle),s=Math.sin(angle)
  const distance=Math.hypot(travel/scale,15*yaw)
  const stride=travel/scale+Math.abs(yaw)*16
  return {c,s,forward:(dx*c+dz*s)/stride,across:(dz*c-dx*s)/stride,
    turn:yaw/stride,advance:distance/18}
}

// Leave the six footholds in the horizontal walking frame. A rigid pitch
// through the thorax lifts the front on approach and the gaster on descent.
// All offsets below are in the same local units as the worker meshes.
export function crossingPose(bed,spot,yaw,ground,scale,h,rear,backY,chin,loaded){
  const fwd=v(1,0,0).applyQuaternion(yaw)
  const over=(x,bottom,radius)=>Math.max(0,
    bed.clearance(spot.x+fwd.x*x*scale,spot.y+fwd.z*x*scale,radius*scale)
      -ground-(bottom-.26)*scale)
  const back=over(rear,backY,20),front=over(12.6,chin,16)
  const middle=over(2,h-3.9,17)
  const bite=loaded?over(22,h-5.3,15):0
  const neck=(front-back)/(12.6-rear)
  const slope=loaded?Math.max(neck,(bite-back)/(22-rear)):neck
  const pitch=clamp(slope/scale,-.14,.14)
  const shift=Math.max(back-rear*pitch*scale,middle-2*pitch*scale,front-12.6*pitch*scale,
    loaded?bite-22*pitch*scale:0)
  const q=pitch?yaw.clone().multiply(new Quaternion().setFromAxisAngle(v(0,0,1),Math.asin(pitch))):yaw
  const center=v(spot.x,ground+shift+h*scale,spot.y)
  const P=(x,y,z)=>v(x*scale,(y-h)*scale,z*scale).applyQuaternion(q).add(center)
  return {q,P}
}

function worker(r,s,a,distant=false,spot={x:a.x,y:a.y,time:s.time}){
  const old=r.poses.get(a)
  const dT=spot.time-(old?.time??0)
  const live=old&&dT>=0&&dT<.7
  const travel=live?Math.hypot(spot.x-old.x,spot.y-old.y):0
  const grip=a.grip&&a.task==='drag'?s.drag:null
  const lateral=grip?Math.sign(Math.sin(grip.angle-a.angle)):0
  const angle=grip?a.angle:poseBearing(old,a,spot.time)
  const yaw=new Quaternion().setFromAxisAngle(up,-angle)
  const queen=!!a.queen
  const scale=queen?1.23:frameScale(a)
  const step=live&&!grip&&turnStep(old,spot,angle,scale,travel)
  const advance=dT===0?0:step?step.advance:travel/((lateral?9:18)*scale)
  const gait=((live?old.gait:a.inspecting ? .29*(a.id%3) : 0)+advance)%1
  const effort=live?old.effort+(Number(!!a.moving||!!step)-old.effort)*Math.min(1,dT*17):0
  const feet=[]
  r.poses.set(a,{x:spot.x,y:spot.y,time:spot.time,angle,gait,effort,feet,step})
  const lift=Math.cos(gait*turn*2)*effort*.48
  const braced=a.task==='waiting'||grip?.step==='cut'
  const pull=braced?Math.max(0,Math.sin(spot.time*4.4))**2:0
  const scoop=a.pairedAt!=null&&a.load==='protein'?clamp(1-(s.tick-a.pairedAt)/15,0,1)**2:0
  const h=7.7+lift-(a.load ? .6 : 0)+.45*pull
  const form=fieldMarks(s,a)
  const {shell,thorax,head,leg}=form
  // In leafcutters the larger workers have disproportionately broad heads.
  const large=form.lobes&&scale>1
  const width=form.width*(large?1.3:1),height=form.height*(large?1.19:1)
  const floor=s.sunrise?rampHeight:null
  const ground=floor?floor(spot.x,spot.y):0
  const support=floor?(x,z)=>Math.max(floor(x,z),r.contacts.top(x,z)):r.contacts.top
  const reach=queen?11.4:7.2*form.gaster
  const rear=(form.single?-4.27:-5.84)-reach,raised=h+(queen?1.47:form.single?1.05:.65)
  const depth=queen?7.27:5.63,widthBack=queen?8.24:6
  const scan=Math.sin(spot.time*3.3+a.id)
  const headY=h+.23+scan*.27+(large?.65:0)-pull*.99-2.15*scoop
  const origin=v(spot.x,ground,spot.y)
  const stance=(x,y,z)=>v(x*scale,y*scale,z*scale).applyQuaternion(yaw).add(origin)
  const frame={stance,bed:distant?null:r.contacts}
  // Two carriers must meet the same rigid fragment with their jaws.
  const {P,q:body}=distant||grip||braced?{P:stance,q:yaw}:
    crossingPose(r.contacts,spot,yaw,ground,scale,h,rear,raised-depth,headY-4.58*height,a.load)
  const occlude=(i,p,radius)=>{
    p.toArray(r.shade,i*4)
    r.shade[i*4+3]=1/(radius*scale)**2
  }
  if(a.id===s.player){
    occlude(0,P(2,h,0),10)
    occlude(1,P(rear,raised,0),widthBack+6)
    occlude(2,P(12.6,headY,0),10.5)
  }
  const limb=(p,q,radius,color)=>{
    stick(r.limbs,p,q,radius*scale,color)
    if(a.id!==s.player)return
    const h1=p.y-(floor?floor(p.x,p.z):0),h2=q.y-(floor?floor(q.x,q.z):0)
    const x1=p.x+h1*.55,z1=p.z-h1*.32,x2=q.x+h2*.55,z2=q.z-h2*.32
    shadowAt(r,(x1+x2)/2,(z1+z2)/2,Math.hypot(z2-z1,x2-x1)*.89,radius*scale*2.1,
      new Quaternion().setFromAxisAngle(up,-Math.atan2(z2-z1,x2-x1)))
  }
  const ball=(x,y,z,w,l,d,color)=>(distant?r.far:r.shell).add(P(x,y,z),w*scale,l*scale,d*scale,color,body)
  shadowAt(r,spot.x+2,spot.y-1,30*scale,12*scale,yaw)
  shadowAt(r,spot.x,spot.y,20*scale,8*scale,yaw)
  if(distant)ball(rear,raised,0,reach,depth,widthBack,shell)
  else r.abdomen.add(P(rear,raised,0),reach*scale,depth*scale,widthBack*scale,shell,body)
  if(form.single){
    // A single upright petiolar scale in Formica.
    ball(-3.5,h+.22,0,1.29,3.15,2.34,thorax)
  }else{
    ball(-5.48,h-.46,0,1.73,1.93,2.08,thorax)
    ball(-2.56,h-.18,0,1.49,2.21,1.66,thorax)
  }
  if(distant)ball(2.94,h+.12,0,5.59,3.23,3.2,thorax)
  else r.middle.add(P(0,h,0),scale,scale,scale,thorax,body)
  if(queen){
    // A broad, high flight-muscle case on the wingless founding queen.
    ball(3.7,h+1.77,0,5.28,4.29,4.33,thorax)
    for(const side of [-1,1])ball(2.76,h+2.64,side*3.85,1.84,.73,.61,0x9c592c)
  }
  if(queen||a.inspecting){
    const color=queen||a.inspecting==='queen'?0xffe694:0x74e7ca
    for(const side of [-1,1]){
      const p=stance(rear,.22,side*(widthBack+5))
      r.shadow.add(p,10*scale,1,3.66*scale,color,yaw)
    }
  }
  ball(12.6,headY,0,5.5,4.58*height,4.94*width,head)
  for(const side of [-1,1]){
    if(!distant&&form.lobes)ball(10.96,headY+1.07,side*2.51*width,4.02,3.73*height,2.98*width,head)
    ball(14,headY+.35,side*4.45*width,1.4,1.27,.87,0x090608)
    if(!distant)ball(14.5,headY+.9,side*(4.45*width+.72),.26,.25,.23,0xffe4ac)
    const jaw=P(18.77+pull*.47,headY-2.5,side*(2+.41*pull))
    limb(P(16,headY-1.04,side*2.2*width),jaw,large?1.37:.99,form.lobes?0x33170f:head)
    limb(jaw,P(19.7,headY-2.75,side*.4),large?1.06:.71,form.lobes?0x24100c:leg)
    if(!distant&&form.spines){
      const tooth=(x,y,length,spread)=>{
        const base=P(x,h+y,side*1.59),tip=P(x-length*.67,h+y+length,side*spread)
        stick(r.points,base,tip,1.21*scale,thorax)
      }
      if(form.spines===3){
        tooth(5.85,1.8,5.04,4.96)
        tooth(3.22,1.8,3.86,3.94)
        tooth(.25,1.2,4.18,3.75)
      }else tooth(.28,1.05,2.71,2.88)
    }
    // Curved basket of hairs under the harvester's chin.
    if(form.beard&&a.id===s.player){
      for(let j=0;j<5;j++){
        const x=11.55+j*1.02,z=side*(1.42+.32*Math.cos(j))
        const bottom=P(x+.64,headY-6.37+.25*Math.cos(j),z*.81)
        stick(r.limbs,P(x,headY-2.95,z),bottom,.135*scale,0x592614)
        stick(r.points,bottom,P(x+1.67,headY-6.56,z*.52),.116*scale,0x6d370f)
      }
    }
    // Anchor the elbow on a fixed-length scape. The distal segment sweeps
    // wider in front of the animal, dipping toward the soil when unloaded.
    const t=spot.time*(4.6+.6*side)+side*1.86+a.id*3
    const probe=a.load||spot.brood||grip?0:Math.max(0,Math.cos(t*.68))**2
    const root=P(15.3,headY+1.33,side*2.46*width)
    const ray=(angle,pitch)=>v(Math.cos(angle)*Math.cos(pitch),Math.sin(pitch),
      side*Math.sin(angle)*Math.cos(pitch)).applyQuaternion(body)
    const scape=ray(.95+.19*Math.cos(t),.45+.15*Math.sin(t*.6)-probe*.34)
    const elbow=root.clone().addScaledVector(scape,8.65*scale)
    const sweep=grip ? .73+.21*Math.sin(t):.19+.47*Math.sin(t)
    const down=ray(sweep,-.56+.22*Math.sin(t+.2)-probe*.27)
    const tip=elbow.clone().addScaledVector(down,8.16*scale)
    const club=elbow.clone().addScaledVector(down,10.85*scale)
    tip.y=Math.max(tip.y,support(tip.x,tip.z)+.82*scale)
    club.y=Math.max(club.y,support(club.x,club.z)+.42*scale)
    limb(root,elbow,.45,thorax)
    limb(elbow,tip,.29,leg)
    if(distant||!form.club)limb(tip,club,.31,leg)
    else{
      for(let i=0;i<3;i++){
        const start=tip.clone().lerp(club,i/3)
        limb(start,tip.clone().lerp(club,(i+1)/3),.38+i*.115,thorax)
      }
    }
    for(let j=-1;j<=1;j++){
      // At a heavy find keep the rear feet planted. Alternate tiny
      // forefoot adjustments while working the loose portion with the jaws.
      const reach=braced&&j===1
      const pose=legPose(P,h,j,side,reach?spot.time*4.4/turn:gait,
        reach ? .22 : effort,live&&old.feet[feet.length],r.contacts.top,scale,lateral,reach?null:step,floor,frame)
      feet.push(pose)
      const {hip,coxa,knee,foot,claw}=pose
      limb(hip,coxa,1.13,thorax)
      limb(coxa,knee,.89,leg)
      limb(knee,foot,.61,thorax)
      limb(foot,claw,.41,leg)
      if(!distant)r.shell.add(knee,.77*scale,.77*scale,.77*scale,leg)
      if(distant)continue
      if(a.id===s.player){
        occlude(2+feet.length,foot.clone().lerp(claw,.55),3.1)
        const tip=clawTip(foot,claw,r.contacts,support,scale)
        limb(claw,tip,.26,leg)
        if(claw.y-(floor?floor(claw.x,claw.z):0)<1)shadowAt(r,claw.x,claw.z,2.1*scale,1.4*scale,yaw)
      }
      shadowAt(r,foot.x,foot.z,4*scale,2.28*scale,yaw)
      shadowAt(r,knee.x+1,knee.z-2,6.5*scale,3.65*scale,yaw)
    }
  }
  if(spot.brood){
    transport(ball,limb,P,headY,spot.brood)
    const p=P(22,0,0)
    shadowAt(r,p.x,p.z,5,9,yaw)
  }
  if(!a.load)return
  const bite=P(22,h-1.8-2.15*scoop,0)
  shadowAt(r,bite.x+1,bite.z,5.4*scale,4.4*scale,yaw)
  if(a.load!=='sugar'){
    r.stone.add(bite,4.25*scale,2.83*scale,3.71*scale,0xd86540,body)
    ball(22,h-.58-2.15*scoop,0,3.67,1.92,3.1,0xf6ae6d)
    ball(23,h+.84-2.15*scoop,.9,1.85,.83,1.74,0xffce8c)
    ball(22,h+.7,0,2.4,1.32,2.3,0xffdb9e)
    return
  }
  const {fruit,clipping}=fieldSugar(s,a,form)
  if(fruit==='Plum'||fruit==='Peach'){
    const size=clipping ? .77 : 1
    const mesh=fruit==='Plum'?r.plum:r.peach
    const q=body.clone().multiply(new Quaternion().setFromAxisAngle(v(0,0,1),-.13))
    mesh.add(P(19.34+size*3.35,headY-2.42,0),size*scale,size*scale,size*scale,0xffffff,q)
  }else{
    const dew=fruit==='Honeydew',jam=fruit==='Jam'
    ball(22,h-1.92,0,3.77,3.21,3.46,dew?0xadc734:jam?0xa8261f:0xe25b19)
    ball(22.24,h-.66,0,3.2,2.38,2.98,dew?0xe5ee78:jam?0xff7536:0xffb433)
    if(!distant)ball(23.47,h+.77,1.17,.88,.48,.67,0xffefad)
  }
  if(!clipping)return
  // Pivot on the jaws. Sway follows actual steps and stops with the ant.
  const wave=effort*Math.cos(gait*turn)
  const q=body.clone().multiply(new Quaternion().setFromAxisAngle(v(0,0,1),-.49+wave*.068))
    .multiply(new Quaternion().setFromAxisAngle(up,.43+wave*.094))
  const root=P(19.54,headY-2.52,0)
  r.leaf.add(root,scale,scale,scale,0xffffff,q)
  if(!distant){
    const center=root.clone().addScaledVector(v(0,11,1.14).applyQuaternion(q),scale)
    shadowAt(r,center.x+center.y*.55,center.z-center.y*.32,12*scale,5*scale,yaw)
  }
}

// The two jaws grip opposite sides of one piece. The world center and
// bearing come from the shared path even when the camera follows a third
// worker. One portion remains at the gate after the other two go inside.
function fragment(r,s,a){
  const h=s.fragment||s.drag
  const shared=s.fragment||h&&h.step!=='meet'
  if(!shared&&!s.scrap)return
  const p=shared?h:s.home
  if(Math.hypot(p.x-a.x,p.y-a.y)>460||!visible(r,p.x,5,p.y,19))return
  const yaw=new Quaternion().setFromAxisAngle(up,shared?-h.angle:0)
  const P=(x,y,z)=>v(x,y,z).applyQuaternion(yaw).add(v(p.x,0,p.y))
  const lump=(x,y,z,w,height,d,c)=>r.shell.add(P(x,y,z),w,height,d,c,yaw)
  if(!shared){
    shadowAt(r,p.x,p.y,11,9)
    lump(0,1.99,0,5,2.34,4.36,0x254a38)
    lump(.36,3.7,0,4.37,2.61,4.34,0xdc7645)
    lump(-.93,5.08,.63,2.71,1.77,2.92,0xffcb84)
    return
  }
  const cut=h.step==='cut'?clamp((s.time-h.at)/3,0,1):0
  const lower=s.fragment?2.05:0
  shadowAt(r,p.x+1.25,p.y-1.1,25,18,yaw)
  // A piece of shell spans both grips. The three lobes stay attached until
  // the cut, even as the pair changes direction or rests on hot pavement.
  lump(0,3.14-lower,0,16.8,2.25,11.8,0x1d5747)
  lump(0,4.57-lower,0,16.3,1.89,11.49,0x762d25)
  for(let i=-1;i<=1;i++){
    const x=i*(8.6+1.47*cut),z=i*1.22,top=6.61-.59*i*i-lower
    r.far.add(P(x,5.14-lower,z),6.45,2.23,10.64-2.58*i*i,0xc95232,yaw)
    r.far.add(P(x+.32,top,z-.38),5.25-.54*i,2.2+.41*i,8.9-1.9*i*i,0xe99951,yaw)
    for(let j=0;j<3;j++){
      const dx=Math.sin(i*7+j*2)*.68
      const from=P(x-3+dx,top+1,z-4+.53*j)
      const to=P(x-1.18+j*1.88,top+2.1-dx*.45,z+.43+j*1.16)
      stick(r.limbs,from,to,.46,j===1?0xffcd86:0xefaf68)
    }
  }
  if(s.fragment){
    for(let i=0;i<15;i++){
      const t=i*turn/15
      r.shadow.add(v(p.x+24*Math.cos(t),.32,p.y+24*Math.sin(t)),4.41,1,4.41,0xffcf68)
    }
  }
}

function food(r,f,a,still,drag){
  const portion=f.amount/f.max
  const x=f.x,z=f.y
  const near=clamp((Math.hypot(a.x-x,a.y-z)-13)/45,.23,1)
  const scale=(.64+.36*portion)*near
  if(f.kind==='sugar'){
    if(f.name==='Jam'){
      // Preserve the walking surface of the kitchen counter.
      shadowAt(r,x,z,29*scale,20*scale)
      r.shell.add(v(x,.84*scale,z),24*scale,1.78*scale,15*scale,0x8e1816)
      for(let j=0;j<7;j++){
        const X=x+Math.sin(4*j)*16*scale,Z=z+Math.cos(6.5*j)*11*scale
        r.shell.add(v(X,1.1*scale,Z),9*scale,1.47*scale,6.48*scale,0xb22d15)
        r.far.add(v(X,2.65*scale,Z),1.26*scale,.55*scale,.84*scale,0xffb047)
      }
      return
    }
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
  }else if(Object.hasOwn(r.prey,f.name)){
    const p=catchSite(f)
    // The second grip can cross the tall shell when leaving the patch.
    // Lower that shell as we do for an ant walking through the peach.
    const clearance=drag?.source===f.id?Math.hypot(drag.x-f.x,drag.y-f.y)*.57+9:Infinity
    const d=Math.min(clearance,Math.hypot(a.x-p.x,a.y-p.z))
    const height=p.scale*clamp((d-9)/16,.24,1)
    const models=r.low&&!still?r.smallPrey:r.prey
    models[f.name].add(v(p.x,0,p.z),p.scale,height,p.scale,0xffffff)
    shadowAt(r,p.x+2,p.z-1,p.w*1.47*p.scale,p.d*1.53*p.scale)
    shadowAt(r,p.x,p.z,p.w*p.scale,p.d*.88*p.scale)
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
  if(r.current)r.current.visible=false
  if(r.deck)r.deck.visible=false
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
    else drawRiver(c,s,level,false)
    map.needsUpdate=true
    r.waterState=state
  }
  if(!coast)stream(r,s,level,x,z)
  r.water.visible=true
  r.water.position.set(1600,coast ? .26 : .02,1100+(coast?210*(1-rise):0))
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

// Short broad leaves under the rim. Each root, stem and projected shadow
// shares a direction so the wind moves their tips together. Keep stems
// below the view to a carrier, like the tall grass at other sites.
function understory(r,X,Z,height,seed,time,light){
  const open=height*(1+.06*Math.sin(time*1.7+seed))
  const yaw=new Quaternion()
  for(let n=0;n<4;n++){
    const lean=seed+n*2.4
    const reach=(14+n*2)*open
    const dx=Math.sin(lean)*reach,dz=Math.cos(lean)*reach
    const axis=v(dx,(16-n*3)*open,dz)
    const rotation=new Quaternion().setFromUnitVectors(up,axis.clone().normalize())
    rotation.multiply(yaw.setFromAxisAngle(up,lean+Math.PI))
    const mid=v(X+dx*.5,axis.y*.5,Z+dz*.5)
    r.blade.add(mid,6*open,axis.length(),1.8*open,n%2?0x638331:0x426b32,rotation)
    if(light>.05){
      const length=Math.hypot(dx+axis.y*.69,dz-axis.y*.52)
      const aim=Math.atan2(dx+axis.y*.69,dz-axis.y*.52)
      shadowAt(r,mid.x+axis.y*.34,mid.z-axis.y*.26,6*open*light,length*.74,
        yaw.setFromAxisAngle(up,aim))
    }
  }
}

function landscape(r,s,a){
  const x=a.x,z=a.y
  const {fx,fz}=r
  const across=(X,Z)=>Math.abs((Z-z)*fx-(X-x)*fz)
  const ahead=(X,Z)=>(X-x)*fx+(Z-z)*fz
  r.base.visible=x<520||z<520||x>2680||z>1680
  waterways(r,s,x,z)
  const park=s.mode==='park'
  const sunlight=park?parkLight(s.time):1
  r.sun.intensity=2.4
  r.fill.intensity=2.2
  if(park){
    // Cast the passing cloud in perspective without rebaking the map.
    const width=540*(1-sunlight)
    if(width>1)r.shadow.add(v(1350,.08,1210),width,1,width*.7,0x0b2737)
    const greenHere=green(x,z,s.seed)
    if(greenHere!=null){
      const shade=1-sunlight*clamp((61-greenHere)/13,0,1)
      r.sun.intensity-=shade*1.76
      r.fill.intensity-=shade*.57
    }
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
    const height=o.r*(house ? .23 : .56)*clamp((across(o.x,o.y)+Math.max(0,ahead(o.x,o.y))-o.r*.56-(a.inspecting||a.grip?22:0))/(o.r*.49),.12,1)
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
  const finds=[]
  for(const f of s.foods)if(f.amount&&f.seen&&f.kind==='protein'&&Math.hypot(f.x-x,f.y-z)<310){
    const p=catchSite(f)
    if(p)finds.push(p)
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
      const bank=s.habitat==='creek'&&riverWet({x:X,y:Z})
      if(bank&&riverWet({x:X,y:Z},r.currentLevel))continue
      if(gravel<(bank ? .96 : .77)&&(!r.low||d<175)&&visible(r,X,0,Z,9)){
        const size=bank ? .69+rand()**2*4.5 : .29+rand()**3*3.5
        const tone=bank?(gravel<.5?0x594f40:0x59645f):house?0xd2a96c:gravel<.52?0xa87752:0x866045
        r.stone.add(v(X,0,Z),size*1.24,size*.69,size,tone)
        if(d<85)r.contacts.add(X,0,Z,size*1.24,size*.69,size)
        if(d<170)shadowAt(r,X+size*.27,Z-size*.3,size*2.3,size*1.58)
      }
      // The playable clearing and rim come from the same Landsat samples
      // as the running speed and Atlas. Individual plants are inferred.
      const cover=park?green(X,Z,s.seed):null
      const rim=cover!==null&&cover>=53
      const windy=cover!==null&&!rim&&breeze(X,Z,s.seed)
      const threshold=cover===null ? .82 : rim ? .62 : windy ? .89 : .96
      if(house||(X>1820&&X<2280)||gravel<threshold||
         (s.habitat==='coast'&&beach({x:X,y:Z}))||
         bank)continue
      const tall=clamp((across(X,Z)+Math.max(0,ahead(X,Z))-(a.inspecting||a.grip?73:48))/82,0,1)
      if(tall<.07||!visible(r,X,34,Z,67)||
        s.obstacles.some(o=>(X-o.x)**2+(Z-o.y)**2<(o.r+3)**2))continue
      if(finds.some(p=>(p.x-X)**2+(p.z-Z)**2<41*41))continue
      if(rim&&gravel<.84){
        understory(r,X,Z,tall,i*67+j*93,s.time,d<190?sunlight:0)
        continue
      }
      const arid=s.habitat==='desert'||s.habitat==='coast'||(cover!==null&&!rim)
      for(let k=0;k<(r.low?4:6);k++){
        const lean=rand()*turn
        const length=tall*(11+rand()*57)*(arid ? .48 : 1)
        const sway=1+.11*Math.sin(s.time*1.8+i+j)
        const root=v(X,0,Z)
        const wind=windy ? .34+.23*Math.sin(s.time*2.84-X/82+Z/130) : 0
        const tip=v(X+length*(Math.sin(lean)*.52*sway+wind),length,Z+Math.cos(lean)*length*.42)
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
  const state=[s.seed,s.mode,s.habitat,s.home.x,s.home.y,s.rooms,s.shaft?.x,s.rival?.seen,s.ecology?.phase,s.ecology?.secured,s.ecology?.swept,s.ecology?.guarded,s.mode==='natoma'?0:Math.round(s.heat*5)].join('/')
  if(state===r.state)return
  // The creek has a separate moving surface above the gritty banks.
  r.terrain.material=(s.mode==='natoma'||['house','coast'].includes(s.habitat))?r.smooth:r.earth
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

function sharingLane(a,b,d){
  // Sisters can leave the same entrance on the same tick. Hold the
  // second lane on their right through the bend, even if the duplicate
  // waypoint at the gate temporarily leaves one of them standing still.
  const guide=a.path?.length?a:b
  return d<12&&guide.path?.length&&!a.grip&&!b.grip&&a.pairedAt==null&&b.pairedAt==null&&
    (guide.task==='forage'||guide.task==='home'&&guide.load)&&(a.source===b.source||d<1)
}

// Routes are centerlines. Two passing workers on the same trail can
// occupy one point in the simulation. Show the passing sister yielding a
// lane without moving the camera subject or changing the path in play.
export function passingSpot(lanes,a,b,time){
  const dx=b.x-a.x,dz=b.y-a.y,d=Math.hypot(dx,dz)
  const together=sharingLane(a,b,d)
  if(b.rival||d>=70||!b.moving&&!together){
    lanes.delete(b)
    return {x:b.x,y:b.y,time}
  }
  const guide=a.path?.length?a:b
  let lane=lanes.get(b)
  if(!lane&&together){
    lane={heading:trailBearing(guide,null,0),time}
    lanes.set(b,lane)
  }
  if(!lane){
    const x=-Math.sin(b.angle),z=Math.cos(b.angle)
    const across=x*dx+z*dz
    const side=Math.abs(across)<4?(z>0?-1:1):Math.sign(across)
    lane={x:x*side,z:z*side}
    lanes.set(b,lane)
  }
  const t=clamp((70-d)/45,0,1)
  let width=23
  if(lane.heading!=null){
    // Take the shorter rotation of the shared axis. A U-turn at pickup
    // must not swing the other worker across the one we are following.
    const dt=Math.max(0,time-lane.time)
    const delta=2*(trailBearing(guide,null,0)-lane.heading)
    const yaw=.5*Math.atan2(Math.sin(delta),Math.cos(delta))
    lane.heading+=clamp(yaw*(1-Math.exp(-dt*1.8)),-1.65*dt,1.65*dt)
    lane.time=time
    lane.x=Math.cos(lane.heading)
    lane.z=Math.sin(lane.heading)
    width=38
  }
  const offset=clamp(width-lane.x*dx-lane.z*dz,0,width+1)*t*t*(3-2*t)
  return {x:b.x+lane.x*offset,y:b.y+lane.z*offset,time}
}

// The survey map shows the learned walk, which can differ from the way
// home. Trace only a stretch the followed worker is actually using. An
// order changed during a trip takes effect on her next leg.
export function trailMarks(s,a,add){
  if(a.inside||a.rival||!a.path?.length||a.task!==(a.load?'home':'forage'))return
  const f=s.foods[a.source]
  if(!f?.seen||f.alarm>s.time||!a.load&&!f.amount)return
  const plan=f.planned?.placed>=(f.fell||0)&&f.planned.path
  if(!plan&&(a.load||!a.auto||!f.taught||!(f.fades>s.time)))return
  const line=plan||f.line
  if(!line?.length)return
  const at=i=>a.load?line[line.length-1-i]:line[i]
  const start=line.length-a.path.length
  if(start<0||a.path.some((p,i)=>p.x!==at(start+i).x||p.y!==at(start+i).y))return

  // A matching destination alone doesn't prove she's on the trail.
  const length=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y)
  const origin=i=>i?at(i-1):a.load?f:s.home
  const from=origin(start),to=at(start)
  let d=-length(from,a)
  if(length(a,to)-d>length(from,to)+.001)return
  const behind=51,ahead=168,limit=32
  let i=start
  while(i&&d>-behind){
    i--
    d-=length(origin(i),at(i))
  }
  // Anchor each fleck to the soil, never the moving camera. Thin out
  // toward both ends of the view and in a learned walk's last minute.
  const fade=plan?1:Math.min(1,(f.fades-s.time)/60)
  let count=0
  for(;i<line.length&&d<ahead&&count<limit;i++){
    const p=origin(i),q=at(i),span=length(p,q)
    if(!span)continue
    const n=Math.max(1,Math.round(span/9)),step=span/n
    const angle=Math.atan2(q.x-p.x,q.y-p.y)
    for(let j=Math.max(0,Math.floor((-behind-d)/step));j<n&&count<limit;j++){
      const u=(j+.5)/n,along=d+span*u
      if(along>ahead)break
      const size=fade*Math.min(1,(along+behind)/26,(ahead-along)/44)
      if(size>0){
        add(p.x+(q.x-p.x)*u,p.y+(q.y-p.y)*u,angle,size)
        count++
      }
    }
    d+=span
  }
}

function scent(r,s,a){
  const yaw=new Quaternion()
  trailMarks(s,a,(x,z,angle,k)=>{
    if(!visible(r,x,0,z,6))return
    const h=(s.sunrise?rampHeight(x,z):0)+.13
    const n=Math.sin(x*.63+z*1.05)
    const p=v(x,h,z)
    yaw.setFromAxisAngle(up,angle)
    r.shadow.add(p,3.9*k,1,5.8*k,0x3e4832,yaw)
    r.shadow.add(p,(1.65+.28*n)*k,1,(4.5+.6*n)*k,0xb1f5b5,yaw)
  })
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

// Cast through the displayed frame, including its actual yaw and lead.
export function groundHit(camera,x,y,s,a){
  const eye=camera.position
  const ray=v(x,y,.5).unproject(camera).sub(eye)
  if(ray.y>=0)return null
  const dx=ray.x/-ray.y,dz=ray.z/-ray.y
  const X=eye.x+eye.y*dx,Z=eye.z+eye.y*dz
  const aim={x:X,y:Z}
  let best=Infinity
  // Aiming at the top of the peach projects far past it on the ground.
  // Test a raised slice through each visible food model as well.
  for(const f of s.foods){
    if(!f.seen||!f.amount||Math.hypot(a.x-f.x,a.y-f.y)>=460)continue
    const p=f.kind==='protein'&&catchSite(f)
    if(p){
      const slice=Math.hypot((X-dx*p.height-p.x)/p.w,(Z-dz*p.height-p.z)/p.d)
      const d=Math.min(Math.hypot(X-f.x,Z-f.y)/9,slice/p.scale)
      if(d<1&&d<best){best=d;aim.food=f}
      continue
    }
    const fruit=f.name==='Peach'||f.name==='Plum'
    const radius=fruit?(f.name==='Plum'?21:27)*(.66+.34*f.amount/f.max):f.name==='Honeydew'?9:f.heavy?25:18
    const z=f.y-(fruit?radius*.86:0)
    const height=fruit?radius*.44:f.kind==='sugar'?2:5
    const near=Math.hypot(X-f.x,Z-f.y)/Math.min(12,radius)
    const slice=Math.hypot(X-dx*height-f.x,Z-dz*height-z)/radius
    const d=Math.min(near,slice)
    if(d<1&&d<best){best=d;aim.food=f}
  }
  if(aim.food)return aim
  // Intersect the gentle bevel as well as the datum plane. Test food
  // first so a raised fruit stays clickable from the end of the ramp.
  if(s.sunrise){
    const h=rampHit(X,Z,dx,dz)
    aim.x=X-dx*h;aim.y=Z-dz*h
  }
  if(X<0||X>3200||Z<0||Z>2200||Math.hypot(aim.x-a.x,aim.y-a.y)>460)return null
  if(Math.hypot(X-s.home.x,Z-s.home.y)<30)aim.gate='home'
  else if(s.shaft&&Math.hypot(X-s.shaft.x,Z-s.shaft.y)<24)aim.gate='shaft'
  return aim
}

export function fieldHit(canvas,s,p){
  const r=cameras.get(canvas)
  if(!r||r.world!==s||r.follow.id!==s.player)return null
  return groundHit(r.camera,p.x*2/innerWidth-1,1-p.y*2/innerHeight,s,r.follow)
}

function render(r,canvas,s,a,dt,keys,still,trail,lens){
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
  // Both grippers and the fragment must come from the same tick. A
  // single interpolated pose here would break contact in every turn.
  const haul=a.grip&&a.task==='drag'?s.drag:null
  const at=trackMotion(r.motion,a,s.time,dt,still||!!haul)
  const aim=v(at.x,7,at.y)
  if(old&&at.time>old.time){
    const direction=v(at.x-old.x,0,at.y-old.y)
    const look=direction.multiplyScalar(.28/(at.time-old.time)).clampLength(0,driving?10:16)
    r.lead.lerp(look,1-Math.exp(-Math.max(0,dt)*5))
  }
  if(!still)r.track.lerp(aim.clone().add(r.lead),1-Math.exp(-Math.max(0,dt)*(driving?15:10)))
  r.track.sub(aim).clampLength(0,13).add(aim)
  r.time=s.time
  // Make room for the followers when watching the search party.
  const group=!!s.searchNest&&a.inspecting
  const escort=group&&s.searchNest.step==='escort'
  const partner=liftingPair(s,a)
  const hold=a.pairedAt!=null&&a.load?clamp((66-s.tick+a.pairedAt)/29,0,1):1
  const approach=partner&&!partner.inside?hold*clamp((162-Math.hypot(a.x-partner.x,a.y-partner.y))/74,0,1):0
  // When two carriers run side by side, look a little closer to the
  // ground to leave their hind legs clear of the controls.
  let room=0
  if(!group&&!haul&&a.path?.length)for(const b of s.ants){
    if(b===a||b.rival||b.inside)continue
    const d=Math.hypot(a.x-b.x,a.y-b.y)
    const lane=r.lanes.get(b)
    if(lane?lane.heading!=null:sharingLane(a,b,d))room=Math.max(room,clamp((65-d)/40,0,1))
  }
  const widen=haul?1.31:escort?1.54:group?1.31:1+Math.max(.69*approach,.10*room)
  const pace=still||!old?1:1-Math.exp(-dt*7)
  r.wide=old?r.wide+(widen-r.wide)*pace:widen
  r.room=old?r.room+(room-r.room)*pace:room
  const distance=r.wide*clamp(1/aspect,1,1.85)*(lens?.reach??1)
  r.bearing=trail&&!driving?trailBearing(haul||a,still&&old?.time!==s.time?null:r.bearing,dt):null
  // Leave room for the upcoming trail in a narrow portrait frustum.
  const heading=r.bearing==null?0:r.bearing-.57*Math.min(1,aspect)
  if(lens)lens.heading=heading
  r.fx=Math.sin(heading)
  r.fz=-Math.cos(heading)
  const offset=r.bearing==null?100:104
  const focus=haul?v(haul.x,7,haul.y):group||approach?r.track.clone():r.track
  if(approach&&!haul)focus.lerp(v(partner.x,7,partner.y),.42*approach)
  const facing=group?poseBearing(old,a,at.time):a.angle
  if(group)focus.addScaledVector(v(Math.cos(facing),0,Math.sin(facing)),escort?-25:-11)
  r.camera.position.copy(focus).add(v(-r.fx*offset*distance,(haul?88:group?78:(trail?59:48)+approach*19)*distance,-r.fz*offset*distance))
  r.camera.lookAt(focus.x,focus.y-6*r.room,focus.z)
  r.camera.updateMatrixWorld()
  r.frustum.setFromProjectionMatrix(r.projection.multiplyMatrices(r.camera.projectionMatrix,r.camera.matrixWorldInverse))
  for(const g of r.groups)g.begin()
  r.contacts.reset()
  landscape(r,s,a)
  if(lens?.scents!==false)scent(r,s,a)
  const mark=lens?.marker
  if(mark?.until>s.time){
    const q=r.guide??=new Mesh(new RingGeometry(.80,1,32),
      new MeshBasicMaterial({color:0xffdf82,transparent:true,depthWrite:false}))
    if(!q.parent){q.rotation.x=-Math.PI/2;q.renderOrder=3;r.scene.add(q)}
    q.visible=true
    q.position.set(mark.x,.53+(s.sunrise?rampHeight(mark.x,mark.y):0),mark.y)
    q.scale.setScalar(14-6*(mark.until-s.time))
    q.material.opacity=clamp(mark.until-s.time,0,.95)
  }else if(r.guide)r.guide.visible=false
  if(s.drag||s.scrap||s.fragment)fragment(r,s,a)
  if(s.searchNest)shelter(r,s)
  worker(r,s,a,false,convoySpot(s,a,at,facing))
  for(const b of s.ants){
    if(b===a||b.inside||(b.rival&&!b.visible)||Math.hypot(a.x-b.x,a.y-b.y)>460)continue
    const spot=b.grip&&b.task==='drag'?{x:b.x,y:b.y,time:s.time}:
      b.inspecting?convoySpot(s,b,{x:b.x,y:b.y,time:s.time},poseBearing(r.poses.get(b),b,s.time)):passingSpot(r.lanes,a,b,s.time)
    if(!visible(r,spot.x,7,spot.y,37))continue
    // At software resolution a flanking scout is ~70 pixels long. Use
    // the lighter meshes in motion and resolve every joint on pause.
    const far=(b.inspecting&&r.low&&!still)||Math.hypot(a.x-b.x,a.y-b.y)>(r.low?106:174)
    worker(r,s,b,far,spot)
  }
  if(s.searchNest?.step==='escort'){
    const guide=s.ants.find(b=>b.id===s.searchNest.ids[0])
    if(guide&&!guide.inside){
      const q=r.queen??={id:-78,queen:true}
      const lead=guide===a?at:guide
      q.angle=r.poses.get(guide)?.angle??guide.angle
      q.x=lead.x-47*Math.cos(q.angle)
      q.y=lead.y-47*Math.sin(q.angle)
      q.moving=guide.moving
      const d=Math.hypot(q.x-a.x,q.y-a.y)
      if(d<460&&visible(r,q.x,9,q.y,49))worker(r,s,q,d>174,{x:q.x,y:q.y,time:lead.time??s.time})
    }
  }
  for(const f of s.foods){
    if(f.seen&&f.amount&&Math.hypot(f.x-a.x,f.y-a.y)<460&&visible(r,f.x,8,f.y,62))food(r,f,a,still,s.drag)
  }
  if(s.mode==='natoma')margin(r,s,a)
  for(const g of r.groups)g.finish()
  r.renderer.render(r.scene,r.camera)
}

export function field3D(canvas,s,dt,keys,reduced=false,still=false,trail=false,lens=null){
  const a=s.ants.find(p=>p.id===s.player)
  if(!a||a.inside||!canvas)return false
  try{
    if(!cameras.has(canvas))cameras.set(canvas,start(canvas,reduced))
    const r=cameras.get(canvas)
    if(!r||r.renderer.getContext().isContextLost())return false
    render(r,canvas,s,a,dt,keys,still,trail,lens)
    return true
  }catch(error){
    console.warn('3D unavailable, using overhead view',error)
    cameras.set(canvas,null)
    return false
  }
}
