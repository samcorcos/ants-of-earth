import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DodecahedronGeometry,Ray,Vector3} from 'three'
import {footholds,legPose} from '../src/field3d.js'

test('vertical contact with a pebble matches independent triangle raycasts including its edges',()=>{
  const stone=new DodecahedronGeometry(1,0)
  const bed=footholds(stone)
  bed.add(12,.38,-20,3,4,2)
  const attr=stone.attributes.position
  const points=Array.from({length:attr.count},(_,i)=>new Vector3().fromBufferAttribute(attr,i))
  for(let x=-3;x<3.01;x+=.16)for(let z=-2;z<2.01;z+=.16){
    const ray=new Ray(new Vector3(x/3,5,z/2),new Vector3(0,-1,0))
    let expected=0
    for(let i=0;i<points.length;i+=3){
      const hit=ray.intersectTriangle(points[i],points[i+1],points[i+2],false,new Vector3())
      if(hit)expected=Math.max(expected,.38+4*hit.y)
    }
    assert.ok(Math.abs(bed.top(12+x,-20+z)-expected)<.00001)
  }
  bed.reset()
  assert.equal(bed.top(12,-20),0)
})

test('toes stay put on raised gravel while knees flex and the worker travels forward',()=>{
  const bed=footholds(new DodecahedronGeometry(1,0))
  const from=(x,y,z)=>new Vector3(x,y,z)
  const probe=legPose(from,7.7,1,-1,0,1)
  const {x,z}=probe.claw
  bed.add(x,0,z,2,1,2)
  bed.add(x,.38,z,3,4,3)
  const h=bed.top(x,z)
  assert.ok(h>3)
  let last
  for(let i=0;i<19;i++){
    const P=(x,y,z)=>new Vector3(x+i/2,y,z)
    const leg=legPose(P,7.7,1,-1,i/36,1,last,bed.top)
    assert.equal(leg.claw.y,h+.26)
    if(last)assert.equal(leg.claw,last.claw)
    assert.ok(Math.abs(leg.knee.distanceTo(leg.coxa)-9.7)<.00001)
    assert.ok(Math.abs(leg.knee.distanceTo(leg.foot)-11.9)<.00001)
    last=leg
  }
})
