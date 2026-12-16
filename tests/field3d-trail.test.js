import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {chooseTrip} from '../src/first-trip.js'
import {campaign} from '../src/campaign.js'
import {passingSpot,trailMarks} from '../src/field3d.js'

function marks(s,a){
  const out=[]
  trailMarks(s,a,(x,y,angle,size)=>out.push({x,y,angle,size}))
  return out
}

// A northward walk around the oak's first rock, followed by an ordinary
// return. A learned outbound walk alone doesn't prescribe the way home.
test('02 sees the bend that 01 walked, then brings the peach home by a different route',()=>{
  const s=createGame(42),f=s.foods[0],teacher=s.ants[0]
  campaign(s)
  function drive(dx,dy,n){
    for(let i=0;i<n;i++){
      command(s,{type:'drive',dx,dy})
      step(s)
    }
  }
  drive(0,-1,62)
  const corner={x:teacher.x,y:teacher.y}
  drive(1,0,55)
  command(s,f.seen?{type:'food',id:0}:{type:'move',x:f.x,y:f.y,scentId:0})
  assert.equal(marks(s,teacher).length,0)
  while(!teacher.career.delivered&&s.tick<1000)step(s)
  chooseTrip(s,0,true)
  assert.ok(s.firstTrip?.repeat)
  command(s,{type:'exit'})
  while(s.issued<2&&s.tick<5500)step(s)
  const b=s.ants.find(a=>a.number===2&&!a.rival)
  assert.equal(b.haul.source,0)
  command(s,{type:'follow',id:b.id})
  // Following 02 gives her teacher back to Auto. The two start on
  // the same point and take the same turn a single tick apart.
  const lanes=new WeakMap()
  let previous
  function advance(){
    const {x,y}=teacher
    const q=passingSpot(lanes,b,teacher,s.time)
    assert.ok(Math.hypot(q.x-b.x,q.y-b.y)>35)
    if(previous)assert.ok(Math.hypot(previous.x-q.x,previous.y-q.y)<4.5)
    if(s.tick===5440)assert.ok(q.x>b.x+35,'Northbound workers merged')
    if(s.tick===5556)assert.ok(q.y>b.y+35,'Eastbound workers merged')
    assert.deepEqual(passingSpot(lanes,b,teacher,s.time),q)
    assert.equal(teacher.x,x)
    assert.equal(teacher.y,y)
    previous=q
    step(s)
  }
  while(s.tick<5460)advance()
  const before=JSON.stringify(s),trail=marks(s,b)
  assert.ok(trail.some(q=>q.x===corner.x&&q.y>corner.y+40))
  assert.ok(trail.some(q=>q.x>corner.x+40&&q.y===corner.y))
  assert.ok(trail.every(q=>q.x===corner.x||q.y===corner.y))
  assert.equal(JSON.stringify(s),before)
  const seen=new Set(trail.map(q=>q.x+'/'+q.y))
  let samples=0
  while(!b.load&&s.tick<5800){
    advance()
    if(b.load)break
    const all=marks(s,b)
    assert.ok(all.length>0&&all.length<=32)
    if(s.tick===5480)assert.ok(all.filter(q=>seen.has(q.x+'/'+q.y)).length>=12)
    samples++
  }
  assert.ok(samples>130)
  assert.equal(b.load,'sugar')
  assert.equal(marks(s,b).length,0)
  assert.ok(b.path.some(q=>q.y>1180))
  for(let i=0;i<12;i++)advance()
})

test('a hidden, stale, interrupted or unassigned route gives no direction',()=>{
  const home={x:0,y:0},line=[home,{x:120,y:0},{x:120,y:240}]
  const f={seen:true,taught:true,fades:370,line,amount:3}
  const a={auto:true,x:60,y:0,source:0,path:line.slice(1),task:'forage'}
  const s={time:200,home,foods:[f]}
  const given=(food={},worker={})=>marks({...s,foods:[{...f,...food}]},{...a,...worker})
  const full=given()
  assert.ok(full.length)
  for(const food of [{seen:false},{taught:false},{fades:190},{amount:0},{alarm:225},{line:null}])
    assert.deepEqual(given(food),[])
  for(const worker of [{rival:true},{auto:false},{inside:true},{task:'drive'},{source:1},{path:[line[2]]},{y:4}])
    assert.deepEqual(given({},worker),[])
  assert.deepEqual(given({fades:230}),full.map(q=>({...q,size:q.size*.5})))
})

test('planned bends work both ways and never preview a replacement mid-leg',()=>{
  const home={x:0,y:0},path=[home,{x:60,y:0},{x:60,y:100}]
  const f={...path.at(-1),seen:true,planned:{placed:100,path},amount:1}
  const s={time:200,home,foods:[f]}
  const a={source:0,x:38,y:0,path:path.slice(1),task:'forage',markedTrip:true}
  assert.ok(marks(s,a).some(q=>q.x===60&&q.y>30))
  const b={...a,x:60,y:71,load:'sugar',path:path.slice(0,-1).reverse(),task:'home'}
  f.amount=0
  assert.equal(marks(s,a).length,0)
  assert.ok(marks(s,b).some(q=>q.x<30&&q.y===0))
  f.planned.path=[home,{x:30,y:70},f]
  assert.equal(marks(s,b).length,0)
})
