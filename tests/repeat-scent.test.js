import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker,command} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {load,dump} from '../src/save.js'
import {routeReport} from '../src/haul.js'

function until(s,done,seconds=60){
  for(let n=0;n<seconds*30&&!done();n++)step(s)
  assert.ok(done(),s.time+' · '+s.message+' · '+done)
}
function scent(s,id=0){
  const f=s.foods[id]
  assert.equal(f.seen,false)
  command(s,{type:'move',x:f.x,y:f.y,scentId:id,repeat:true})
  return f
}
function reload(s){
  const realm=campaign(s)
  delete site(realm).sim
  return load(dump({s,realm})).s
}

test('an unseen scent becomes a repeat route only on discovery, with deposits counted through depletion',()=>{
  const s=createGame(42),a=s.ants[0],f=scent(s)
  assert.equal(a.scentId,0)
  assert.equal(a.auto,true)
  assert.equal(a.haul.loads,0)
  assert.match(routeReport(s),/Following a scent/)
  assert.doesNotMatch(routeReport(s),/Peach|11 left/)
  for(const copy of [reload(s),s]){
    const b=copy.ants[0]
    until(copy,()=>b.task==='forage')
    assert.equal(b.scentId,undefined)
    assert.equal(b.source,0)
    assert.match(routeReport(copy),/Peach #1.*11 left/)
    until(copy,()=>b.task==='deposit')
    assert.equal(b.haul.loads,0)
    until(copy,()=>!b.haul,240)
    assert.equal(copy.lastHaul.reason,'Patch empty')
    assert.equal(copy.lastHaul.loads,f.max)
    assert.equal(b.career.delivered,f.max)
    assert.equal(copy.foods[0].amount,0)
    assert.equal(copy.focus,-1)
    assert.ok(b.auto)
  }
})

test('an underground worker carries the scent through the exit and a save',()=>{
  const s=createGame(42),a=s.ants[0]
  command(s,{type:'enter'})
  until(s,()=>a.inside&&a.task==='idle')
  scent(s,1)
  assert.equal(a.task,'tunnel')
  const copy=reload(s),b=copy.ants[0]
  until(copy,()=>!b.inside)
  assert.equal(b.scentId,1)
  until(copy,()=>b.haul?.loads===2)
  assert.equal(copy.protein,2)
})

test('the original single scent and direct food commands stay single trips',()=>{
  for(const known of [false,true]){
    const s=createGame(42),a=s.ants[0],f=s.foods[0]
    if(known)f.seen=true
    command(s,known?{type:'food',id:0}:{type:'move',x:f.x,y:f.y,scentId:0})
    until(s,()=>a.career.delivered)
    for(let n=0;n<600;n++)step(s)
    assert.equal(a.career.delivered,1)
    assert.equal(a.haul,undefined)
    assert.equal(a.auto,false)
  }
})

test('stopping or redirecting an unseen trip cannot restart it when a sister reveals the old patch',()=>{
  for(const action of ['cancel','move','repeat','role','retreat']){
    const s=createGame(42),a=s.ants[0],f=scent(s)
    if(action==='repeat')scent(s,1)
    else command(s,{type:action,x:800,y:850,id:a.id,role:'nurse'})
    f.seen=true
    step(s)
    assert.equal(f.amount,f.max)
    assert.notEqual(a.scentId,0)
    assert.notEqual(a.haul?.source,0)
    assert.notEqual(a.source,0)
    if(action==='repeat'){
      assert.equal(a.haul.source,1)
      until(s,()=>a.haul?.loads===2)
    }
  }
})

test('following someone else keeps the scent personal and release ends repetition after one trip',()=>{
  const s=createGame(42),a=s.ants[0],b=worker(s)
  command(s,{type:'role',id:a.id,role:'nurse'})
  scent(s)
  command(s,{type:'switch',id:b.id})
  command(s,{type:'releaseHaul',id:a.id})
  assert.equal(a.haul,undefined)
  assert.equal(a.scentId,0)
  assert.equal(s.player,b.id)
  until(s,()=>a.career.delivered===1)
  for(let n=0;n<600;n++)step(s)
  assert.equal(a.career.delivered,1)
  assert.equal(a.role,'nurse')
  assert.ok(a.auto)
  assert.equal(s.lastHaul.reason,'Released')
})

test('a scent cannot pass from a dead worker to her successor',()=>{
  const s=createGame(42),a=s.ants[0],b=worker(s)
  scent(s,3)
  a.career.life=1
  until(s,()=>!s.ants.includes(a),3)
  assert.equal(s.player,b.id)
  assert.equal(b.scentId,undefined)
  assert.equal(b.haul,undefined)
  assert.ok(b.auto)
  assert.match(s.lastHaul.reason,/Worker lost/)
  assert.equal(s.lastHaul.loads,0)
})

test('empty or alarmed patches stop both a new find and an already visible outbound route',()=>{
  for(const condition of ['alarm','empty'])for(const seen of [false,true]){
    const s=createGame(42),a=s.ants[0],f=scent(s)
    if(seen)until(s,()=>a.task==='forage')
    if(condition==='alarm')f.alarm=s.time+60
    else f.amount=0
    until(s,()=>!a.haul)
    assert.equal(s.lastHaul.reason,condition==='alarm'?'Alarm on the trail':'Patch empty')
    assert.equal(s.lastHaul.loads,0)
    assert.equal(a.scentId,undefined)
    assert.equal(a.load,null)
    assert.equal(s.stats.delivered,0)
    assert.ok(a.auto)
  }
})

test('a regular worker gets one chance at a heavy scent, while a strong one can loop',()=>{
  for(const strong of [false,true]){
    const s=createGame(42),a=s.ants[0]
    if(strong)a.career.frame={size:1}
    scent(s,2)
    if(strong){
      until(s,()=>a.haul?.loads===2)
      assert.equal(a.career.solo,2)
    }else{
      until(s,()=>a.task==='waiting')
      assert.equal(a.haul,undefined)
      assert.match(s.lastHaul.reason,/partner/)
      assert.equal(s.stats.delivered,0)
      command(s,{type:'cancel'})
      assert.equal(a.resumeWork,undefined)
    }
  }
})

test('a Feed or Dig queued while Repeat is unloading takes control without restarting or losing cargo',()=>{
  for(const job of ['feed','dig']){
    const s=createGame(42),a=s.ants[0]
    scent(s,job==='feed'?1:0)
    until(s,()=>a.task==='deposit'&&a.progress>.3)
    const progress=a.progress,cargo=a.load
    command(s,{type:job,queue:true})
    assert.equal(a.haul,undefined)
    assert.equal(a.auto,false)
    assert.equal(a.load,cargo)
    assert.equal(a.progress,progress)
    assert.equal(a.afterDrop.type,job)
    until(s,()=>job==='feed'?a.career.fed:a.career.dug)
    assert.equal(a.career.delivered,1)
    assert.equal(a.load,null)
    assert.equal(a.afterDrop,null)
    assert.equal(a.auto,false)
  }
})

const feedAndResume=s=>command(s,{type:'feed',queue:true,resume:true})

test('the first protein can reach the nurse early while a single worker still gathers the whole moth',()=>{
  const s=createGame(42),a=s.ants[0]
  scent(s,1)
  until(s,()=>a.task==='deposit'&&a.progress>.3)
  const plain=reload(s),progress=a.progress
  feedAndResume(s)
  assert.equal(a.progress,progress)
  assert.equal(s.protein,0)
  assert.match(routeReport(s),/Feeding after delivery/)
  for(const copy of [s,reload(s)]){
    const b=copy.ants[0]
    assert.equal(b.haul.feedOnce,true)
    until(copy,()=>b.task==='feed')
    assert.equal(copy.protein,1)
    assert.equal(b.haul.loads,1)
    assert.equal(b.haul.feedOnce,undefined)
    until(copy,()=>b.career.fed===1)
    assert.equal(copy.protein,0)
    assert.equal(copy.foods[1].amount,2)
    until(copy,()=>copy.time>=68)
    assert.equal(b.haul.loads,2)
    until(copy,()=>!b.haul)
    assert.equal(copy.lastHaul.reason,'Patch empty')
    assert.equal(copy.lastHaul.loads,3)
    assert.equal(copy.protein,2)
    assert.equal(b.career.fed,1)
    until(copy,()=>copy.issued===3,250)
    assert.equal(copy.ants.find(q=>q.number===3&&!q.rival).career.nurses[0].number,1)
    assert.ok(copy.time<275)
  }
  until(plain,()=>plain.time>=68)
  assert.equal(plain.stats.delivered,3)
  assert.equal(plain.protein,3)
  until(plain,()=>plain.issued===3,260)
  assert.ok(plain.time>315)
})

test('skipping the nursery restores the unbroken loop, and a later order replaces the stop',()=>{
  for(const next of ['skip','releaseHaul','dig']){
    const s=createGame(42),a=s.ants[0]
    scent(s,1)
    until(s,()=>a.load)
    feedAndResume(s)
    if(next==='skip'){
      feedAndResume(s)
      assert.equal(a.haul.feedOnce,undefined)
      until(s,()=>a.career.delivered===2)
      assert.equal(s.protein,2)
      assert.equal(a.career.fed,0)
    }else{
      command(s,{type:next,id:a.id})
      assert.equal(a.haul,undefined)
      until(s,()=>a.career.delivered===1)
      assert.equal(s.protein,1)
      if(next==='dig'){
        until(s,()=>a.career.dug===1)
        assert.equal(a.career.fed,0)
      }
    }
  }
})

test('the stop follows the worker across a change of camera and rechecks the pantry at delivery',()=>{
  for(const competing of [false,true]){
    const s=createGame(42),a=s.ants[0]
    scent(s,1)
    until(s,()=>a.task==='deposit'&&a.progress>.95)
    feedAndResume(s)
    const b=worker(s)
    if(competing)Object.assign(b,{auto:false,task:'feed',inside:true,progress:0,ux:860,uy:196})
    command(s,{type:'follow',id:b.id})
    assert.equal(s.player,b.id)
    until(s,()=>a.career.delivered)
    assert.equal(a.haul.loads,1)
    assert.equal(a.haul.feedOnce,undefined)
    assert.equal(a.job==='feed',!competing)
    until(s,()=>s.stats.fed,20)
    assert.equal(a.career.fed,competing?0:1)
    assert.equal(b.career.fed,competing?1:0)
    assert.equal(s.protein,0)
  }
})

test('an alarm while the carrier nurses cancels the next trip, preserving the real meal',()=>{
  const s=createGame(42),a=s.ants[0],f=scent(s,1)
  until(s,()=>a.load)
  feedAndResume(s)
  until(s,()=>a.task==='feed')
  f.alarm=s.time+60
  until(s,()=>!a.haul)
  assert.equal(a.career.fed,1)
  assert.equal(s.lastHaul.reason,'Alarm on the trail')
  assert.equal(f.amount,2)
})
