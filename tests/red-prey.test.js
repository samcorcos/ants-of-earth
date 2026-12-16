import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,launch,advance} from '../src/campaign.js'
import {createGame,worker,step,surface} from '../src/sim.js'
import {settleRed,contestRed} from '../src/red-region.js'
import {preyFall} from '../src/windfall.js'
import {preyStep} from '../src/prey.js'
import {point,dist} from '../src/terrain.js'
import {dump,load} from '../src/save.js'

function placeClock(s,time){
  s.time=time
  s.tick=Math.round(time*30)
}
function clearLightPrey(s){
  for(const f of s.foods)if(f.kind==='protein'&&!f.heavy)f.amount=0
}
function occupied(age=4800){
  // A controlled late clock on real Oak seed 42, with both original
  // colonies' unspent fruit and all single-worker insect sites exhausted.
  const parent=createGame(42)
  for(let i=0;i<5;i++)worker(parent)
  Object.assign(parent,{sugar:42,protein:6})
  const w=campaign(parent)
  placeClock(w,age)
  w.redAt=age+1000
  const n=site(w,'garden')
  Object.assign(n,{owner:'red',groundSeed:42,stores:32,defense:2})
  const s=settleRed(w,n)
  placeClock(s,age)
  for(const a of s.ants)a.career.born=age
  clearLightPrey(s)
  return {w,n,s}
}

test('disputed and Red-only plots agree on arrival, a lost host and dispersal',()=>{
  for(const [age,id,size] of [[4200,4,3],[4800,14,1],[5400,4,1],[6000,14,2],[6600,4,2]]){
    const {s}=occupied(age)
    const both=createGame(s.seed,'oak',s.groundSeed)
    placeClock(both,age)
    clearLightPrey(both)
    for(const yard of [s,both])preyFall(yard)
    assert.deepEqual(s.foods,both.foods)
    assert.equal(s.hunt,undefined)
    assert.equal(s.foods[id].amount,size)
    assert.equal(s.foods[id].known,false)
    if(age<4500){
      assert.equal(s.foods[id].clutch,undefined)
      continue
    }
    const {host,at}=s.foods[id].clutch
    assert.equal(at,age+210)
    for(const kept of [1,2]){
      const plots=[structuredClone(s),structuredClone(both)]
      for(const yard of plots){
        yard.foods[host].amount=kept
        placeClock(yard,at)
        preyFall(yard)
        assert.equal(yard.foods[id].amount,size+(kept===2?2:0))
        assert.equal(yard.rival.protein,0)
        assert.equal(yard.foods[id].known,false)
        placeClock(yard,age+1200)
        preyStep(yard,yard.time)
        assert.equal(yard.foods[id].amount,0)
      }
      assert.deepEqual(plots[0].foods,plots[1].foods)
      assert.equal(plots[0].hunt,undefined)
    }
  }
})

test('an unbriefed Red scout can discover and take the only breeder without alerting the gate',()=>{
  const {s}=occupied()
  preyFall(s)
  const moth=s.foods[14],at=moth.clutch.at,[carrier,waiting]=s.ants
  waiting.auto=false
  // Set one search leg. Leave every choice of food to Red.
  surface(s,carrier,{x:2270,y:375},'scout','Checking the north edge')
  for(let i=0;i<300&&!carrier.reports?.[14];i++)step(s)
  assert.ok(dist(carrier,moth)<180)
  assert.equal(carrier.reports[14].amount,1)
  assert.equal(s.rival.intel.board[14],undefined)
  assert.equal(waiting.reports?.[14],undefined)
  for(let i=0;i<1800&&!carrier.load;i++)step(s)
  assert.equal(carrier.load,'protein')
  assert.equal(carrier.source,14)
  assert.equal(s.rival.protein,0)
  assert.equal(moth.amount,0)
  assert.equal(s.rival.intel.board[14],undefined)
  for(let i=0;i<1800&&carrier.load;i++)step(s)
  assert.equal(s.rival.stats.delivered,1)
  assert.equal(s.rival.protein,1)
  assert.equal(s.rival.intel.board[14].amount,0)
  placeClock(s,at)
  preyFall(s)
  assert.equal(moth.amount,0)
  assert.equal(s.hunt,undefined)
})

test('a failed attack and a saved return preserve the original Red plot',()=>{
  const {w,n,s}=occupied()
  preyFall(s)
  const at=s.foods[14].clutch.at
  contestRed(n,false,1)
  assert.equal(n.redNest,s)
  const active=site(w).sim
  delete site(w).sim
  const saved=load(dump({s:active,realm:w}))
  const restored=site(saved.realm,n.id).redNest
  for(const yard of [s,restored]){
    placeClock(yard,at)
    preyFall(yard)
    assert.equal(yard.foods[14].amount,3)
    assert.equal(yard.hunt,undefined)
  }
  assert.deepEqual(restored.foods,s.foods)
})

test('a new settlement inherits the same clutch on a fresh colony clock',()=>{
  for(const next of ['red','us']){
    const {w,n,s}=occupied()
    preyFall(s)
    assert.ok(s.foods[14].clutch)
    contestRed(n,true,0,w)
    assert.equal(n.redNest,undefined)
    n.owner='wild'
    n.stores=n.defense=0
    if(next==='red'){
      w.tick++
      n.owner='red'
      settleRed(w,n)
    }else{
      assert.match(launch(w,n.id,0),/Queen in flight/)
      for(let i=0;i<36*30&&n.owner!=='us';i++)advance(w,1/30)
      assert.equal(n.owner,'us')
    }
    const fresh=n.redNest||n.sim
    assert.notEqual(fresh.seed,s.seed)
    assert.equal(fresh.groundSeed,s.groundSeed)
    assert.deepEqual(fresh.foods.map(point),s.foods.map(point))
    assert.equal(fresh.time,0)
    assert.equal(fresh.hunt,undefined)
    assert.equal(fresh.groundAge,next==='red'?4800:4835)
    const moth=fresh.foods[14],at=5010-fresh.groundAge
    assert.equal(moth.amount,1)
    assert.equal(moth.clutch.at,at)
    assert.equal(moth.disperse,6000-fresh.groundAge)
    placeClock(fresh,at)
    preyFall(fresh)
    assert.equal(moth.amount,3)
    assert.equal(moth.clutch,undefined)
    if(next==='red')assert.equal(fresh.hunt,undefined)
    else assert.deepEqual(fresh.hunt.reports,{})
  }
})
