import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {trackMotion,legPose,passingSpot,trailBearing} from '../src/field3d.js'

const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
test('six articulated legs keep their lengths and hold the same foothold through a turn',()=>{
  const lengths=[],feet=[]
  let contacts=0,x=0,z=0
  for(let tick=0;tick<300;tick++){
    const gait=(tick%36)/36
    const h=7.7+.48*Math.cos(gait*4*Math.PI)-(tick>144?.6:0)
    const theta=tick*.004,c=Math.cos(theta),s=Math.sin(theta)
    const P=(u,y,v)=>new Vector3(x+c*u-s*v,y,z+s*u+c*v)
    let planted=0,i=0
    for(const side of [-1,1])for(const pair of [-1,0,1]){
      const old=feet[i]
      const leg=legPose(P,h,pair,side,gait,1,old)
      const {coxa,knee,foot,claw,phase}=leg
      assert.ok(knee.y>coxa.y&&claw.y>=.25)
      const femur=coxa.distanceTo(knee),tibia=knee.distanceTo(foot)
      if(!old)lengths.push([femur,tibia])
      almost(femur,lengths[i][0])
      almost(tibia,lengths[i][1])
      if(phase<=.6){
        planted++
        almost(claw.y,.26)
        if(old&&old.phase<=phase){
          contacts++
          almost(claw.distanceTo(old.claw),0)
          almost(foot.distanceTo(old.foot),0)
        }
      }
      feet[i++]=leg
    }
    assert.ok(planted===3||planted===6)
    x+=.5*c;z+=.5*s
  }
  assert.ok(contacts>950)
})

test('a 30 Hz walk gains real interstitial poses without predicting across a stop',()=>{
  for(const fps of [60,90,120]){
    const memory={}
    const a={x:0,y:7,load:null}
    const interval=fps/30
    for(let i=0;i<=fps;i++){
      const tick=Math.floor(i/interval)
      a.x=3*tick
      const p=trackMotion(memory,a,tick/30,1/fps,false)
      almost(p.x,Math.max(0,i/interval-1)*3)
      almost(p.y,7)
      assert.ok(p.x<=a.x)
    }
    assert.equal(trackMotion(memory,a,1,1/fps,true).x,90)
    a.x=93
    a.load='sugar'
    assert.equal(trackMotion(memory,a,31/30,1/fps,false).x,93)
    a.x=490
    assert.equal(trackMotion(memory,a,32/30,1/fps,false).x,490)
    a.x=493
    assert.equal(trackMotion(memory,a,33/30,.1,false).x,493)
  }
})

test('two couriers using the same centerline pass in separate lanes in the lens',()=>{
  const a=Object.freeze({x:4,y:0})
  const lanes=new WeakMap(),b={angle:0,y:0,moving:true}
  let last
  for(let n=-75;n<=75;n++){
    b.x=a.x+n
    const spot=passingSpot(lanes,a,b,n+75)
    assert.equal(b.y,0)
    assert.equal(b.x,spot.x)
    if(Math.abs(n)>=70)assert.equal(spot.y,0)
    if(Math.abs(n)<25)almost(spot.y,-23)
    if(last)assert.ok(Math.abs(spot.y-last.y)<1)
    last=spot
  }
  b.rival=true
  b.x=a.x
  assert.equal(passingSpot(lanes,a,b,160).y,b.y)
})

test('trail camera looks around a bend, holds at rest and turns the short way across south',()=>{
  const a={x:0,y:0,angle:0,path:[{x:0,y:0},{x:0,y:-40},{x:100,y:-40}]}
  almost(trailBearing(a,null,1/30),Math.PI/4)
  a.path=[]
  almost(trailBearing(a,1.5,1/30),1.5)
  a.path=[{x:-1,y:100}]
  const south=Math.PI-.01,turned=trailBearing(a,south,1/30)
  assert.ok(turned>south&&turned<Math.PI+.01)
  const first=trailBearing(a,0,1/30)
  assert.ok(first<0&&Math.abs(first)<=2.55/30)
  let heading=first
  for(let i=0;i<120;i++)heading=trailBearing(a,heading,1/30)
  almost(heading,Math.atan2(-1,-100))
})
