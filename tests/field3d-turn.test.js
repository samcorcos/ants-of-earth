import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {legPose,turnStep} from '../src/field3d.js'

test('pivoting in place steps through an arc, pausing preserves it, straight travel needs no correction',()=>{
  const old={x:40,y:50,angle:1,time:1}
  const spot={x:40,y:50,time:1+1/60}
  const step=turnStep(old,spot,1.18,1,0)
  assert.ok(step.turn>0&&step.advance>0)
  assert.equal(step.forward,0)
  assert.equal(step.across,0)
  assert.equal(turnStep({...spot,angle:1.18,step},spot,1.18,1,0),step)
  assert.equal(turnStep(old,{...spot,x:41},1,1,1),null)
})

test('turns in either direction hold the supporting claws and preserve segment lengths',()=>{
  for(const hz of [30,60,120])for(const sign of [-1,1])for(const scale of [.85,1,1.23]){
    let old={x:0,y:0,time:0,angle:0,gait:0,feet:[]}
    let contacts=0,planted=0
    for(let i=1;i<=hz;i++){
      const angle=sign*i*11/hz
      const c=Math.cos(angle),s=Math.sin(angle),travel=94/hz
      const now={time:i/hz,x:old.x+c*travel,y:old.y+s*travel,angle,feet:[]}
      const step=turnStep(old,now,angle,scale,travel)
      now.gait=(old.gait+step.advance)%1
      const P=(x,y,z)=>new Vector3(now.x+scale*(x*c-z*s),scale*y,now.y+scale*(x*s+z*c))
      for(const side of [-1,1])for(const pair of [-1,0,1]){
        const last=old.feet[now.feet.length]
        const q=legPose(P,7.7,pair,side,now.gait,1,last,null,scale,0,step)
        now.feet.push(q)
        assert.ok(Math.abs(q.knee.distanceTo(q.foot)/scale-[13.1,10.1,11.9][pair+1])<1e-6)
        assert.ok(Math.abs(q.knee.distanceTo(q.coxa)/scale-[12.1,8.2,9.7][pair+1])<1e-6)
        if(last&&last.phase<=q.phase&&q.phase<=.6){
          contacts++
          if(last.claw.equals(q.claw)&&last.foot.equals(q.foot))planted++
        }
      }
      old=now
    }
    assert.ok(contacts>hz,`Only ${contacts} stance pairs at ${hz} Hz`)
    assert.ok(planted/contacts>.95,`${planted}/${contacts} held at ${hz} Hz, scale ${scale}`)
  }
})
