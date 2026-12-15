import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {groundHit} from '../src/field3d.js'

test('the lens can aim from either side of a turn without revealing unknown or depleted fruit',()=>{
  const a={x:1350,y:1000}
  const f={x:1310,y:978,name:'Peach',seen:true,max:12,amount:11}
  const s={foods:[f],home:{x:1330,y:1030},shaft:{x:1390,y:1000}}
  for(const angle of [0,1,-1,3.1])for(const zoom of [.81,1,1.65]){
    const camera=new PerspectiveCamera(40,1366/768,5,1300)
    camera.position.set(a.x+Math.sin(angle)*100*zoom,53*zoom,a.y+Math.cos(angle)*100*zoom)
    camera.lookAt(a.x,7,a.y)
    camera.updateMatrixWorld()
    function aim(p,height=0){
      const q=new Vector3(p.x,height,p.y).project(camera)
      return groundHit(camera,q.x,q.y,s,a)
    }
    const point={x:1347,y:986}
    const hit=aim(point)
    assert.ok(Math.hypot(hit.x-point.x,hit.y-point.y)<1e-6)
    assert.equal(hit.food,undefined)
    assert.equal(hit.gate,undefined)
    assert.equal(aim(s.home).gate,'home')
    assert.equal(aim(s.shaft).gate,'shaft')
    assert.equal(aim(f).food,f)
    assert.equal(aim({x:f.x,y:f.y-23},12).food,f)
    f.seen=false
    assert.equal(aim(f).food,undefined)
    f.seen=true
    f.amount=0
    assert.equal(aim(f).food,undefined)
    f.amount=11
    assert.equal(aim({x:3000,y:2000}),null)
  }
})
