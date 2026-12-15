import {test} from 'node:test'
import assert from 'node:assert/strict'
import {convoySpot} from '../src/field3d.js'

test('a lens escort separates workers on a shared centerline without multiplying the brood',()=>{
  const h={ids:[3,6,8],step:'inspect'}
  const s={searchNest:h,brood:[{stage:'pupa'},{stage:'larva'}]}
  const spot=Object.freeze({x:1147,y:1200,time:34})
  const scouts=h.ids.map((id,i)=>({id,inspecting:i?'brood':'queen',angle:0}))
  assert.equal(convoySpot(s,scouts[0],spot),spot)
  assert.equal(convoySpot(s,scouts[1],spot).brood,null)
  h.step='escort'
  for(const angle of [0,1.25,3.03,-.88]){
    const [head,left,right]=scouts.map(a=>convoySpot(s,a,spot,angle))
    assert.equal(head,spot)
    assert.equal(left.brood,s.brood[0])
    assert.equal(right.brood,s.brood[1])
    assert.ok(Math.hypot(right.x-left.x,right.y-left.y)>60)
    for(const p of [left,right]){
      const behind=(head.x-p.x)*Math.cos(angle)+(head.y-p.y)*Math.sin(angle)
      assert.ok(behind>20)
      assert.equal(p.time,spot.time)
    }
  }
  s.brood.pop()
  assert.ok(!convoySpot(s,scouts[2],spot).brood)
  s.brood.push({stage:'egg'})
  scouts[2].inspecting='guide'
  assert.equal(convoySpot(s,scouts[2],spot).brood,null)
  delete s.searchNest
  assert.equal(convoySpot(s,scouts[1],spot),spot)
})
