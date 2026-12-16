import test from 'node:test'
import assert from 'node:assert/strict'
import {americanRiver} from '../src/geography.js'
import {breeze,meters} from '../src/breeze.js'
import {hazel,crossings,landmark} from '../src/hazel.js'
import {windowAnchor,windows} from '../src/cover.js'
import {parkSeed,parkPace} from '../src/park.js'
import {firstCarrier,firstForecast} from '../src/first-patch.js'
import {patchPlan,patchRoutes} from '../src/patch-routes.js'
import {createGame,command,step} from '../src/sim.js'
import {first,next} from './hazel-run.js'

const north=1800001391,river=1800001446,canal=1800001502,highway=1800001611
const channel=americanRiver.split('M').slice(1).map(s=>s.split('L').map(p=>p.split(' ').map(Number)))
function nearest([x,y],signed=false){
  let d=Infinity,sign=1
  for(const path of channel)for(let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1],[bx,by]=path[i]
    const dx=bx-ax,dy=by-ay
    const r=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)))
    const m=Math.hypot(x-ax-dx*r,y-ay-dy*r)
    if(m<d){
      d=m
      if(signed)sign=Math.sign(y-ay-dy*r)
    }
  }
  return d*meters*sign
}

test('each Hazel Avenue inventory point lands in its own public patch',()=>{
  const three=windows().filter(p=>hazel(p.seed))
  assert.deepEqual(three.map(p=>p.seed),[river,canal,highway])
  for(const [i,p] of three.entries()){
    const q=hazel(p.seed)
    assert.equal(q,crossings[i])
    assert.equal(p.shade,0)
    const [x,y]=windowAnchor(p.seed,1110,1080),[u,v]=windowAnchor(p.seed,1590,1400)
    assert.ok(x<=q.x&&q.x<u&&y<=q.y&&q.y<v)
    for(let x=1110;x<=1590;x+=30)for(let y=1080;y<=1400;y+=20){
      const distance=nearest(windowAnchor(p.seed,x,y))
      assert.equal(breeze(x,y,p.seed),distance<80)
      assert.equal(parkPace(x,y,0,p.seed),distance<80?1:.26)
      assert.equal(parkPace(x,y,60,p.seed),1)
    }
  }
  assert.equal(hazel(parkSeed),undefined)
  assert.equal(breeze(1250,1120,parkSeed),false)
  assert.equal(breeze(1150,1079,river),false)
  assert.deepEqual([river,canal,highway].map(seed=>{
    const t=patchRoutes(seed)
    return [t.direct,t.detour]
  }),[[54,40],[57,59],[57,68]])
})

function sides(seed){
  const {way}=patchRoutes(seed)
  const distances=[]
  for(const route of [[],way]){
    const points=[{x:1150,y:1200},...route,{x:1550,y:1200}]
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      for(let j=0;j<=100;j++){
        const x=a.x+(b.x-a.x)*j/100,y=a.y+(b.y-a.y)*j/100
        distances.push(nearest(windowAnchor(seed,x,y),true))
      }
    }
  }
  return [Math.min(...distances),Math.max(...distances)]
}

test('two sides of Hazel favor opposite rims, and a nearer north yard straddles the watercourse',()=>{
  const pin=crossings[0]
  const range=p=>Math.hypot(p.x-pin.x,p.y-pin.y)
  const closest=[...windows()].sort((a,b)=>range(a)-range(b)).slice(0,5)
  assert.deepEqual(closest.map(p=>p.seed),[river,1800001392,1800001500,1800001501,north])
  assert.ok(sides(river)[0]>50)
  assert.ok(sides(1800001500)[0]>0&&sides(1800001501)[0]>0)
  const [lo,hi]=sides(1800001392)
  assert.ok(lo<0&&hi>0)
  assert.ok(sides(north)[1]<-9)
  assert.equal(hazel(north),undefined)
  assert.equal(landmark(1800001392),undefined)
  assert.ok(patchRoutes(1800001392).overlap)
  for(const [seed,short,side] of [[north,'River N','South rim'],[river,'River S','North rim']]){
    const r=patchRoutes(seed)
    assert.equal(r.overlap,false)
    assert.equal(landmark(seed).short,short)
    assert.equal(r.label,side)
    assert.ok(r.direct>r.detour)
  }
})

test('returning to the peach plan cannot reassign a sister or an occupied worker',()=>{
  const s=createGame(river,'park'),a=s.ants[0],f=s.foods[0],old=JSON.stringify(s)
  const p=patchPlan(s,a.id)
  assert.equal(p.first.number,a.number)
  assert.equal(patchPlan(s,a.id+1).first,undefined)
  assert.ok(firstForecast(s,f,p.direct,true,false).duration(p.direct)<p.first.direct)
  assert.equal(firstForecast(s,f,p.direct,false,true),undefined)
  assert.equal(JSON.stringify(s),old)
  for(const patch of [{auto:true},{inside:true},{grip:true},{task:'guard'},{health:.6},
    {errand:{}},{haul:{}},{load:'protein'},{x:a.x+20}]){
    assert.equal(firstCarrier({...s,ants:[{...a,...patch}]},f,a.id),undefined)
  }
  for(const patch of [{taught:true},{planned:{}},{seen:false},{alarm:s.time+30}]){
    assert.equal(firstCarrier(s,{...f,...patch},a.id),undefined)
  }
})

test('one-trip and Repeat estimates respect the chosen worker, the light and visible rivals',()=>{
  for(const seed of [north,river,canal]){
    const s=createGame(seed,'park'),a=s.ants[0],f=s.foods[0],p=patchPlan(s,s.player)
    const single=firstForecast(s,f,p.bridge,true,false)
    const eta=single.duration(p.bridge)
    assert.ok(eta<p.first.bridge)
    const near={...p.bridge,risk:true}
    assert.match(firstForecast(s,f,near,true,false).detail,/Rival nearby/)
    const smaller=structuredClone(s)
    smaller.ants[0].career.frame={size:-1}
    const slow=firstForecast(smaller,f,p.bridge,true,false)
    assert.ok(slow.duration(p.bridge)>eta)
    command(s,{type:'trail',id:0,points:p.bridge.waypoints})
    command(s,{type:'food',id:0})
    while(!s.stats.delivered&&s.tick<2000)step(s)
    assert.equal(s.stats.delivered,1)
    assert.equal(a.haul,undefined)
    assert.ok(Math.abs(s.time-eta)<.6)
  }
})

test('same north rim wins by the American River, loses by the canal and loses under a cloud',()=>{
  const saving=(seed,age)=>first(seed,age,false).time-first(seed,age,true).time
  assert.ok(saving(north,0)>4)
  assert.ok(saving(north,60)<-7)
  assert.ok(saving(river,0)>4)
  assert.ok(saving(canal,0)<-1)
  assert.ok(saving(river,60)<-2)
})

test('a released sister can beat both fixed routes or miss a faster return under the next sun',()=>{
  const sunny=first(river,0,true),cloud=first(river,55,true),other=first(north,55,true)
  assert.ok(next(sunny,'auto').seconds+2<next(sunny,'keep').seconds)
  const late=next(cloud,'auto')
  assert.match(late.out,/Cloud cover/)
  assert.match(late.back,/Cloud cover/)
  assert.ok(late.seconds>next(cloud,'keep').seconds+3)
  const change=next(other,'auto')
  assert.match(change.out,/Cloud cover/)
  assert.match(change.back,/south rim/)
  assert.ok(change.seconds+2<next(other,'keep').seconds)
  assert.ok(change.seconds+4<next(other,'direct').seconds)
})

test('switching after the first load can rescue an east entrance or lose it to upkeep',()=>{
  for(const [seed,age,switchSaves] of [[north,63,true],[river,61,true],[canal,59,false]]){
    const s=first(seed,age,false,true)
    const direct=next(s,'keep',true),rim=next(s,'rim',true)
    const [open,late]=switchSaves?[rim,direct]:[direct,rim]
    assert.ok(open.finished<150&&open.open)
    assert.equal(open.sugar,0)
    assert.ok(late.finished>151&&!late.open)
    assert.equal(late.sugar,5)
  }
})
