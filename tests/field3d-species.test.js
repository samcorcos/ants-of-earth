import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {frameScale} from '../src/descent.js'
import {createGame} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {fieldMarks,legPose} from '../src/field3d.js'

test('worker shape follows lineage and keeps the separate rival appearance',()=>{
  for(const species of ['trail','guard','seed','fungus']){
    const s=createGame(42)
    campaign(s,species)
    const a=s.ants[0]
    const marks=fieldMarks(s,a)
    assert.equal(!!marks.single,species==='guard')
    assert.equal(!!marks.club,species==='trail')
    assert.equal(!!marks.beard,species==='seed')
    assert.equal(!!marks.lobes,species==='fungus')
    assert.equal(marks.spines||0,{trail:1,guard:0,seed:0,fungus:3}[species])
    assert.equal(fieldMarks(s,{...a,role:'guard',load:'sugar'}),marks)
    assert.notEqual(fieldMarks(s,{...a,rival:true}),marks)
  }
  assert.equal(fieldMarks({},{}),fieldMarks({lineage:{species:'trail'}},{}))
})

test('scaled legs keep femur and tibia lengths and planted tarsi through a stride',()=>{
  for(const size of [-1,0,1]){
    const scale=frameScale({career:{frame:{size}}})
    let contacts=0
    for(const pair of [-1,0,1])for(const side of [-1,1]){
      let old
      const femur=[12.1,8.2,9.7][pair+1]*scale,tibia=[13.1,10.1,11.9][pair+1]*scale
      for(let tick=0;tick<72;tick++){
        const P=(x,y,z)=>new Vector3(scale*(x+tick*.5),y*scale,z*scale)
        const leg=legPose(P,7.7,pair,side,tick/36,1,old,()=>1.4,scale)
        const {coxa,foot,knee,phase,claw}=leg
        assert.ok(Math.abs(knee.distanceTo(coxa)-femur)<1e-5)
        assert.ok(Math.abs(knee.distanceTo(foot)-tibia)<1e-5)
        if(phase<=.6){
          assert.equal(claw.y,1.4+.26*scale)
          if(old&&old.phase<=phase){
            assert.equal(old.claw,claw)
            contacts++
          }
        }
        old=leg
      }
    }
    assert.ok(contacts>230)
  }
})
