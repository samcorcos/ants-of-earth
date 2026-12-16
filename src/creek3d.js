// Use the same Lower American River centerline and the same fictional deck
// as the overhead map. Only the surface relief and reflected light are local
// to this camera. No generated displacement can change the safe corridor.
import {BufferGeometry,CanvasTexture,DataTexture,DoubleSide,Float32BufferAttribute,LinearFilter,
  LinearMipmapLinearFilter,Mesh,MeshBasicMaterial,MeshPhongMaterial,PlaneGeometry,
  RepeatWrapping,SRGBColorSpace,Vector3} from 'three'
import {river,riverWidth,onBridge} from './locality.js'
import {deck} from './sunrise.js'
import {drawSunrise} from './mechanics/sunrise.view.js'

const mid=deck[0].x,north=deck[0].y,south=deck[1].y,length=south-north
const half=36,bevel=12,rise=2.8,run=48
export function rampHeight(x,z){
  const edge=half-Math.abs(x-mid)
  if(edge<=0||z<=north||z>=south)return 0
  return rise*Math.min(1,(z-north)/run,(south-z)/run,edge/bevel)
}

// A ray through the ground point (x,z) reaches (x-dx*h,z-dz*h) at
// height h. Intersect its upper limit on the flat top and four slopes.
// Ignore the backs of the facets, including when looking almost edge-on.
export function rampHit(x,z,dx,dz){
  let h=rise
  for(const [edge,slope] of [[x-mid+half,bevel/rise+dx],[mid+half-x,bevel/rise-dx],
                             [z-north,run/rise+dz],[south-z,run/rise-dz]]){
    if(slope>0)h=Math.min(h,edge/slope)
  }
  if(h<=0||rampHeight(x-dx*h,z-dz*h)<h-1e-6)return 0
  return h
}

// Four bevels and a flat top. Use exactly the same supporting surfaces
// for the claws, perspective clicks and light.
export function rampMesh(){
  const shape=new BufferGeometry(),points=[],uv=[],faces=[]
  for(const top of [0,1])for(const [side,end] of [[-1,0],[-1,1],[1,1],[1,0]]){
    const x=side*(half-bevel*top),z=end?length-run*top:run*top
    points.push(mid+x,rise*top,north+z)
    uv.push(.5+x/(2*half),1-z/length)
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    faces.push(i,j,i+4,j,j+4,i+4)
  }
  faces.push(4,5,6,4,6,7)
  shape.setAttribute('position',new Float32BufferAttribute(points,3))
  shape.setAttribute('uv',new Float32BufferAttribute(uv,2))
  shape.setIndex(faces)
  return shape.toNonIndexed()
}

function bridge(){
  // Preserve the overhead joins, bolts and pale stripe. Add aggregate at
  // worker scale so that the ground is still legible a few steps ahead.
  const tile=document.createElement('canvas')
  tile.width=288;tile.height=length*4
  const c=tile.getContext('2d')
  c.scale(4,4)
  c.translate(half-mid,-north)
  drawSunrise(c)
  let seed=42
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let i=0;i<17000;i++){
    const x=mid-half+random()*72,z=north+random()*length,r=.12+random()**4*.56
    c.fillStyle=random()<.5?'#35201139':'#fff2cb43'
    c.beginPath();c.ellipse(x,z,r*.73,r,random()*Math.PI,0,Math.PI*2);c.fill()
  }
  const map=new CanvasTexture(tile)
  map.colorSpace=SRGBColorSpace
  const shape=rampMesh()
  shape.computeVertexNormals()
  return new Mesh(shape,new MeshPhongMaterial({map,color:0xbfb9ad,specular:0x18130d,shininess:12}))
}

// A periodic field of crossed capillary waves. Bake the crests just once.
// The highlights move with arc length along the river rather than panning
// a screen texture. The NHD points run upriver, so increasing the sampled
// coordinate carries the pattern in the opposite direction.
function glints(){
  const size=256,pixels=new Uint8Array(size*size*4),tau=2*Math.PI
  const {sin,cos}=Math
  for(let i=0;i<size*size;i++){
    const u=i%size*tau/size,v=Math.floor(i/size)*tau/size
    const x=u+.085*sin(3*v+u)+.055*cos(11*v-u)
    const y=v+.11*cos(3*u-v)+.04*sin(7*u+v)
    const slope=.48*sin(7*y+2*x)+.36*cos(11*y-4*x)+.27*sin(18*y+x)+.2*sin(23*y-8*x)+.11*cos(46*y-11*x)
    const light=Math.max(0,Math.min(1,(slope-.35)*1.32))
    const k=i*4
    pixels[k]=7+light*213
    pixels[k+1]=57+light*194
    pixels[k+2]=61+light*175
    pixels[k+3]=Math.min(180,24+52*Math.abs(slope)+66*light**4)
  }
  const map=new DataTexture(pixels,size,size)
  map.colorSpace=SRGBColorSpace
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

const channel=[]
let distance=0
for(let i=1;i<river.length;i++){
  const [x,z]=river[i-1],[u,v]=river[i]
  const d=Math.hypot(u-x,v-z),count=Math.ceil(d/12)
  for(let j=0;j<count;j++){
    const t=j/count
    channel.push({x:x+(u-x)*t,z:z+(v-z)*t,d:distance+d*t})
  }
  distance+=d
}
channel.push({x:river.at(-1)[0],z:river.at(-1)[1],d:distance})
const across=12
function channelMesh(){
  const shape=new PlaneGeometry(1,1,across,channel.length-1)
  shape.setAttribute('color',new Float32BufferAttribute(new Float32Array(shape.attributes.position.count*4),4))
  return shape
}
function widen(shape,level){
  const {position,uv,color}=shape.attributes
  const radius=riverWidth(level)*.48
  let k=0
  for(const [i,p] of channel.entries()){
    const a=channel[Math.max(0,i-3)],b=channel[Math.min(channel.length-1,i+3)]
    const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
    for(let j=0;j<=across;j++,k++){
      const t=j*2/across-1,offset=t*radius
      const x=p.x+dz/length*offset,z=p.z-dx/length*offset
      position.setXYZ(k,x,.04,z)
      uv.setXY(k,p.d/118,offset/118)
      const edge=Math.min(1,4*(1-Math.abs(t)))
      color.setXYZW(k,1,1,1,onBridge({x,y:z})?0:edge)
    }
  }
  position.needsUpdate=uv.needsUpdate=color.needsUpdate=true
  shape.computeBoundingSphere()
}

export function stream(r,s,level,x,z){
  if(!r.current){
    const material=new MeshBasicMaterial({map:glints(),transparent:true,depthWrite:false,
      vertexColors:true,side:DoubleSide})
    material.forceSinglePass=true
    // The faster ripples overtake and break up the broader reflection.
    // Advance both with the colony clock so pausing freezes the water.
    const shift=material.userData.shift={value:0}
    material.onBeforeCompile=shader=>{
      shader.uniforms.shift=shift
      shader.fragmentShader='uniform float shift;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec4 swell=texture2D(map,vMapUv);
        vec4 wind=texture2D(map,vMapUv*vec2(2.,-2.)+vec2(shift,.31));
        diffuseColor *= mix(swell,wind,.27);
      `)
    }
    r.current=new Mesh(channelMesh(),material)
    r.current.renderOrder=2
    r.scene.add(r.current)
  }
  if(r.currentLevel!==level){
    widen(r.current.geometry,level)
    r.currentLevel=level
  }
  r.current.visible=true
  r.current.material.map.offset.x=s.time*38/118%1
  r.current.material.userData.shift.value=s.time*17/118%1
  if(!s.sunrise||Math.abs(x-mid)>900||z<north-900||z>south+900)return
  if(!r.deck){r.deck=bridge();r.scene.add(r.deck)}
  r.deck.visible=true
  for(let y=north+12;y<south;y+=61)for(const side of [-1,1]){
    const u=mid+27*side,h=rampHeight(u,y)
    if(Math.hypot(u-x,y-z)>360)continue
    r.limbs.add(new Vector3(u,h+.08,y),2.56,.55,2.56,0x453c30)
    r.stone.add(new Vector3(u,h+.36,y),1.82,.64,1.82,0x82745a)
    r.contacts.add(u,h+.36,y,1.82,.64,1.82)
  }
}
