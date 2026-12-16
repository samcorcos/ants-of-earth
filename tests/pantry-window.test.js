import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {pantryWindow} from '../src/pantry-window.js'
import {deliveryPose} from '../src/art.js'
import {forkSpace,turnPositions} from '../src/first-fork.js'

const gate={x:512,y:393,width:56,cmd:{type:'home',east:false}}
const scent={x:593,y:510,width:108,cmd:{type:'food'}}
const frame=(s,a,labels=[gate],areas=[])=>pantryWindow(s,a,labels,p=>p,1024,640,1.35,areas)

test('keep the first delivery in the nest, show the next under the yard, and preserve the receipt',()=>{
  const s=createGame(42)
  campaign(s)
  const a=s.ants[0], f=s.foods[0]
  command(s,{type:'move',x:f.x,y:f.y,scentId:0,repeat:true})
  let initial=0,later=0
  for(let i=0;i<1800&&s.stats.delivered<2;i++){
    step(s)
    if(a.task!=='deposit')continue
    const before={...a}
    if(!s.stats.delivered){
      initial++
      assert.equal(frame(s,a),undefined)
    }else{
      later++
      assert.equal(frame(s,a).cmd.action,'scene')
      const small=frame(s,a,[gate,scent])
      assert.ok(small.x+small.width/2<scent.x-scent.width/2)
      assert.equal(a.haul.loads,1)
      assert.equal(a.load,'sugar')
    }
    assert.deepEqual(a,before)
  }
  assert.ok(initial>80&&later>80)
  assert.equal(s.stats.delivered,2)
  assert.equal(a.haul.loads,2)
  assert.equal(a.load,null)
})

test('never cover the route, physical food, visible ants or fixed controls with the pantry',()=>{
  const a={task:'deposit',inside:true,load:'sugar',haul:{loads:1}}
  const s={ants:[a],foods:[]}
  const point={x:512,y:470}
  assert.ok(frame(s,a))
  assert.equal(frame(s,a,[gate,{...point,width:130}]),undefined)
  assert.equal(frame(s,a,[gate],[{left:400,right:670,top:400,bottom:600}]),undefined)
  assert.equal(frame({...s,ants:[a,point]},a),undefined)
  assert.ok(frame({...s,ants:[a,{...point,rival:true}]},a))
  assert.equal(frame({...s,ants:[a,{...point,rival:true,visible:true}]},a),undefined)
  assert.equal(frame({...s,foods:[{...point,seen:true,amount:1}]},a),undefined)
  assert.equal(frame({...s,shaft:{}},a),undefined)
  assert.equal(frame(s,{...a,inside:false}),undefined)
  assert.equal(frame(s,{...a,task:'feed'}),undefined)
})

test('at the pantry pivot toward the appropriate stores before leaning into the pile',()=>{
  for(const load of ['sugar','protein'])for(const angle of [0,1.1,-2.9,3.13]){
    const a={load,angle,inside:true,task:'deposit',progress:0}
    assert.deepEqual(deliveryPose(a),{angle,lean:0})
    let last=angle
    for(let i=1;i<=90;i++){
      const pose=deliveryPose({...a,progress:i/90})
      assert.ok(Math.abs(last-pose.angle)<.19)
      if(i<30)assert.equal(pose.lean,0)
      last=pose.angle
    }
    const sign=load==='sugar'?-1:1
    assert.ok(Math.hypot(Math.cos(last)*24.8-sign*24,Math.sin(last)*24.8-21)<8)
    assert.equal(deliveryPose({...a,inside:false}),null)
  }
})

test('the compact fork stays reachable as the nest passes under the journal',()=>{
  // Actual paused positions going out to Peach and returning at 1024 by 640.
  for(const [wx,wy,x,y,sx,sy] of [[550,316,425,330,583,392],[523,311,117,490,275,514],[490,326,341,343,499,404]]){
    const labels=[{x,y:y+74,width:56},{x:sx,y:sy,width:131}]
    const open=p=>forkSpace(p.x,p.y,125,labels,{x:wx,y:wy},1024,640,1.35)&&
      (p.x>354||p.y>302)
    const positions=turnPositions(x,y,146)
    assert.ok(!positions.slice(0,5).some(open))
    assert.ok(positions.some(open))
  }
})
