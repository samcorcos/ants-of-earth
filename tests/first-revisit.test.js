import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {chooseTrip,firstTripHTML} from '../src/first-trip.js'
import {command,createGame} from '../src/sim.js'
import {load,dump,loadArchive} from '../src/save.js'
import {play} from './shoreline-run.js'

const crossing=path=>path.reduce((a,b)=>Math.abs(a.x-1290)<Math.abs(b.x-1290)?a:b).y
const worker=(s,number)=>s.ants.find(a=>!a.rival&&a.number===number)
const snap=w=>{
  const nodes=w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)
  return {s:site(w).sim,realm:{...w,nodes},muted:true,scents:true}
}
function reload(w){
  const raw=dump(snap(w)),d=load(raw)
  assert.deepEqual(d,JSON.parse(raw))
  site(d.realm).sim=d.s
  return d.realm
}

// At x=1290, a hand walk north of the rock crosses y=993. A direct
// hand pickup crosses y=1184 to the south. Both start at the main gate.
function gather(w,way){
  const s=site(w).sim,a=worker(s,1),f=s.foods[0]
  if(a.inside){
    command(s,{type:'exit'})
    assert.ok(play(w,4,()=>!a.inside))
  }
  if(way==='north')for(const [dx,dy,ticks] of [[0,-1,62],[1,0,55]])for(let i=0;i<ticks;i++){
    command(s,{type:'drive',dx,dy})
    play(w,1/30)
  }
  if(f.seen)command(s,{type:way==='repeat'?'repeat':'food',id:0})
  else command(s,{type:'move',x:f.x,y:f.y,scentId:0})
  assert.ok(play(w,20,()=>a.load))
}

function revisit(first='north',again='direct',when=168,repeat=true){
  const s=createGame(42),w=campaign(s)
  gather(w,first)
  assert.ok(play(w,30,()=>s.stats.delivered===1))
  chooseTrip(s,0,repeat)
  assert.equal(s.firstTrip?.source,0)
  assert.equal(!!s.firstTrip.repeat,repeat)
  assert.ok(play(w,when,()=>s.tick===when*30))
  gather(w,again)
  return w
}

test('02 starts on the paid walk even if 01 unloads a new route during her trip',()=>{
  for(const [first,again,repeat] of [['north','direct',true],['direct','north',false]]){
    let w=reload(revisit(first,again,168,repeat))
    const s=site(w).sim,a=worker(s,1),f=s.foods[0]
    const old=f.line,next=a.revisit.line
    assert.equal(crossing(old)<1000,first==='north')
    assert.equal(crossing(next)<1000,again==='north')
    assert.match(firstTripHTML(s,site(w)),/until 01 stores this load/)
    assert.ok(play(w,10,()=>s.issued===2))
    assert.equal(a.career.delivered,1)
    assert.equal(a.load,'sugar')
    const b=worker(s,2)
    assert.equal(b.source,0)
    assert.deepEqual(b.path,old)
    assert.ok(play(w,5,()=>a.inside))
    w=reload(w)
    const loaded=site(w).sim,teacher=worker(loaded,1),sister=worker(loaded,2)
    assert.deepEqual(teacher.revisit.line,next)
    const positions=[]
    assert.ok(play(w,35,()=>{
      if(!sister.inside&&!sister.load)positions.push({x:sister.x,y:sister.y})
      return sister.career.delivered
    }))
    assert.equal(crossing(positions)<1000,first==='north')
    assert.equal(teacher.career.delivered,2)
    assert.equal(teacher.revisit,undefined)
    assert.deepEqual(loaded.foods[0].line,next)
    assert.equal(sister.career.firstTrip.source,0)
  }
})

test('a walk stored before emergence is available to 02, even after stopping with the load',()=>{
  const w=revisit('north','direct',30),s=site(w).sim,a=worker(s,1)
  const line=a.revisit.line
  command(s,{type:'cancel'})
  play(w,4)
  assert.equal(a.task,'idle')
  assert.equal(a.load,'sugar')
  assert.ok(crossing(s.foods[0].line)<1000)
  command(s,{type:'home'})
  assert.ok(play(w,25,()=>a.career.delivered===2))
  assert.deepEqual(s.foods[0].line,line)
  assert.equal(a.revisit,undefined)
  assert.ok(play(w,160,()=>s.issued===2))
  assert.deepEqual(worker(s,2).path,line)
})

test('losing the second load to Red discards the new walk, even after reload',()=>{
  const w=revisit('north','direct',30),s=site(w).sim,a=worker(s,1)
  const line=s.foods[0].line
  assert.ok(crossing(a.revisit.line)>1180)
  command(s,{type:'move',x:2650,y:720})
  assert.ok(play(w,50,()=>a.career.escapes))
  assert.equal(a.load,null)
  assert.equal(a.revisit,undefined)
  assert.equal(s.stats.delivered,1)
  const again=reload(w),n=site(again).sim
  assert.ok(play(again,150,()=>n.issued===2))
  assert.deepEqual(worker(n,2).path,line)
})

test('an explicit mark, a direct plan and clearing a mark all take precedence over the return',()=>{
  for(const order of ['bend','direct','clear','restore']){
    const w=revisit('north','direct',30),s=site(w).sim,a=worker(s,1),f=s.foods[0]
    const old=f.line
    assert.ok(a.revisit)
    command(s,{type:'trail',id:0,points:order==='bend'?[{x:1290,y:1300}]:[]})
    assert.ok(f.planned)
    assert.equal(a.revisit,undefined)
    if(order==='clear'||order==='restore')command(s,{type:'trail',id:0,points:null,resumeWalk:order==='restore'})
    assert.ok(play(w,160,()=>s.issued===2))
    assert.equal(a.career.delivered,2)
    const b=worker(s,2)
    if(order==='restore'){
      assert.deepEqual(f.line,old)
      assert.deepEqual(b.path,old)
    }else if(order==='clear'){
      assert.equal(f.line,null)
      assert.ok(crossing(b.path)>1180)
    }else{
      assert.deepEqual(b.path,f.planned.path.slice(1))
      assert.equal(b.path.some(p=>p.y===1300),order==='bend')
    }
    reload(w)
  }
})

test('cancelling or reordering 02 while the teacher carries keeps the paid choice available',()=>{
  for(const assign of [false,true]){
    const w=revisit(),s=site(w).sim
    chooseTrip(s,-1)
    assert.equal(s.firstTrip,undefined)
    if(assign)chooseTrip(s,0)
    assert.ok(play(w,10,()=>s.issued===2))
    const b=worker(s,2)
    if(assign){
      assert.equal(b.source,0)
      assert.ok(crossing(b.path)<1000)
    }else assert.equal(b.haul,undefined)
  }
})

test('no pending return on ordinary Repeat or an older colony’s hand pickup',()=>{
  for(const [again,time] of [['repeat',168],['direct',181]]){
    const w=revisit('north',again,time),s=site(w).sim
    assert.equal(worker(s,1).revisit,undefined)
    assert.equal(crossing(s.foods[0].line)<1000,again==='repeat')
  }
})

test('archives preserve a real pending walk and invalid carriers or routes cannot promote one',()=>{
  const raw=dump(snap(revisit()))
  const d=loadArchive(JSON.stringify([{id:'revisit',memories:[],save:JSON.parse(raw)}]))[0].save
  assert.deepEqual(d.s.ants[0].revisit,JSON.parse(raw).s.ants[0].revisit)
  for(const breakIt of [
    a=>a.number=2,a=>a.rival=true,a=>a.load=null,a=>a.revisit.source=1,
    a=>a.revisit.fell=91,a=>a.revisit.line=[],a=>a.revisit.line[0].y=null,
    a=>a.revisit.line.at(-1).x=1,a=>a.revisit.line.push(...Array(500).fill({x:1460,y:1060}))
  ]){
    const bad=JSON.parse(raw)
    breakIt(bad.s.ants[0])
    assert.throws(()=>load(JSON.stringify(bad)),/Incomplete/)
  }
})

test('a return interrupted at the entrance survives a save without changing the lesson',()=>{
  let w=revisit('north','direct',165)
  let s=site(w).sim,a=worker(s,1)
  assert.ok(play(w,10,()=>a.inside&&a.job==='deposit'&&a.task==='tunnel'))
  assert.equal(s.issued,1)
  const old=s.foods[0].line,next=a.revisit.line
  command(s,{type:'cancel'})
  assert.equal(a.task,'idle')
  w=reload(w)
  s=site(w).sim
  a=worker(s,1)
  assert.ok(play(w,10,()=>s.issued===2))
  assert.equal(a.load,'sugar')
  assert.equal(a.career.delivered,1)
  assert.deepEqual(worker(s,2).path,old)
  command(s,{type:'home'})
  assert.ok(play(w,8,()=>a.career.delivered===2))
  assert.equal(a.revisit,undefined)
  assert.deepEqual(s.foods[0].line,next)
})

test('choosing another delivered patch supersedes a pending hand walk for 02',()=>{
  const s=createGame(42),w=campaign(s),a=worker(s,1)
  const f=s.foods[1]
  command(s,{type:'move',scentId:1,x:f.x,y:f.y})
  assert.ok(play(w,40,()=>a.career.delivered===1))
  gather(w,'north')
  assert.ok(play(w,30,()=>a.career.delivered===2))
  chooseTrip(s,0,true)
  assert.ok(play(w,140,()=>s.tick===168*30))
  gather(w,'direct')
  assert.ok(a.revisit)
  chooseTrip(s,1)
  assert.equal(s.firstTrip.source,1)
  assert.ok(play(w,10,()=>s.issued===2))
  assert.equal(worker(s,2).source,1)
  assert.ok(play(w,35,()=>worker(s,2).career.delivered))
  assert.equal(worker(s,2).career.firstTrip.source,1)
  assert.equal(a.revisit,undefined)
})
