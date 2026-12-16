import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {gunzipSync} from 'node:zlib'
import {campaign,site} from '../src/campaign.js'
import {firstDuration} from '../src/first-duration.js'
import {chooseTrip} from '../src/first-trip.js'
import {firstReturn} from '../src/old-trail.js'
import {dump,load} from '../src/save.js'
import {command,createGame} from '../src/sim.js'
import {dist,point} from '../src/terrain.js'
import {play} from './shoreline-run.js'

function restore(data){
  const {s,realm}=load(data)
  site(realm).sim=s
  return realm
}
function reload(w){
  const nodes=w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)
  return restore(dump({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true}))
}

const rock={x:1290,y:1120,r:50}
const gap=path=>Math.min(...path.map(p=>dist(p,rock)))
const crossing=path=>path.reduce((a,b)=>Math.abs(a.x-rock.x)<Math.abs(b.x-rock.x)?a:b).y

// Walk at 30 Hz using the ordinary controls. A curve glances off the
// opening rock. The wide turn, in contrast, clears its northern edge.
function gather(which){
  const s=createGame(42),w=campaign(s),f=s.foods[0],a=s.ants[0]
  const out=[],back=[]
  function sample(){
    if(!a.inside)(a.load?back:out).push(point(a))
  }
  function drive(dx,dy,ticks){
    for(let i=0;i<ticks;i++){
      sample()
      command(s,{type:'drive',dx,dy})
      play(w,1/30)
    }
  }
  if(which==='north'||which==='both'){drive(0,-1,62);drive(1,0,55)}
  if(which==='curve'){drive(1,0,28);drive(1,-1,59)}
  if(f.seen)command(s,{type:'food',id:0})
  else command(s,{type:'move',x:f.x,y:f.y,scentId:0})
  assert.ok(play(w,30,()=>{sample();return a.load}))
  if(which==='keys'){
    drive(0,-1,48)
    drive(-1,0,93)
    command(s,{type:'home'})
  }
  if(which==='both')command(s,{type:'bend',x:1290,y:1300})
  if(which==='bend')command(s,{type:'bend',x:1150,y:900})
  assert.ok(play(w,60,()=>{sample();return a.career.delivered}))
  assert.equal(s.rooms,0)
  assert.equal(s.issued,1)
  assert.ok(f.taught)
  return {w,out,back}
}

function learn(initial,copy=false,repeat=false){
  let w=reload(initial),s=site(w).sim
  const emerge=Math.ceil((1-s.brood.find(b=>b.stage==='pupa').progress)*240)
  const f=s.foods[0]
  let estimate=firstDuration(s,f,emerge)
  if(copy){
    const draft=firstReturn(site(w),0)
    assert.equal(draft.id,0)
    const preview=firstDuration(s,f,emerge,draft.points)
    assert.ok(preview>estimate)
    estimate=preview
    command(s,{type:'trail',id:0,points:draft.points})
    assert.ok(f.planned)
    assert.equal(firstDuration(s,f,emerge),estimate)
  }
  const status=chooseTrip(s,0,repeat)
  assert.equal(s.firstTrip?.source,0,status)
  if(repeat)command(s,{type:'cancel'})
  w=reload(w)
  s=site(w).sim
  assert.ok(play(w,220,()=>s.issued===2))
  const sister=()=>s.ants.find(a=>!a.rival&&a.number===2)
  const born=s.time,out=[],back=[]
  assert.equal(sister().source,0)
  for(let i=0;i<1600&&!sister().career.delivered;i++){
    if(i===51){
      const pending=sister().path
      w=reload(w)
      s=site(w).sim
      assert.deepEqual(sister().path,pending)
    }
    const b=sister()
    if(!b.inside)(b.load?back:out).push(point(b))
    play(w,1/30)
  }
  assert.equal(sister().career.firstTrip?.source,0)
  if(repeat)assert.equal(sister().haul?.loads,1)
  assert.ok(Math.abs(s.time-born-estimate)<.6)
  return {elapsed:s.time-born,out,back}
}

test('Worker 02 follows the actual northward turn after saving before and during the handoff',()=>{
  const plain=gather('direct'),north=gather('north')
  assert.equal(firstReturn(site(plain.w),0),undefined)
  const direct=learn(plain.w),copy=learn(north.w)
  assert.ok(crossing(plain.out)>1180&&crossing(direct.out)>1180)
  assert.ok(crossing(north.out)<1000)
  assert.ok(Math.abs(crossing(copy.out)-crossing(north.out))<1)
  assert.ok(copy.out.some(p=>dist(p,north.out[62])<.01))
  assert.ok(crossing(copy.back)>1180)
  assert.ok(copy.elapsed>direct.elapsed+2)
})

test('Worker 02 cannot cut a chord through the clearance when 01 slides round a rock',()=>{
  const teacher=gather('curve'),copy=learn(teacher.w)
  assert.ok(Math.abs(gap(teacher.out)-rock.r-8)<.01)
  assert.ok(gap(copy.out)>=rock.r+7)
})

test('an archived single-load bend costs both legs only if explicitly taught',()=>{
  const {w,back}=gather('bend'),n=site(w),s=n.sim
  const before=JSON.stringify(n),draft=firstReturn(n,0)
  assert.ok(draft.points.some(p=>p.x===1150&&p.y===900))
  assert.equal(JSON.stringify(n),before)
  assert.equal(firstReturn(n,1),undefined)
  assert.equal(firstReturn({...n,sim:{...s,rooms:1}},0),undefined)
  const alarm={...s.foods[0],alarm:s.time+30}
  assert.equal(firstReturn({...n,sim:{...s,foods:[alarm]}},0),undefined)
  const failed={...n.memories[0],fate:'Load lost'}
  assert.equal(firstReturn({...n,memories:[failed]},0),undefined)
  assert.ok(crossing(back)<1000)
  const direct=learn(w),copy=learn(w,true)
  assert.ok(crossing(direct.out)>1180&&crossing(direct.back)>1180)
  assert.ok(Math.abs(crossing(back)-crossing(copy.out))<2)
  assert.ok(Math.abs(crossing(back)-crossing(copy.back))<2)
  assert.ok(copy.elapsed>direct.elapsed+4)
})

test('a steered loaded walk is recoverable without an in-session marker',()=>{
  const {w,back}=gather('keys'),copy=learn(w,true)
  assert.ok(crossing(back)<940)
  assert.ok(Math.abs(crossing(back)-crossing(copy.out))<2)
  assert.ok(Math.abs(crossing(back)-crossing(copy.back))<2)
})

test('Worker 01 can finish a pre-change saved load, teach it and pass Repeat',()=>{
  const w=restore(gunzipSync(readFileSync(new URL('fixtures/saves/redirect-v6.json.gz',import.meta.url))).toString())
  const n=site(w),s=n.sim,a=s.ants[0]
  assert.equal(firstReturn(n,0),undefined)
  assert.equal(a.load,'sugar')
  command(s,{type:'bend',x:1150,y:900})
  assert.ok(play(w,30,()=>a.haul?.loads===2))
  const copy=learn(w,true,true)
  assert.ok(crossing(copy.out)<1000&&crossing(copy.back)<1000)
})

test('clearing and re-teaching a stored return preserves 01’s separate outward lesson',()=>{
  const {w,out,back}=gather('both'),n=site(w),s=n.sim,f=s.foods[0]
  assert.ok(crossing(out)<1000&&crossing(back)===1300)
  const original=structuredClone(f.line),draft=firstReturn(n,0)
  command(s,{type:'trail',id:0,points:draft.points})
  assert.ok(f.planned)
  const released=reload(w),full=site(released).sim
  command(full,{type:'trail',id:0,points:null})
  assert.equal(full.foods[0].line,null)
  command(s,{type:'trail',id:0,points:null,resumeWalk:true})
  assert.deepEqual(f.line,original)
  assert.equal(f.planned,null)
  const north=learn(w,false,true)
  assert.ok(crossing(north.out)<1000&&crossing(north.back)>1180)
  const after=reload(w),again=site(after),next=firstReturn(again,0)
  assert.deepEqual(next.points,draft.points)
  command(again.sim,{type:'trail',id:0,points:next.points})
  const south=learn(after,false,true)
  assert.equal(crossing(south.out),1300)
  assert.equal(crossing(south.back),1300)
  command(again.sim,{type:'dig'})
  assert.ok(play(after,30,()=>again.sim.rooms))
  command(again.sim,{type:'trail',id:0,points:null,resumeWalk:true})
  assert.equal(again.sim.foods[0].line,null)
})

test('teaching or clearing during a walk leaves the current leg alone until pickup',()=>{
  const {w}=gather('both')
  for(const clear of [false,true]){
    const trip=reload(w),n=site(trip),s=n.sim,a=s.ants[0]
    const teach={type:'trail',id:0,points:firstReturn(n,0).points}
    const undo={type:'trail',id:0,points:null,resumeWalk:true}
    if(clear)command(s,teach)
    command(s,{type:'repeat',id:0})
    assert.ok(play(trip,12,()=>!a.inside&&dist(s.home,a)>60))
    const before=structuredClone(a.path)
    command(s,clear?undo:teach)
    assert.deepEqual(a.path,before)
    assert.ok(play(trip,15,()=>a.load))
    const back=structuredClone(a.path)
    assert.equal(back.some(p=>p.y===1300),!clear)
    command(s,clear?teach:undo)
    assert.deepEqual(a.path,back)
    assert.ok(play(trip,28,()=>a.haul?.loads===1))
  }
})

test('ordinary Repeat keeps an archived first bend available until a newer bend replaces it',()=>{
  const {w}=gather('both'),n=site(w),s=n.sim,a=s.ants[0]
  const first=firstReturn(n,0)
  command(s,{type:'repeat',id:0})
  assert.ok(play(w,40,()=>a.career.delivered===2))
  const saved=reload(w),prior=site(saved),old=prior.memories[0],direct=prior.memories[1]
  assert.ok(old.path.some(p=>p.y===1300))
  assert.ok(!direct.path.some(p=>p.y===1300))
  assert.deepEqual(firstReturn(prior,0).points,first.points)
  for(const change of [{generation:99},{sampled:true},{fate:'Load lost'}])
    assert.equal(firstReturn({...prior,memories:[{...old,...change},direct]},0),undefined)
  command(prior.sim,{type:'trail',id:0,points:first.points})
  assert.equal(crossing(learn(saved,false,true).back),1300)
  assert.ok(play(w,20,()=>a.load))
  command(s,{type:'bend',x:1150,y:900})
  assert.ok(play(w,40,()=>a.career.delivered===3))
  assert.ok(firstReturn(site(reload(w)),0).points.some(p=>p.y===900))
})
