import assert from 'node:assert/strict'
import test from 'node:test'
import {advance,campaign} from '../src/campaign.js'
import {createGame,command,step,worker} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {openingBrood} from '../src/cohorts.js'
import {nutrition} from '../src/brood.js'

function setup(species='trail'){
  const s=createGame(42),w=campaign(s,species),a=s.ants[0]
  function until(done){
    while(!done()){
      assert.ok(s.time<110,'Unexpected wait at '+s.time+'s in '+a.task)
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
  }
  return {s,a,until}
}

test('a queued nursery stop credits only a meal actually served, across all four starter species',()=>{
  for(const type of ['trail','guard','seed','fungus']){
    const {s,a,until}=setup(type)
    const status=()=>openingBrood(s)
    const before=structuredClone(s)
    assert.deepEqual(status(),{sister:'03',next:'protein',firstSeconds:180,seconds:null,remaining:1,
      actor:null,feeder:null,hand:null,trip:false,large:false})
    assert.deepEqual(s,before)
    const f=s.foods[1]
    command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
    until(()=>a.load==='protein')
    assert.equal(status().next,'carrying')
    const feed=()=>command(s,{type:'feed',queue:true,resume:true})
    feed()
    assert.equal(status().next,'queued')
    assert.equal(status().actor,1)
    assert.equal(status().feeder,null)
    assert.equal(status().seconds,null)
    feed()
    assert.equal(status().next,'carrying')
    feed()
    until(()=>a.career.delivered)
    assert.equal(s.protein,1)
    assert.equal(status().next,'feeding')
    assert.equal(status().seconds,null)
    until(()=>s.stats.fed)
    const p=status()
    assert.equal(s.protein,0)
    assert.equal(p.next,'pupa')
    assert.ok(p.firstSeconds<180)
    assert.equal(p.seconds,240)
    assert.equal(p.remaining,0)
    assert.equal(p.feeder,1)
    assert.equal(p.hand,false)
    assert.equal(p.trip,true)
    assert.deepEqual(openingBrood(JSON.parse(JSON.stringify(s))),p)
    console.log(type,'served',s.time,'sugar',s.sugar,'first',p.firstSeconds,'second',p.seconds)
  }
})

test('a large leafcutter needs two meals and larval growth. A younger pupa can overtake her',()=>{
  const {s,a,until}=setup('fungus')
  nutrition(s,'large')
  assert.equal(openingBrood(s).remaining,2)
  const f=s.foods[1]
  command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
  for(let portion=1;portion<=2;portion++){
    until(()=>a.load==='protein')
    command(s,{type:'feed',queue:true,resume:true})
    until(()=>a.career.fed===portion)
    const served=openingBrood(s)
    assert.equal(served.remaining,2-portion)
    assert.equal(served.feeder,1)
    assert.equal(served.large,true)
    assert.equal(served.seconds,portion===1?null:285)
  }
  assert.equal(openingBrood(s).next,'growing')
  const younger={stage:'larva',progress:0}
  s.brood.push(younger)
  assert.equal(openingBrood(s).seconds,null)
  Object.assign(younger,{stage:'pupa',progress:.25,nurses:[{number:2,hand:true}]})
  const p=openingBrood(s)
  assert.equal(p.seconds,180)
  assert.equal(p.feeder,2)
  assert.equal(p.hand,true)
  assert.equal(p.large,false)
})

test('stocks, capacity and fungal food are distinct from an actual meal or a birth',()=>{
  const {s}=setup('fungus')
  s.capacity=3
  s.protein=1
  assert.equal(openingBrood(s).next,'stored')
  assert.equal(openingBrood(s).seconds,null)
  s.lineage.economy.tips=0
  assert.equal(openingBrood(s).next,'fungus')
  Object.assign(s.brood[1],{stage:'pupa',progress:.5,nurses:[{number:1,hand:true}]})
  assert.equal(openingBrood(s).seconds,120)
  worker(s)
  s.brood.shift()
  assert.equal(openingBrood(s).firstSeconds,null)
  const sister=worker(s)
  sister.career.nurses=s.brood.shift().nurses
  assert.equal(openingBrood(s).next,'emerged')
  assert.equal(openingBrood(s).feeder,1)
  worker(s)
  assert.equal(openingBrood(s),undefined)
})

test('only an intact ordinary Oak opening has a known pair',()=>{
  const {s}=setup()
  for(const changes of [{habitat:'house'},{mode:'lean'},{mode:'natoma'},{firstClutch:{}},
    {founding:{}},{ants:[]},{over:true},{brood:[]},{stats:{lost:1}}]){
    assert.equal(openingBrood({...s,...changes}),undefined)
  }
})
