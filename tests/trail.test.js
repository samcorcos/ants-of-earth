import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {coolY,dist,passable,point} from '../src/terrain.js'
import {planRoute} from '../src/trail.js'

test('planned routes avoid stones and preserve waypoint order without editing the world',()=>{
  const s=createGame()
  const f=s.foods[0]
  f.seen=true
  const stops=[s.obstacles[0],{x:1640,y:930}]
  const before=structuredClone(s)
  const plan=planRoute(s,f,stops)
  assert.deepEqual(s,before)
  assert.deepEqual(plan.path[0],s.home)
  assert.deepEqual(plan.path.at(-1),point(f))
  assert.deepEqual(plan.waypoints,stops.map(p=>passable(s,p)))
  assert.ok(plan.path.indexOf(plan.waypoints[0])<plan.path.indexOf(plan.waypoints[1]))
  for(let i=1;i<plan.path.length;i++){
    const a=plan.path[i-1], b=plan.path[i]
    for(let j=0;j<=100;j++){
      const q={x:a.x+(b.x-a.x)*j/100,y:a.y+(b.y-a.y)*j/100}
      assert.ok(s.obstacles.every(o=>dist(q,o)>=o.r+7))
    }
  }
})

test('only visible rivals at contact distance of a stretch trigger a warning',()=>{
  const s=createGame()
  s.obstacles=[]
  const f={x:1750,y:1200,seen:true}
  const rival=s.ants.find(a=>a.rival)
  Object.assign(rival,{x:1341,y:1244.99,visible:false})
  const direct=planRoute(s,f)
  assert.equal(direct.risk,false)
  assert.equal(direct.seconds,26)
  rival.visible=true
  const unsafe=planRoute(s,f)
  assert.equal(unsafe.risk,true)
  assert.ok(unsafe.stretches.some(p=>p.risk)&&unsafe.stretches.some(p=>!p.risk))
  assert.equal(planRoute(s,f,[{x:1341,y:1040}]).risk,false)
  rival.inside=true
  assert.equal(planRoute(s,f).risk,false)
})

test('a shaded detour costs time when cool and saves time when the slab heats up',()=>{
  const s=createGame()
  s.home={x:1810,y:1100}
  s.obstacles=[]
  const target={x:2280,y:1100,seen:true}
  const crack=Array.from({length:8},(_,i)=>({x:1880+i*50,y:coolY(1880+i*50)}))
  const cool=planRoute(s,target)
  assert.equal(cool.hot,false)
  assert.ok(cool.seconds<planRoute(s,target,crack).seconds)
  s.heat=1
  const shortcut=planRoute(s,target)
  const shaded=planRoute(s,target,crack)
  assert.equal(shortcut.hot,true)
  assert.ok(shortcut.seconds>shaded.seconds)
  assert.equal(shaded.hot,false)
})

test('unknown patches and broken points yield no route, only eight stops count',()=>{
  const s=createGame()
  const f=s.foods[0]
  assert.deepEqual(planRoute(s,f).path,[])
  f.seen=true
  assert.deepEqual(planRoute(s,f,[{}]).path,[])
  const points=Array.from({length:12},(_,i)=>({x:300+i*12,y:100}))
  assert.deepEqual(planRoute(s,f,points),planRoute(s,f,points.slice(0,8)))
})

test('a standing order sends a worker around both bends and back in reverse after restoring a save',()=>{
  let s=createGame()
  const points=[{x:1120,y:910},{x:1350,y:905}]
  command(s,{type:'trail',id:0,points})
  assert.equal(s.foods[0].planned,undefined,'an undiscovered patch cannot be targeted')
  command(s,{type:'move',...point(s.foods[0])})
  for(let i=0;i<30*12&&!s.foods[0].seen;i++)step(s)
  assert.equal(s.foods[0].seen,true)
  command(s,{type:'trail',id:0,points})
  assert.deepEqual(s.foods[0].planned.points,points)
  command(s,{type:'food',id:0})
  const checkpoints=[]
  let loaded=false
  for(let i=0;i<30*70&&!s.stats.delivered;i++){
    step(s)
    const a=s.ants.find(v=>v.id===s.player)
    if(!loaded&&a.load){
      loaded=true
      s=JSON.parse(JSON.stringify(s))
    }
    for(const [index,p] of points.entries()){
      if(dist(a,p)<.001)checkpoints.push([index,a.load])
    }
  }
  assert.deepEqual(checkpoints,[[0,null],[1,null],[1,'sugar'],[0,'sugar']])
  assert.equal(s.stats.delivered,1)
  command(s,{type:'trail',id:0,points:null})
  assert.equal(s.foods[0].planned,null)
})

test('an autonomous carrier obeys the same marked route from the pantry',()=>{
  const s=createGame(), a=s.ants[0], f=s.foods[0]
  const points=[{x:1120,y:1000},{x:1350,y:965}]
  command(s,{type:'move',...point(f)})
  for(let i=0;i<30*12&&!f.seen;i++)step(s)
  command(s,{type:'food',id:f.id})
  for(let i=0;i<30*30&&!s.stats.delivered;i++)step(s)
  assert.ok(a.inside&&f.taught)
  command(s,{type:'trail',id:f.id,points})
  command(s,{type:'assign',id:f.id})
  command(s,{type:'auto'})
  const visits=[]
  for(let i=0;i<30*50&&s.stats.delivered<2;i++){
    step(s)
    for(const [index,p] of points.entries())if(dist(a,p)<.001)visits.push([index,a.load])
  }
  assert.deepEqual(visits,[[0,null],[1,null],[1,'sugar'],[0,'sugar']])
  assert.equal(s.stats.delivered,2)
})

test('a worker standing at food picks it up before using the marked return path',()=>{
  const s=createGame()
  const f=s.foods[0], a=s.ants[0]
  command(s,{type:'move',...point(f)})
  for(let i=0;i<300;i++)step(s)
  assert.ok(dist(a,f)<5)
  command(s,{type:'trail',id:f.id,points:[{x:1200,y:900}]})
  command(s,{type:'food',id:f.id})
  for(let i=0;i<5;i++)step(s)
  assert.equal(a.load,'sugar')
  assert.ok(a.path.some(p=>p.x===1200 && p.y===900))
})
