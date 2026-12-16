import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker,command} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'
import {cacheSeen,cacheCount} from '../src/cache-news.js'
import {satelliteOrder,satelliteHTML,relayHint} from '../src/satellite.js'
import {inspectorHTML} from '../src/roles.js'
import {helpResponder} from '../src/staffing.js'
import {dump,load} from '../src/save.js'
import {prepareHabitat,ecologyView} from '../src/ecology.js'
import {webHTML} from '../src/mechanics/webs.view.js'
import {pledgeOrder,pledgeStep} from '../src/pledge.js'
import {windfall} from '../src/windfall.js'

const button=(key,text)=>text
const report=s=>satelliteHTML(s,button)
const restore=s=>load(dump({s})).s
const porter=s=>s.ants.find(a=>a.id===s.satellite.inner)
const inspector=s=>inspectorHTML(s,porter(s),button,x=>x)

// Place the stack out of sight and run the real six-tick theft check.
// Moving each approach by two units makes the matched no-theft control.
function fork({count=1,thieves=1,garden=false,pledge=false,edge=false}={}){
  const s=createGame(42),w=campaign(s)
  s.ants=s.ants.filter(a=>!a.rival)
  s.sugar=20
  if(garden)prepareHabitat(s,'garden')
  worker(s);worker(s)
  const f=s.foods[3]
  Object.assign(f,{seen:true,taught:true,amount:count})
  if(pledge){
    Object.assign(site(w,'garden'),{owner:'us',sim:createGame(5)})
    pledgeOrder(w,'garden',3)
  }
  command(s,{type:'trail',id:3,points:[{x:490,y:1210}]})
  assert.match(satelliteOrder(s,'3-at-1'),/picks fruit/)
  const r=s.satellite
  for(let i=0;i<count;i++){
    r.loads.push(garden&&!i?{roseDrop:true}:{})
    f.amount--
    const a=worker(s,true)
    Object.assign(a,r.cache,{x:r.cache.x+(i<thieves?39:41),wait:1,visible:false})
  }
  assert.equal(cacheSeen(s,r),false)
  if(edge){
    Object.assign(s.ants[0],r.cache,{x:r.cache.x-370})
    s.ants.at(-1).visible=true
  }
  s.tick=5;s.time=5/30
  step(s)
  assert.equal(cacheSeen(s,r),edge)
  assert.equal(cacheCount(r),edge?r.loads.length:count)
  assert.equal(r.loads.length+s.ants.filter(a=>a.rival&&a.load).length,count)
  assert.equal(s.rival.stats.delivered,0)
  return {s,w}
}

test('an unwitnessed theft moves the fruit but no alert, label, job or web advice changes',()=>{
  const hidden=fork({garden:true}).s,full=fork({garden:true,thieves:0}).s
  assert.equal(hidden.satellite.loads.length,0)
  assert.equal(hidden.satellite.unseen,1)
  assert.equal(full.satellite.loads.length,1)
  const summary=s=>[report(s),inspector(s),s.message,s.events,ecologyView(s).detail]
  assert.deepEqual(summary(hidden),summary(full))
  assert.match(report(hidden),/Last seen · 1\/2 cached/)
  assert.match(ecologyView(hidden).detail,/Check the relay/)
  for(const s of [hidden,full]){
    s.web={...s.satellite.innerPath[0],source:3,ready:16,last:0,born:0,ends:86,losses:0,clearing:0}
    assert.match(webHTML(s),/Finish cache/)
    assert.match(satelliteOrder(s,'stop'),/Finishing/)
    step(s)
    assert.ok(s.satellite)
    assert.notEqual(helpResponder(s,s.ants[0])?.id,s.satellite.inner)
  }
  assert.deepEqual(summary(hidden),summary(full))
  assert.equal(webHTML(hidden),webHTML(full))
})

test('a worker who sees the cache but not the thief reports only a missing load',()=>{
  const {s}=fork({edge:true})
  assert.equal(s.satellite.unseen,undefined)
  assert.equal(s.satellite.stolen,1)
  assert.match(s.message,/load went missing/)
  assert.doesNotMatch(s.message,/Red/)
})

test('two stolen loads survive a save as missing until a sister can see the cache',()=>{
  const original=fork({count:2,thieves:2}).s
  for(let i=0;i<6;i++)step(original)
  assert.equal(original.satellite.unseen,2)
  assert.equal(original.satellite.loads.length,0)
  assert.equal(original.ants.filter(a=>a.rival&&a.load).length,2)
  satelliteOrder(original,'stop')
  const saved=restore(original)
  for(const s of [saved,original]){
    const r=s.satellite
    Object.assign(s.ants[0],r.cache,{x:r.cache.x+380})
    step(s)
    assert.equal(cacheCount(r),2)
    assert.equal(r.unseen,2)
    s.ants[0].x--
    step(s)
    assert.equal(s.satellite,undefined)
    assert.equal(r.unseen,undefined)
    assert.equal(s.lastRelay.stolen,2)
    assert.equal(s.lastRelay.lost,0)
    assert.equal(s.lastRelay.passed,0)
    assert.match(s.message,/Relay checked · 2 missing/)
  }
  assert.deepEqual(saved.lastRelay,original.lastRelay)
})

test('a porter can collect the remaining physical load on the first tick she sees it',()=>{
  const s=restore(fork({count:2}).s),r=s.satellite,b=porter(s)
  assert.equal(r.unseen,1)
  assert.equal(r.loads.length,1)
  satelliteOrder(s,'stop')
  Object.assign(b,r.cache,{inside:false,task:'idle',wait:0})
  step(s)
  assert.equal(b.load,'sugar')
  assert.equal(r.unseen,undefined)
  assert.equal(r.loads.length,0)
  assert.equal(r.passed,1)
  step(s)
  assert.equal(s.lastRelay.passed,1)
  assert.equal(s.lastRelay.stolen,1)
  assert.equal(s.stats.delivered,0)
})

test('abandoning an unobserved cache never reveals its fate or credits food',()=>{
  const result=thieves=>{
    const s=fork({thieves}).s
    command(s,{type:'role',id:porter(s).id,role:'nurse'})
    step(s)
    assert.equal(s.satellite,undefined)
    assert.equal(s.stats.delivered,0)
    assert.equal(s.lastRelay.stolen,0)
    assert.equal(s.lastRelay.lost,1)
    const hint=relayHint(s)
    assert.match(hint[1],/1 uncollected/)
    assert.doesNotMatch(hint[1],/missing|Red/)
    return [s.lastRelay,report(s),s.message,hint]
  }
  assert.deepEqual(result(1),result(0))
})

test('a pending cache check preserves the supply line and reserves the old patch',()=>{
  const {s,w}=fork({pledge:true})
  pledgeStep(w,site(w),()=>{},()=>{})
  assert.equal(s.pledge.state,'packing')
  assert.equal(s.pledge.packed,0)
  s.time=1801
  windfall(s)
  assert.equal(s.foods[3].amount,0)
  assert.equal(s.foods[3].fell,undefined)
})

test('a witnessed loss stays on the field briefly after the crew breaks up',()=>{
  const s=fork({count:2,edge:true}).s
  assert.equal(s.satellite.stolen,1)
  assert.equal(s.satellite.unseen,undefined)
  command(s,{type:'role',id:porter(s).id,role:'nurse'})
  step(s)
  const hint=relayHint(s)
  assert.equal(hint[0],'Relay interrupted')
  assert.match(hint[1],/1 missing · 1 uncollected/)
  assert.equal(hint[2],'reviewRelay')
  assert.deepEqual(relayHint(restore(s)),hint)
  assert.equal(relayHint({...s,satellite:{}}),undefined)
  assert.equal(relayHint({...s,time:s.time+12}),undefined)
})
