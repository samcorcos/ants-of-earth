import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {createGame,command} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {tick,pack,restore} from './relay-yard.js'
import {initHistory} from '../src/history.js'
import {eggWindow} from '../src/brood.js'
import {returningDig,chamberGoal} from '../src/early-nursery.js'
import {firstWorkerGoal} from '../src/unlocks.js'

const raw=gunzipSync(readFileSync(new URL('fixtures/saves/dig-v10.json.gz',import.meta.url))).toString()
const dig={type:'dig',queue:true}
const view=w=>site(w).sim
function until(w,done,limit=110){
  const s=view(w),a=s.ants[0]
  for(let i=0;i<30*limit&&!done(s,a);i++)tick(w)
  assert.ok(done(s,a),JSON.stringify({t:s.time,task:a.task,job:a.job,haul:a.haul,message:s.message}))
}

test('far sweet scent, K, one real delivery, chamber, same fruit again',()=>{
  let w=restore(raw),s=view(w),a=s.ants[0]
  const id=a.scentId,stock=s.sugar
  assert.equal(id,17)
  assert.equal(s.foods[id].seen,false)
  command(s,dig)
  assert.equal(a.haul.digOnce,true)
  const offer=returningDig(s,a)
  assert.equal(offer[2],'returnDig:17')
  assert.doesNotMatch(offer[1],/Plum|heavy|portions/)
  assert.equal(eggWindow(s).dig,'After delivery')
  for(const when of [
    (s,a)=>a.task==='forage', (s,a)=>a.load==='sugar'&&!a.inside,
    (s,a)=>a.task==='deposit', (s,a)=>a.task==='dig'&&a.progress>.2,
    s=>s.rooms===1
  ]){
    w=restore(pack(w))
    until(w,when)
    s=view(w);a=s.ants[0]
    assert.equal(a.haul.source,id)
    if(a.load){
      assert.equal(returningDig(s,a),undefined)
      assert.equal(chamberGoal(s,a)[0],'Chamber queued')
      assert.equal(s.sugar,stock)
    }
    if(a.task==='dig'){
      assert.equal(s.sugar,stock+2)
      assert.match(firstWorkerGoal(s,a)[1],/return to her food run/)
    }
  }
  assert.equal(s.sugar,stock+1)
  assert.equal(s.stats.delivered,1)
  assert.equal(a.haul.loads,1)
  until(w,(s,a)=>a.haul?.loads>=2)
  assert.equal(s.rooms,1)
  assert.equal(a.career.dug,1)
})
test('K skips the stop while an immediate return really leaves the fruit',()=>{
  for(const now of [true,false]){
    const w=restore(raw),s=view(w),a=s.ants[0]
    command(s,dig)
    command(s,now?{type:'dig',now:true}:dig)
    if(now){
      assert.equal(a.haul,undefined)
      assert.equal(a.task,'home')
      assert.match(firstWorkerGoal(s,a)[0],/Returning to dig/)
      until(w,s=>s.rooms)
      assert.equal(s.stats.delivered,0)
    }else{
      assert.equal(a.haul.digOnce,undefined)
      until(w,(s,a)=>a.haul?.loads===2)
      assert.equal(s.rooms,0)
    }
  }
})
test('a rejected meal at discovery does not change a single moth delivery',()=>{
  function outcome(seed,early,room=false){
    const s=createGame(seed),w=campaign(s),a=s.ants[0],f=s.foods[1]
    initHistory(s)
    command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
    until(w,()=>f.seen&&!a.load)
    const route=a.haul
    if(room)command(s,dig)
    if(early){
      command(s,{type:'feed',queue:true})
      assert.match(s.message,/Bring protein/)
      assert.equal(a.haul,route)
    }
    until(w,()=>a.load==='protein')
    command(s,{type:'feed',queue:true,resume:true})
    assert.equal(a.haul.feedOnce,true)
    let idle=0
    while(s.tick<3600){
      if(a.task==='idle'&&!a.auto)idle++
      tick(w)
    }
    return [s.stats.delivered,s.stats.fed,s.protein,idle,s.rooms]
  }
  for(const seed of [42,77,110]){
    const paid=outcome(seed,false)
    assert.deepEqual(outcome(seed,true),paid)
    if(seed===42)assert.deepEqual(paid,[3,1,2,0,0])
  }
  assert.deepEqual(outcome(42,true,true),[3,1,2,0,1])
})

test('a sugar load cannot fund a meal or lose its dig because N was pressed',()=>{
  for(const chamber of [false,true]){
    const w=restore(raw),s=view(w),a=s.ants[0]
    if(chamber)command(s,dig)
    until(w,()=>a.load==='sugar')
    const path=a.path,haul=a.haul
    command(s,{type:'feed',queue:true})
    assert.match(s.message,/Bring protein/)
    assert.equal(a.haul,haul)
    assert.equal(!!a.haul.digOnce,chamber)
    assert.equal(a.path,path)
    assert.ok(!a.afterDrop)
    until(w,(s,a)=>a.haul?.loads===2)
    assert.equal(s.rooms,Number(chamber))
  }
})

function mealAfterDig(){
  const s=createGame(42),w=campaign(s),f=s.foods[1]
  initHistory(s)
  command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
  until(w,s=>s.time>1)
  command(s,dig)
  until(w,(s,a)=>a.task==='dig'&&a.progress>.2)
  assert.equal(s.protein,1)
  assert.ok(s.larvae)
  return w
}
test('N while digging preserves progress, pays only after opening and resumes Moth through reload',()=>{
  let w=mealAfterDig(),s=view(w),a=s.ants[0]
  const progress=a.progress
  command(s,{type:'feed',queue:true})
  assert.equal(a.task,'dig')
  assert.equal(a.progress,progress)
  assert.equal(s.protein,1)
  assert.equal(a.haul.feedOnce,true)
  w=restore(pack(w));s=view(w);a=s.ants[0]
  until(w,(s,a)=>a.task==='feed')
  assert.equal(s.rooms,1)
  assert.equal(s.protein,1)
  assert.ok(!a.haul.feedOnce)
  until(w,(s,a)=>a.haul?.loads===2)
  assert.equal(s.stats.fed,1)
  assert.equal(a.haul.source,1)
  assert.equal(a.career.dug,1)
})
test('N after digging can turn back from the exit or the yard and still repeat',()=>{
  for(const inside of [true,false]){
    const w=mealAfterDig(),s=view(w),a=s.ants[0]
    until(w,()=>s.rooms===1&&(inside?a.task==='tunnel'&&a.job==='exit':!a.inside&&a.task==='forage'))
    command(s,{type:'feed',queue:true})
    assert.equal(a.haul.source,1)
    assert.equal(a.job,'feed')
    until(w,()=>s.stats.fed)
    until(w,()=>a.haul?.loads===2)
    assert.equal(a.career.dug,1)
    assert.equal(s.stats.fed,1)
  }
})
test('queued feeding is optional during a dig, and available stores are checked again',()=>{
  for(const skip of [true,false]){
    const w=mealAfterDig(),s=view(w),a=s.ants[0]
    command(s,{type:'feed',queue:true})
    if(skip)command(s,{type:'feed',queue:true})
    else s.protein=0
    until(w,()=>a.haul?.loads===2)
    assert.equal(s.rooms,1)
    assert.equal(s.stats.fed,0)
    assert.equal(a.haul.feedOnce,undefined)
  }
})
test('returning fruit can be followed by a meal from pre-existing stores',()=>{
  let w=mealAfterDig(),s=view(w),a=s.ants[0]
  until(w,()=>s.rooms===1&&!a.inside)
  const f=s.foods[0]
  command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
  until(w,()=>a.load==='sugar')
  command(s,{type:'feed',queue:true})
  w=restore(pack(w));s=view(w);a=s.ants[0]
  assert.equal(a.haul.feedOnce,true)
  until(w,()=>a.haul?.loads===2)
  assert.equal(a.career.fed,1)
  assert.equal(a.haul.source,0)
})
