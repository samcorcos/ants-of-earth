import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {specimen,catchSite,liftingPair} from '../src/carrion.js'
import {groundHit} from '../src/field3d.js'
import {createGame,step,command} from '../src/sim.js'
import {campaign,advance} from '../src/campaign.js'

test('insect meshes fit the shared triangle buffer and can be picked at the body or the accessible rim',()=>{
  const s=createGame(42)
  for(const id of [1,2,4]){
    const f=s.foods[id],p=catchSite(f)
    for(const low of [true,false]){
      const model=specimen(f.name,low)
      const {position,color,normal}=model.attributes
      for(const attr of [position,color,normal]){
        assert.equal(attr.count,position.count)
        assert.ok(attr.array.every(Number.isFinite))
      }
      assert.ok(model.index.count<=6*position.count)
      assert.ok(model.index.array.every(i=>i<position.count))
      if(low)assert.ok(model.index.count/3<1500)
    }
    const a={x:f.x-37,y:f.y+64}
    const camera=new PerspectiveCamera(40,1366/768,5,1300)
    camera.position.set(a.x,48,a.y+100)
    camera.lookAt(a.x,7,a.y)
    camera.updateMatrixWorld()
    function hit(x,y,z){
      const q=new Vector3(x,y,z).project(camera)
      return groundHit(camera,q.x,q.y,s,a)?.food
    }
    f.seen=false
    assert.equal(hit(p.x,p.height,p.z),undefined)
    f.seen=true
    assert.equal(hit(p.x,p.height,p.z),f)
    assert.equal(hit(f.x,0,f.y),f)
    f.amount=0
    assert.equal(hit(p.x,p.height,p.z),undefined)
  }
})

test('a helper is on her way, then two workers take separate portions only if two remain',()=>{
  const s=createGame(42),w=campaign(s),a=s.ants[0],f=s.foods[2]
  const run=(stop,n=2000)=>{while(!stop()&&n-->0){step(s);advance(w,1/30)}assert.ok(stop())}
  command(s,{type:'auto'})
  run(()=>s.time>=182,6500)
  command(s,{type:'move',x:f.x-37,y:f.y+64})
  run(()=>a.task==='idle'&&!a.inside)
  command(s,{type:'food',id:f.id})
  run(()=>a.task==='waiting')
  assert.equal(liftingPair(s,a),undefined)
  command(s,{type:'help'})
  const b=liftingPair(s,a)
  assert.equal(b.number,2)
  const last=structuredClone(s)
  last.foods[2].amount=1
  for(let i=0;i<700&&!last.ants[0].load;i++)step(last)
  assert.equal(last.ants[0].load,'protein')
  assert.equal(liftingPair(last,last.ants[0]),undefined)
  run(()=>a.load)
  assert.equal(a.load,'protein')
  assert.equal(b.load,'protein')
  assert.equal(liftingPair(s,a),b)
  assert.equal(liftingPair(s,b),a)
  run(()=>s.tick-a.pairedAt>=66)
  assert.equal(liftingPair(s,a),undefined)
})
