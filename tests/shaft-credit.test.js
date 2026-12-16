import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {command,createGame} from '../src/sim.js'
import {lineageOrder} from '../src/lineage.js'
import {play} from './shoreline-run.js'

// Hazel Avenue, north bank. The first sister is due at 180s. Launch
// after the first meal so the next one falls during the second return.
function firstLoad(){
  const s=createGame(1800001391,'park'),w=campaign(s),a=s.ants[0]
  command(s,{type:'dig'})
  assert.ok(play(w,40,()=>s.rooms===1))
  command(s,{type:'exit'})
  assert.ok(play(w,90,()=>w.tick===88*30))
  command(s,{type:'trail',id:0,points:[]})
  command(s,{type:'repeat',id:0})
  assert.ok(play(w,40,()=>a.load&&a.x<1450))
  assert.equal(a.tripRecord.marked,true)
  return w
}
function secondLoad(first,clear=false){
  const w=structuredClone(first),s=site(w).sim,a=s.ants[0]
  if(clear)command(s,{type:'trail',id:0,points:null})
  assert.ok(play(w,80,()=>s.stats.delivered===1&&a.load&&a.x<1450))
  assert.equal(a.tripRecord.marked,!clear)
  assert.equal(s.sugar,4)
  assert.ok(s.time<150)
  return w
}
function deposit(second,order){
  const w=structuredClone(second),s=site(w).sim,a=s.ants[0]
  if(order==='branch')lineageOrder(s,'mesh')
  if(order==='clearLate')command(s,{type:'trail',id:0,points:null})
  if(order!=='manual'){
    command(s,{type:'shaft'})
    assert.equal(a.afterDrop.type,'shaft')
    if(order==='replace')command(s,{type:'dig'})
  }
  assert.ok(play(w,40,()=>s.stats.delivered===2))
  assert.ok(s.time>150&&s.time<180)
  assert.ok(!a.afterDrop)
  if(order==='manual')command(s,{type:'shaft'})
  return {w,s,a,bonus:s.lineage.economy.bonus}
}
const shaftOrder=a=>a.task==='shaft'||a.task==='tunnel'&&a.job==='shaft'

test('a shaft queued before unloading can spend the same Trunk income as a manual order',()=>{
  const second=secondLoad(firstLoad())
  for(const order of ['manual','queue','clearLate']){
    const {w,s,a,bonus}=deposit(second,order)
    assert.equal(bonus,1)
    assert.equal(s.sugar,6)
    assert.ok(shaftOrder(a),order+' should begin the dig with six sugar')
    assert.ok(!s.events.some(e=>/needs six sugar/.test(e.text)))
    assert.ok(play(w,25,()=>s.issued===2))
    assert.deepEqual(s.ants.filter(shaftOrder).map(b=>b.number),[1])
    assert.ok(play(w,25,()=>!!s.shaft))
    assert.equal(s.shaft.x,1510)
  }
})

test('neither a broken Trunk chain nor a changed chamber order can fund a phantom shaft',()=>{
  const first=firstLoad(),second=secondLoad(first)
  for(const branch of [deposit(second,'branch'),deposit(secondLoad(first,true),'queue')]){
    const {s,a,bonus}=branch
    assert.equal(bonus,0)
    assert.equal(s.sugar,5)
    assert.ok(!shaftOrder(a))
    assert.ok(s.events.some(e=>/six sugar/.test(e.text)))
  }
  const {s,a,bonus}=deposit(second,'replace')
  assert.equal(bonus,1)
  assert.equal(s.sugar,6)
  assert.equal(a.job,'dig')
  assert.ok(!shaftOrder(a))
})
