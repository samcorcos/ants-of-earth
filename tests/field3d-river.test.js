import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,PerspectiveCamera,Raycaster,Scene,Vector3} from 'three'
import {groundHit,legPose} from '../src/field3d.js'
import {rampHeight,rampMesh,stream} from '../src/creek3d.js'
import {deck,ledge} from '../src/sunrise.js'
import {river,riverWet,riverWidth,onBridge} from '../src/locality.js'

const {x,y:north}=deck[0],south=deck[1].y

test('the Sunrise ledge agrees with the geometry under the cursor, including both ramps and edges',()=>{
  const mesh=new Mesh(rampMesh())
  const ray=new Raycaster()
  const s={sunrise:true,foods:[],home:{x:1150,y:1200}}
  for(const z of [north-1,north+9,north+48,1113,south-17,south+1]){
    const a={x,y:z}
    for(const yaw of [0,.57,-1.75,Math.PI])for(const zoom of [.81,1.65]){
      const cam=new PerspectiveCamera(40,1.6,5,1300)
      cam.position.set(x+Math.sin(yaw)*104*zoom,59*zoom,z+Math.cos(yaw)*104*zoom)
      cam.lookAt(x,7,z)
      cam.updateMatrixWorld()
      for(const w of [-38,-35,-28,-11,0,24,27,35,38]){
        const p={x:x+w,y:z}
        const h=rampHeight(p.x,p.y)
        assert.equal(h>0,ledge(p))
        const projected=new Vector3(p.x,h,p.y).project(cam)
        ray.setFromCamera(projected,cam)
        const hit=ray.intersectObject(mesh)[0]
        assert.equal(!!hit,ledge(p))
        if(hit)assert.ok(Math.abs(hit.point.y-h)<1e-5)
        const target=groundHit(cam,projected.x,projected.y,s,a)
        assert.ok(Math.hypot(target.x-p.x,target.y-p.y)<1e-6)
      }
    }
  }
})

test('claws find their own height even as the thorax crosses the south ramp',()=>{
  for(const scale of [.85,1,1.23])for(const w of [0,19,31]){
    let previous=[]
    for(let step=0;step<72;step++){
      const y=south+24-step*1.5
      const ground=rampHeight(x+w,y)
      const P=(u,h,z)=>new Vector3(x+w+scale*z,ground+h*scale,y-scale*u)
      const feet=[]
      for(const side of [-1,1])for(const pair of [-1,0,1]){
        const pose=legPose(P,7.7,pair,side,step/12,1,previous[feet.length],null,scale,0,null,rampHeight)
        feet.push(pose)
        const {phase,claw,foot,coxa,knee}=pose
        if(phase<=.6){
          assert.ok(Math.abs(claw.y-rampHeight(claw.x,claw.z)-.26*scale)<1e-7)
          assert.ok(Math.abs(foot.y-rampHeight(foot.x,foot.z)-.62*scale)<1e-7)
        }
        assert.ok(Math.abs(knee.distanceTo(foot)/scale-[13.1,10.1,11.9][pair+1])<1e-6)
        assert.ok(Math.abs(knee.distanceTo(coxa)/scale-[12.1,8.2,9.7][pair+1])<1e-6)
      }
      previous=feet
    }
  }
})

test('the current follows the mapped river and clock, without rebuilding geometry on every tick',()=>{
  const r={scene:new Scene()},s={time:1}
  for(const level of [0,.5,1]){
    stream(r,s,level)
    const {position,uv,color}=r.current.geometry.attributes
    let next=0,width=0,progress=0,log=0
    for(let i=0;i<position.count;i++){
      const p={x:position.getX(i),y:position.getZ(i)}
      const side=uv.getY(i)*118
      width=Math.max(width,2*Math.abs(side))
      if(onBridge(p)){
        log++
        assert.equal(color.getW(i),0)
      }else assert.ok(riverWet(p,level))
      if(side!==0)continue
      if(p.x===river[next]?.[0]&&p.y===river[next]?.[1])next++
      assert.ok(uv.getX(i)>=progress)
      progress=uv.getX(i)
    }
    assert.equal(next,river.length)
    assert.ok(log>0)
    assert.ok(Math.abs(width-.96*riverWidth(level))<.001)
    const {map,userData}=r.current.material,version=position.version
    const start=map.offset.x,wind=userData.shift.value
    stream(r,s,level)
    assert.equal(map.offset.x,start)
    assert.equal(userData.shift.value,wind)
    s.time+=.1
    stream(r,s,level)
    assert.ok(Math.abs((map.offset.x-start)*118-3.8)<1e-6)
    assert.ok(userData.shift.value>wind)
    assert.equal(version,position.version)
    assert.equal(r.scene.children.length,1)
  }
})
