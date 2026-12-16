import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker} from '../src/sim.js'
import {campaign,advance,site} from '../src/campaign.js'
import {pledgeOrder,pledgeStep,pledgeHTML} from '../src/pledge.js'
import {sampleTrails,recruitOrder} from '../src/recruit.js'
import {dist} from '../src/terrain.js'

function start(mode='gate'){
  const s=createGame(42),w=campaign(s),a=site(w),n=site(w,'garden')
  const b=n.sim=createGame(55)
  campaign(b)
  n.owner='us'
  b.habitat='garden'
  b.sugar=3
  for(let i=0;i<2;i++)worker(s)
  for(const ant of s.ants)if(!ant.rival)ant.auto=true
  s.sugar=23
  s.protein=10
  s.time=100
  s.tick=3000
  const fruit=s.foods.filter(f=>f.kind==='sugar').sort((l,r)=>dist(l,s.home)-dist(r,s.home))
  const [first,near,far]=fruit
  for(const f of [first,near,far])Object.assign(f,{seen:true,taught:true,amount:5,fades:340})
  recruitOrder(s,mode)
  const reports=s.recruit?.reports??{}
  pledgeOrder(w,n.id,first.id)
  first.amount=0
  reports[first.id]={amount:0,time:99,worker:1}
  reports[near.id]={amount:1,time:97,worker:2}
  reports[far.id]={amount:3,time:92,worker:3}
  const check=()=>pledgeStep(w,a,()=>assert.fail('no shipment'),()=>{})
  return {s,w,a,n,first,near,far,reports,check}
}

test('a shared report, not the unobserved last pieces, decides which taught trail takes over',()=>{
  for(const mode of ['gate','old','discovery'])for(const [l,r] of [[5,0],[1,5],[5,1],[0,0]]){
    const {s,w,a,n,near,far,check}=start(mode)
    near.amount=l
    far.amount=r
    check()
    assert.equal(s.pledge.source,far.id)
    assert.equal(s.pledge.state,'packing')
    assert.match(pledgeHTML(w,a,n),/Worker 03.*8s ago/)
  }
})
test('the direct colony map can still use the actual counts on both sites',()=>{
  const {s,near,far,check}=start('classic')
  far.amount=1
  check()
  assert.equal(s.pledge.source,near.id)
})
test('news at the gate changes the route. A younger drop in distant stock cannot',()=>{
  const {s,first,far,reports,check}=start(),b=s.ants[0]
  reports[first.id].amount=1
  check()
  assert.equal(s.pledge.source,first.id)
  Object.assign(b,{x:first.x,y:first.y,inside:false})
  sampleTrails(s)
  check()
  assert.equal(s.pledge.source,first.id)
  Object.assign(b,{x:s.home.x,y:s.home.y})
  sampleTrails(s)
  check()
  assert.equal(s.pledge.source,far.id)
})
test('discredited, vanished or old reports cannot recruit at a distance',()=>{
  for(const invalidate of [(f,r)=>r.time=-22,(f,r)=>r.amount=0,f=>f.alarm=200,f=>f.taught=false,f=>f.fell=95]){
    const {s,near,far,reports,check}=start()
    invalidate(far,reports[far.id])
    check()
    assert.equal(s.pledge.source,near.id)
  }
})

test('a full pantry sends a scout for a stale pledge, and the news can reach a sister at the exit',()=>{
  for(const mode of ['gate','old','discovery']){
    const {s,w,n,first,far,reports}=start(mode)
    reports[first.id].amount=1
    // The isolated recipient cannot stock itself first.
    for(const b of n.sim.ants)if(!b.rival)b.auto=false
    let inspect,receipt,redirect,packed
    const visitors=new Set()
    while(s.time<210&&!s.pledge.sent){
      step(s,1/30)
      advance(w,1/30)
      const report=reports[first.id]
      for(const b of s.ants)if(!b.rival&&b.source===first.id){
        if(b.reason?.startsWith('Returning with news')){
          inspect??=s.time
          visitors.add(b.id)
        }
        if(b.task==='forage'&&b.auto&&!b.inside&&dist(b,s.home)<60&&report.amount===0){
          assert.fail('a sister left the entrance for a reported empty patch at '+s.time)
        }
      }
      if(report.amount===0){
        receipt??=s.time
        if(mode==='gate')assert.equal(report.worker,2)
      }
      if(s.pledge.source===far.id)redirect??=s.time
      else assert.equal(s.pledge.source,first.id)
      if(s.pledge.packed)packed??=s.time
    }
    assert.equal(visitors.size,1)
    assert.ok(inspect<receipt&&receipt<=redirect&&redirect<packed)
    assert.equal(s.pledge.sent,6)
    assert.equal(w.trips.filter(t=>t.kind==='supply').length,1)
    assert.ok(s.ants.some(v=>!v.rival&&v.career?.delivered&&v.number===s.pledge.last.number))
  }
})
test('a missing or expired count permits checking the chosen trail without inventing a replacement',()=>{
  for(const age of [120,200,null]){
    const {s,first,reports,check}=start()
    if(age==null)delete reports[first.id]
    else reports[first.id].time=s.time-age
    check()
    assert.equal(s.pledge.source,first.id)
    assert.equal(s.pledge.state,'packing')
  }
})
