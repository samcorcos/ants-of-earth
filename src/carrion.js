// Scavenging sites, not live prey. The camera shows a representative
// insect at the edge of each protein patch. A load is one portion.
import {BufferGeometry,Color,Float32BufferAttribute,Vector3} from 'three'

const tau=2*Math.PI
const point=(...p)=>new Vector3(...p)
const dark=0x21191a,eye=0x191416

// Build each animal once. Rings of six vertices suffice for the fine
// antennae and folded legs, leaving more detail for the wings and cases.
export function specimen(kind,low=false){
  const pos=[],rgb=[],index=[]
  function vertex(p,color,tone=1){
    const c=new Color(color)
    pos.push(p.x,p.y,p.z)
    rgb.push(c.r*tone,c.g*tone,c.b*tone)
  }
  function grid(rows,cols,closed,reverse,sample){
    const base=pos.length/3
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      sample(i,j)
      if(!i||!j&&!closed)continue
      const b=base+i*cols+j,a=b-(j?1:1-cols)
      if(reverse)index.push(a-cols,b,b-cols,a-cols,a,b)
      else index.push(a-cols,b-cols,b,a-cols,b,a)
    }
  }
  function shape(x,y,z,w,h,d,color,n=10){
    if(low)n=n>10?8:6
    grid(n/2+1,n,true,false,(i,j)=>{
      const a=i*tau/n,b=j*tau/n,r=Math.max(.005,Math.sin(a))
      vertex(point(x-w*Math.cos(a),y+h*r*Math.cos(b),z+d*r*Math.sin(b)),color)
    })
  }
  function tube(col,...pts){
    const points=pts.map(p=>point(...p)),axis=point(0,1,0)
    if(Math.abs(points.at(-1).clone().sub(points[0]).normalize().y)>.91)axis.set(1,0,0)
    const bases=points.map((p,i)=>{
      const along=points[Math.min(i+1,pts.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize()
      const a=along.clone().cross(axis).normalize()
      return [a,along.clone().cross(a)]
    })
    const sides=low?4:6
    grid(pts.length,sides,true,false,(i,j)=>{
      const r=pts[i][3],a=j*tau/sides,[u,v]=bases[i]
      vertex(points[i].clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)),col)
    })
  }
  const moth=kind==='Moth',cricket=kind==='Cricket',heavy=kind==='Beetle'
  const chest=heavy?0x174035:moth?0x8e5730:0x49271c
  const limb=heavy?0x372520:moth?0x965539:0x885033
  const face=heavy?19:14
  shape(face,5,0,heavy?6:5,heavy?5:4.6,heavy?7:5.3,chest)
  shape(heavy?9:6,6,0,heavy?8:7,heavy?6.6:5.5,heavy?10:6.6,chest,14)
  shape(-8,5,0,heavy?16:13,heavy?5.6:4.4,heavy?12:5.7,heavy?0x302021:limb,14)
  if(moth)for(let i=0;i<5;i++){
    const r=4.66-.13*i-.032*i*i
    shape(-6-i*2.94,5.3,0,2.4,r,1.22*r,i%2?0xca8648:0x9a5629,low?6:10)
  }
  for(const side of [-1,1]){
    const P=(x,y,z,r)=>[x,y,z*side,r]
    const z=heavy?5.77:4.5
    shape(face+1.3,6.6,z*side,2.24,2.06,1.57,eye)
    if(!low)shape(face+2,7.6,(z+1.22)*side,.34,.23,.24,0xc7af78,6)
    // Two sensory antennae, curled in towards the substrate.
    const length=cricket?34:moth?20:14
    tube(dark,P(face+3,6,2,.67),P(face+7,side<0?4.9:7.9,5,.55),P(face+length*.77,side<0?2:5,11,.4),
      P(face+length,2.1,cricket?20:16,.29),P(face+length-3,.56,cricket?25:18,.14))
    if(!moth)tube(dark,P(face+3,4,2.7,1.55),P(face+6,3,2.2,1),P(face+7,3,.1,.24))
    // All three pairs articulate on the thorax. The long folded hind
    // pair of a cricket has an enlarged femur and spiny tibia.
    for(const pair of [-1,0,1]){
      if(cricket&&pair===-1){
        tube(limb,P(1,3,4,1.6),P(-3,6,10,3.91),P(-12,12,14,3.11),P(-22,15,17,1.34))
        tube(chest,P(-22,15,17,1.14),P(-20,11.8,18,1.2),P(-10,.95,21,.67),P(-2,.48,20,.33))
        for(let j=0;j<6;j++)tube(dark,P(-20+1.6*j,11.8-1.71*j,18+.44*j,.51),
          P(-22+1.6*j,12.52-1.71*j,20+.44*j,.075))
      }else{
        const x=5+pair*5,k=5+pair*13,off=heavy?15:9
        const curl=pair===0?6:pair===side?4:2
        const d=off+2+side*1.4+pair
        tube(limb,P(x,3,4,1.23),P(x+pair,2,off*.68,1.24),P(k,3.65,off,.94))
        tube(dark,P(k,3.65,off,1.11),P(k-4,1.13,d,.75),P(k-6,.68,d-.5,.57),
          P(k-6.7,.52,d-curl*.58,.39),P(k-5,.71,d-curl,.11))
      }
    }
    if(heavy){
      // Hardened wing covers meet in a dark central seam. Slightly
      // scalloped ridges catch the light independently as the lens turns.
      const rows=low?8:13,cols=low?9:17
      grid(rows,cols,false,side<0,(i,j)=>{
        const u=i/(rows-1),a=j/(cols-1)*Math.PI*.61
        const r=Math.sqrt(1-(1-u)**3)*(.76+.25*Math.sin(u*3.03))
        const rib=j%2 ? .985 : 1
        const chip=side===1&&u<.24&&a>.56&&a<1.08
        const x=-26+30*u+(chip?3.3:0)
        const y=6.6+8.37*Math.cos(a)*r*rib,z=.18+12.5*Math.sin(a)*r*rib
        const tint=j===0?dark:a>1.58?0x102127:a<.47?0x21554e:a<1.25?0x126658:0x13756a
        vertex(point(x,y,z*side),tint,(.72+.28*Math.sin(u*3))*(j%2 ? .74 : 1))
      })
      tube(dark,P(3.8,10,.25,.35),P(-9,14.5,.25,.42),P(-22,10,.25,.25))
      // Exposed tissue at the accessible rim of the find.
      for(let j=0;j<4;j+=low?2:1)shape(-7+j*3,4.15,side*(11.9+j*.12),2.25,1.78,1.5,j%2?0xb55430:0xe09650,8)
    }else if(cricket){
      shape(-6,8.5,side*2.54,13,1.77,3.25,0x693720)
      for(let k=0;k<3;k++)tube(0xb3733c,P(3,9.58,1+k,.28),P(-5,10.24-.27*k,2+k,.23),P(-17,9,2+.7*k,.12))
      tube(limb,P(-17,5,2,.91),P(-24,4,3.5,.56),P(-31,3,6,.08))
    }else{
      // Four patterned wings. A raised rib down each forewing casts
      // light across bands of ochre scales. Both sides face the sky.
      for(const back of [true,false]){
        const cols=back?8:low?11:15,rows=back?8:low?12:17
        grid(rows,cols,false,side>0,(i,j)=>{
          const t=i/(rows-1),u=j/(cols-1)
          const chip=side===1&&!back&&u>.65&&u<.78&&i===rows-1
          const radius=(back?24:33)*(1-Math.pow(2*u-1,6)*.16)-(chip?4:0)
          const x=(back?-1:9)+t*((back?-13:-8)+(back?18:26)*(u-.5))
          const z=(back?1:3)+t*radius
          const y=(back?6:10)*(1-t)+t*(.68+Math.sin(6*u+side)*.43)+2*Math.sin(Math.PI*u)*t
          const stripe=Math.floor(t*15+.9*Math.sin(u*5+.2*side))
          const col=t>.92?0xf2c583:t>.84?0x3d221c:
            stripe%5===0?0x612e17:stripe%4===1?0xffdc98:back?0x91552f:0xca7933
          const ring=Math.hypot(x-3,z-22)
          const tint=back||ring>4?col:ring<1.34?0x261d21:ring<2.83?0xffdb87:0x43221a
          vertex(point(x+u*.15,y,z*side),tint,j%2 ? .77 : 1)
        })
      }
    }
  }
  const shape3D=new BufferGeometry()
  shape3D.setAttribute('position',new Float32BufferAttribute(pos,3))
  shape3D.setAttribute('color',new Float32BufferAttribute(rgb,3))
  shape3D.setIndex(index)
  shape3D.computeVertexNormals()
  return shape3D
}

// The interaction coordinate stays reachable at the rim, as on the peach.
// Emptying a site uncovers less food, but a carcass doesn't flee or shrink
// just because the worker comes close.
export function catchSite(f){
  const scale=.89+.11*f.amount/f.max
  if(f.name==='Beetle')return {x:f.x+14,z:f.y-30,scale,height:7,w:27,d:17}
  if(f.name==='Moth')return {x:f.x+6,z:f.y-39,scale,height:5,w:24,d:33}
  if(f.name==='Cricket')return {x:f.x+8,z:f.y-28,scale,height:5,w:26,d:18}
}

export function liftingPair(s,a){
  if(a.rival)return
  if(a.task==='waiting')return s.ants.find(b=>b!==a&&!b.rival&&!b.load&&b.source===a.source&&
    (b.task==='forage'||b.task==='tunnel'&&b.outbound?.job==='forage'))
  if(a.load==='protein'&&a.pairedAt!=null&&s.tick-a.pairedAt<66)
    return s.ants.find(b=>b!==a&&!b.rival&&b.source===a.source&&b.pairedAt===a.pairedAt&&b.load)
}
