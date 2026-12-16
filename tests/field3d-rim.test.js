import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DodecahedronGeometry,Quaternion,Ray,Vector3} from 'three'
import {clawTip,crossingPose,footholds,legPose} from '../src/field3d.js'

const v=(x,y,z)=>new Vector3(x,y,z)
const stone=new DodecahedronGeometry(1,0)
const attr=stone.attributes.position
const vertices=Array.from({length:attr.count},(_,i)=>new Vector3().fromBufferAttribute(attr,i))

// Independent check against the rendered facets, including narrow ridges
// between otherwise unobstructed endpoints.
function bedOf(...rocks){
  const bed=footholds(stone),faces=[]
  for(const [x,y,z,w,h,d] of rocks){
    bed.add(x,y,z,w,h,d)
    for(const p of vertices)faces.push(v(x+p.x*w,y+p.y*h,z+p.z*d))
  }
  const ray=new Ray(v(0,20,0),v(0,-1,0)),hit=new Vector3()
  function check(p){
    ray.origin.set(p.x,20,p.z)
    for(let i=0;i<faces.length;i+=3){
      if(ray.intersectTriangle(faces[i],faces[i+1],faces[i+2],false,hit)){
        assert.ok(p.y>=hit.y-1e-6,`Buried at ${p.toArray()} under ${hit.y}`)
      }
    }
  }
  return {bed,check}
}

test('the ankle clears a ridge without moving the planted toe or stretching the foot',()=>{
  const {bed,check}=bedOf([1.12,.21,.18,.75,1.83,.71],[2.93,.38,0,.88,1.02,.72],[4.63,.05,0,.59,.86,.45])
  const foot=v(0,.62,0),claw=v(4,.26,0)
  assert.equal(bed.top(foot.x,foot.z),0)
  assert.equal(bed.top(claw.x,claw.z),0)
  assert.ok(bed.top(1.1,0)>foot.y)
  const length=foot.distanceTo(claw)
  const ankle=bed.link(claw,foot,length,.26,.62)
  assert.ok(ankle.y>foot.y)
  assert.ok(Math.abs(ankle.distanceTo(claw)-length)<1e-8)
  const tip=clawTip(ankle,claw,bed,bed.top,1)
  assert.ok(Math.abs(claw.distanceTo(tip)-1.45)<1e-8)
  const points=[ankle,claw,tip]
  for(let i=1;i<points.length;i++){
    for(let j=0;j<=40;j++)check(points[i-1].clone().lerp(points[i],j/40))
  }
  assert.deepEqual(foot,v(0,.62,0))
  assert.deepEqual(claw,v(4,.26,0))
  bed.reset()
  assert.ok(bed.link(claw,foot,length,.26,.62).distanceTo(foot)<1e-8)
})

test('a loaded worker pitches over the entrance, keeps her feet planted and settles back to level',()=>{
  const {bed,check}=bedOf([0,.38,0,4.05,5.45,4.05],[3,.38,-2,3.22,4.23,3.22])
  const yaw=new Quaternion().setFromAxisAngle(v(0,1,0),-.67)
  const h=7.1,rear=-13.04,backY=2.12,chin=2.75
  for(const scale of [.85,1,1.23]){
    let ascending=false,descending=false,previous,contacts=0
    for(let i=0;i<=160;i++){
      const center=v(i*.625-50,0,0).applyQuaternion(yaw)
      const spot={x:center.x,y:center.z}
      const stance=(x,y,z)=>v(x,y,z).multiplyScalar(scale).applyQuaternion(yaw).add(center)
      const {P,q}=crossingPose(bed,spot,yaw,0,scale,h,rear,backY,chin,true)
      const back=P(rear,backY,0),head=P(12.6,chin,0),bite=P(22,h-5.3,0)
      for(const p of [back,head,bite,P(2,h-3.9,0)])check(p)
      if(i===0||i===160)assert.deepEqual(q,yaw)
      const rise=P(12.6,h,0).y-P(rear,h,0).y
      if(rise>2)ascending=true
      if(rise< -2)descending=true
      assert.ok(q.angleTo(yaw)<.15)
      assert.ok(Math.abs(head.distanceTo(back)-scale*Math.hypot(12.6-rear,chin-backY))<1e-6)
      const gait=(i*.625/(18*scale))%1
      const leg=legPose(P,h,-1,1,gait,1,previous,bed.top,scale,0,null,null,{stance,bed})
      assert.ok(Math.abs(leg.knee.distanceTo(leg.coxa)-12.1*scale)<1e-6)
      assert.ok(Math.abs(leg.foot.distanceTo(leg.knee)-13.1*scale)<1e-6)
      assert.ok(Math.abs(leg.foot.distanceTo(leg.claw)-Math.hypot(3.2,2.33,.36)*scale)<1e-6)
      if(leg.phase<=.6){
        assert.ok(Math.abs(leg.claw.y-.26*scale)<1e-6)
        if(previous&&previous.phase<=leg.phase){
          assert.equal(leg.claw,previous.claw)
          contacts++
        }
      }
      previous=leg
    }
    assert.ok(contacts>80,`Only ${contacts} planted at ${scale}`)
    assert.ok(ascending&&descending,`Missed a slope at ${scale}`)
  }
})
