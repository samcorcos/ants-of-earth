import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,order,site,visit} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {prepareHabitat} from '../src/ecology.js'
import {createLineage} from '../src/lineage.js'
import {caretakerStep,caretakerHTML,releaseAdvice} from '../src/caretaker.js'
import {reserveControls} from '../src/expedition.js'
import {dump,load} from '../src/save.js'
import {heat} from '../src/terrain.js'

function nest(count=2){
  const s=createGame(17)
  for(let i=1;i<count;i++)worker(s)
  for(const a of s.ants)a.auto=true
  s.rooms=2
  s.sugar=15
  s.lineage=createLineage('trail')
  prepareHabitat(s,'house')
  const w=campaign(createGame(19))
  Object.assign(site(w,'house'),{sim:s,owner:'kin'})
  return w
}
function reload(world){
  const realm=structuredClone(world),n=site(realm),s=n.sim
  delete n.sim
  const saved=load(dump({s,realm}))
  site(saved.realm).sim=saved.s
  return saved.realm
}
const back=(w,id)=>assert.match(order(w,'steward',id),/Following/)
function review(w,time){
  w.tick=time*30
  w.time=time
  caretakerStep(w,site(w,'house'),()=>{})
}

test('a paused change of steward cannot advance a paid kitchen review or erase the previous report',()=>{
  const w=nest(),s=site(w,'house').sim
  for(const f of s.foods)f.seen=false
  review(w,11)
  assert.equal(s.care.searchAt,86)
  assert.match(s.care.history[0].text,/scouting/)
  Object.assign(s.ecology,{age:70,exposure:80})
  for(const save of [false,true]){
    let copy=structuredClone(w)
    back(copy,'house')
    if(save)copy=reload(copy)
    back(copy,'home')
    const pantry=site(copy,'house').sim
    assert.deepEqual(pantry.care,s.care)
    review(copy,12)
    assert.deepEqual(pantry.care,s.care)
    assert.match(caretakerHTML(copy,site(copy,'house')),/Independent decisions · check in 8s/)
    assert.equal(pantry.sugar,15)
    review(copy,20)
    assert.equal(pantry.sugar,13)
    assert.equal(pantry.care.searchAt,86)
    assert.match(pantry.care.history[0].text,/Masked/)
  }
})

test('pausing a temporary 32 order revokes it now but a quick reversal honors any new target',()=>{
  for(const change of [null,'autoReserve','reserve','reserve12']){
    const w=nest(7),n=site(w,'house'),s=n.sim
    review(w,11)
    assert.equal(s.reserve,32)
    back(w,'house')
    assert.equal(s.reserve,undefined)
    assert.doesNotMatch(reserveControls(n),/temporary/)
    if(change)order(w,change,n.id)
    back(w,'home')
    assert.equal(s.reserve,change==='autoReserve'?undefined:change==='reserve12'?12:32)
    assert.equal(s.care.stocking,!change)
    back(w,'house')
    assert.equal(s.reserve,change==='reserve'?32:change==='reserve12'?12:undefined)
  }
})

test('older away-only orders recover the same target before the first tick back at home',()=>{
  const w=nest(7),n=site(w,'house'),s=n.sim
  n.owner='us'
  n.delegated=true
  review(w,11)
  const previous=structuredClone(s.care)
  assert.ok(visit(w,n.id))
  assert.equal(s.reserve,undefined)
  assert.doesNotMatch(caretakerHTML(w,n),/check in/)
  assert.ok(visit(w,'home'))
  assert.equal(s.reserve,32)
  assert.deepEqual(s.care,previous)
  w.time=11.999999999
  assert.match(caretakerHTML(w,n),/While you are away · check in 8s/)
})

test('brief re-delegation keeps the same check and reports only work done under care',()=>{
  const w=nest(7),n=site(w,'house'),s=n.sim
  w.unlocked=true
  n.owner='us'
  const toggle=()=>order(w,'delegate',n.id)
  toggle()
  review(w,11)
  const previous=structuredClone(s.care)
  toggle()
  toggle()
  assert.deepEqual(s.care,previous)
  toggle()
  review(w,12)
  s.stats.delivered++
  toggle()
  review(w,13)
  assert.equal(s.care.next,20)
  assert.equal(s.care.delivered,s.stats.delivered)
  assert.deepEqual(s.care.history,[])
})

test('a missed review or a different policy can check now but cannot double-send scouts',()=>{
  for(const time of [12,25,86]){
    const w=nest(),n=site(w,'house'),s=n.sim
    for(const f of s.foods)f.seen=false
    review(w,11)
    assert.equal(s.care.searchAt,86)
    back(w,'house')
    if(time===12){
      w.unlocked=true
      order(w,'delegate',n.id)
    }else{
      review(w,time-1)
      back(w,'home')
    }
    review(w,time)
    assert.equal(s.care.next,time+9)
    assert.equal(s.care.searchAt,time===86?161:86)
    assert.equal(s.care.history.length,Number(time===86))
  }
})

test('a return to kin who have just checked can be too late for a dry seed',()=>{
  const w=nest(),n=site(w,'house'),s=n.sim
  review(w,11)
  back(w,'house')
  Object.assign(s,{time:1237,tick:1237*30,heat:heat(1237),sugar:0,energy:75,
    hungry:115,lineage:createLineage('seed')})
  Object.assign(s.lineage.economy,{grain:16,reserve:16})
  assert.match(releaseAdvice(w,n),/too late.*Mill now/)
  s.hungry=106
  assert.match(releaseAdvice(w,n),/may mill/)
  s.care.next=999999
  s.care.searchAt=999999
  back(w,'home')
  review(w,12)
  assert.equal(s.sugar,12)
  assert.equal(s.care.next,21)
  assert.equal(s.care.searchAt,undefined)
})
