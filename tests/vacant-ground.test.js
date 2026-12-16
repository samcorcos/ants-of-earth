import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {step,createGame} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {initRival} from '../src/rival.js'
import {site,campaign,advance,launch,blocked} from '../src/campaign.js'
import {contestRed,settleRed} from '../src/red-region.js'
import {advanceGround} from '../src/vacant-ground.js'
import {preyFall,windfall} from '../src/windfall.js'
import {dump,load} from '../src/save.js'
import {terrain} from '../src/terrain.js'

const raw=gunzipSync(readFileSync(new URL('fixtures/saves/vacant-ground-v7.json.gz',import.meta.url)))
function unpack(d){
  const w=d.realm
  site(w).sim=d.s
  return w
}
function pack(w){
  const a=site(w),s=a.sim
  delete a.sim
  const data=dump({realm:w,s})
  a.sim=s
  return data
}
const count=(s,ids)=>ids.map(id=>s.foods[id].amount)

test('earned v7 second contest and flight carry Garden depletion through one minute and a vacant save',()=>{
  assert.equal(createHash('sha256').update(raw).digest('hex'),
    '982e4a3c07cef54aef8b44e44cb581188aa5f9566b11b8729dfb7d60c32a1178')
  assert.equal(JSON.parse(raw).version,7)
  function run(split){
    let w=unpack(load(raw)),n=site(w,'garden')
    const raid=w.trips.find(t=>t.kind==='raid')
    assert.deepEqual(raid.party.map(a=>a.number),[9,6,1])
    assert.equal(n.defense,2)
    assert.equal(n.redNest.groundAge,undefined)
    for(let i=0;i<1800;i++){
      const s=site(w).sim,old=n.redNest
      step(s)
      recordHistory(s)
      advance(w,1/30)
      if(old&&!n.redNest){
        assert.equal(n.owner,'wild')
        assert.deepEqual(count(old,[4,6,7,13]),[7,0,0,3])
        assert.equal(n.vacantGround.age,674)
        assert.equal(n.stores,0)
        assert.equal(blocked(w,n),'')
        assert.match(launch(w,n.id,0),/Queen in flight/)
      }
      if(split&&i===937){
        assert.ok(n.vacantGround)
        w=unpack(load(pack(w)))
        n=site(w,'garden')
      }
    }
    assert.equal(n.owner,'us')
    assert.equal(n.vacantGround,undefined)
    assert.equal(n.redNest,undefined)
    assert.equal(n.sim.groundAge,709)
    assert.ok(n.sim.time>2&&n.sim.time<3)
    assert.deepEqual(count(n.sim,[0,3,4,6,7,13]),[7,2,7,0,0,3])
    assert.equal(n.sim.foods[3].name,'Honeydew')
    return load(pack(w))
  }
  assert.deepEqual(run(true),run(false))
})

function siteAt(age=4800,id='garden'){
  const w=campaign(createGame(42))
  w.time=age
  w.tick=age*30
  w.redAt=age+5000
  const n=site(w,id)
  Object.assign(n,{owner:'red',groundSeed:42,defense:2,stores:12})
  const s=settleRed(w,n)
  Object.assign(s,{time:age,tick:w.tick})
  for(const f of s.foods)if(f.kind==='protein'&&!f.heavy)f.amount=0
  return {w,n,s}
}
function evacuate(w,n){
  contestRed(n,true,3,w)
  Object.assign(n,{owner:'wild',defense:0,stores:0})
}
function occupy(w,n){
  Object.assign(n,{owner:'red',stores:3,defense:2})
  return settleRed(w,n)
}
function elapsed(w,n,ticks){
  for(let i=0;i<ticks;i++){
    w.tick++
    w.time=w.tick/30
    advanceGround(w,n)
  }
}

test('a Red withdrawal and new Red flight on one tick cannot refill or inherit a report',()=>{
  const {w,n,s}=siteAt()
  preyFall(s)
  const f=s.foods[14]
  Object.assign(f,{seen:true,known:true,taught:true,redAlarm:10000,line:[{x:25,y:120}]})
  n.redVisits={home:{at:w.time,side:'NW'}}
  const from=site(w)
  w.trips.push({kind:'raid',power:3,start:w.time-22,duration:22,from:from.id,to:n.id},
    {kind:'red',start:w.time-35,duration:35,from:from.id,to:n.id})
  advance(w,1/30)
  const fresh=n.redNest
  assert.equal(n.owner,'red')
  assert.notEqual(fresh.seed,s.seed)
  assert.equal(fresh.tick,0)
  assert.equal(fresh.groundAge,4800)
  assert.equal(fresh.rival.sugar,3)
  assert.equal(fresh.rival.protein,0)
  assert.equal(n.vacantGround,undefined)
  assert.equal(n.redVisits,undefined)
  const moth=fresh.foods[14]
  assert.equal(moth.amount,1)
  assert.equal(moth.clutch.at,210)
  for(const k of ['line','seen','known','taught','redAlarm'])assert.ok(!moth[k])
  assert.deepEqual(fresh.trails,[])
  assert.equal(fresh.hunt,undefined)
  assert.equal(fresh.rival.intel,undefined)
})

test('a vacant site needs both the same ripe fruit and a surviving breeder, including across a save',()=>{
  for(const [breeders,loads,total] of [[1,2,3],[1,1,1],[0,2,0]]){
    const {w,n,s}=siteAt()
    preyFall(s)
    const moth=s.foods[14]
    s.foods[moth.clutch.host].amount=loads
    moth.amount=breeders
    evacuate(w,n)
    elapsed(w,n,210*30-1)
    const copy=unpack(load(pack(w))),remote=site(copy,n.id)
    assert.equal(remote.vacantGround.plots[14].amount,breeders)
    elapsed(copy,remote,1)
    const fresh=occupy(copy,remote)
    assert.equal(fresh.groundAge,5010)
    assert.equal(fresh.foods[14].amount,total)
    assert.equal(fresh.foods[14].clutch,undefined)
    assert.equal(fresh.rival.protein,0)
    assert.equal(fresh.ants.length,2)
    evacuate(copy,remote)
    elapsed(copy,remote,990*30)
    assert.ok(remote.vacantGround.plots[14].amount<=2)
  }
})

test('an empty board follows the old fruit rotation across a landing and a second vacancy',()=>{
  const {w,n,s}=siteAt(1800)
  s.foods[0].amount=s.foods[8].amount=0
  s.foods[6].amount=0
  evacuate(w,n)
  elapsed(w,n,30)
  const a=occupy(w,n)
  assert.equal(a.groundAge,1801)
  assert.deepEqual(count(a,[0,8,6]),[20,0,0])
  assert.equal(a.foods[0].fell,0)
  a.foods[0].amount=0
  a.tick=120*30
  a.time=120
  w.tick+=a.tick
  w.time+=a.time
  windfall(a)
  assert.deepEqual(count(a,[0,8,6]),[0,0,20])
  evacuate(w,n)
  elapsed(w,n,120*30)
  // The empty original plum must come before the now-empty first fall.
  const b=occupy(w,n)
  assert.deepEqual(count(b,[0,8,6]),[0,20,20])
  assert.equal(b.foods[0].fell,-240)
  assert.equal(b.foods[6].fell,-120)
})

test('world weather caps empty ground exactly at the peak and blocks a fall until recovery',()=>{
  const {w,n,s}=siteAt(1800,'desert')
  w.climateStart=4500
  w.time=4859
  w.tick=w.time*30
  // A field one-third of a second ahead reaches its windfall before peak.
  s.tick+=10
  evacuate(w,n)
  elapsed(w,n,20)
  assert.equal(n.vacantGround.plots[0].amount,3)
  elapsed(w,n,9)
  assert.equal(n.vacantGround.plots[0].amount,3)
  elapsed(w,n,1)
  assert.equal(n.vacantGround.plots[0].amount,0)
  const copy=unpack(load(pack(w))),vacant=site(copy,n.id)
  elapsed(copy,vacant,540*30)
  for(const f of terrain(42).foods)if(f.kind==='sugar')
    assert.equal(vacant.vacantGround.plots[f.id].amount,0)
  // At the next fall a live resident is still unnecessary.
  elapsed(copy,vacant,60*30)
  assert.equal(vacant.vacantGround.plots.filter(p=>p.fell===2401).length,1)
  elapsed(copy,vacant,30)
  const a=occupy(copy,vacant)
  assert.equal(a.foods.filter(f=>f.kind==='sugar'&&f.amount).length,1)
  assert.equal(a.foods.find(f=>f.fell<0).amount,14)
})

test('an abandoned daughter cannot send relief, preteach a trail or keep her old shelters running',()=>{
  const {w,n,s}=siteAt(4800)
  delete n.redNest
  const ruin=createGame(321,'oak',42)
  Object.assign(ruin,{over:true,habitat:'garden',time:s.time,tick:s.tick,sugar:50,protein:70,
    climateShelter:4500,focus:4})
  Object.assign(ruin.foods[4],{amount:2,seen:true,known:true,planned:{placed:4700},alarm:9999})
  Object.assign(n,{sim:ruin,owner:'us',aid:'home',respond:true,intent:{to:'house'},delegated:'standing',
    warned:true,refusal:{kind:'protein'}})
  site(w).aid=n.id
  advance(w,1/30)
  assert.equal(n.owner,'wild')
  assert.equal(n.vacantGround.plots[4].amount,2)
  assert.equal(site(w).aid,null)
  for(const key of ['aid','respond','intent','warned','refusal','delegated'])assert.equal(n[key],undefined)
  const before=JSON.stringify(n.sim)
  elapsed(w,n,1800)
  assert.equal(JSON.stringify(n.sim),before)
  const fresh=occupy(w,n)
  assert.equal(fresh.foods[4].amount,2)
  assert.equal(fresh.foods[4].seen,false)
  assert.equal(fresh.foods[4].known,undefined)
  assert.equal(fresh.foods[4].planned,undefined)
  assert.equal(fresh.foods[4].alarm,undefined)
  assert.equal(fresh.climateShelter,undefined)
  assert.equal(fresh.rival.sugar,3)
  assert.equal(fresh.rival.protein,0)
})

test('pre-v8 vacancies carry no implicit food, report or clock from a ruined nest',()=>{
  const old=JSON.parse(raw)
  const n=site(old.realm,'creek')
  const seed=n.groundSeed=42
  n.sim=createGame(7001,'oak',seed)
  n.sim.over=true
  n.sim.foods[4].amount=0
  n.vacantGround={plots:[{amount:1000}]}
  for(const s of [old.s,n.sim,site(old.realm,'garden').redNest])s.groundAge=2500
  const w=unpack(load(JSON.stringify(old))),open=site(w,'creek')
  assert.equal(open.vacantGround,undefined)
  for(const s of [site(w).sim,open.sim,site(w,'garden').redNest])assert.equal(s.groundAge,undefined)
  const fresh=occupy(w,open)
  assert.equal(fresh.groundAge,undefined)
  assert.equal(fresh.foods[4].amount,terrain(seed).foods[4].amount)
})

test('invalid vacant clocks, food, contents, occupancy and crop references fail before play',()=>{
  const {w,n,s}=siteAt()
  preyFall(s)
  evacuate(w,n)
  const data=pack(w)
  assert.ok(load(data))
  for(const corrupt of [
    (g,n)=>{n.owner='red'}, g=>g.tick++,g=>g.tick-=30,g=>g.age++,g=>g.seed++,g=>g.stores=100,
    g=>g.plots.pop(),g=>g.plots[0].amount=-1,g=>g.plots[1].amount=.5,
    g=>g.plots[2].amount=Infinity,g=>g.plots[3].max=1e8,g=>g.plots[4].max=0,
    g=>g.plots[5].known=true,g=>g.plots[7].amount=g.plots[7].max+1,
    g=>g.plots[14].clutch.at++,g=>g.plots[14].clutch.host=14,
    g=>g.plots[14].clutch.host=32,g=>g.plots[14].disperse=1e10,
    g=>g.plots[14].fell=4801,g=>g.plots[14].clutch.path=[]
  ]){
    const d=JSON.parse(data),r=site(d.realm,n.id)
    corrupt(r.vacantGround,r)
    assert.throws(()=>load(dump(d)),/Incomplete/,String(corrupt))
  }
  for(const age of [-1,.1,1e12,null]){
    const d=JSON.parse(data)
    d.s.groundAge=age
    assert.throws(()=>load(dump(d)),/Incomplete/)
  }
})

test('replacement Red starts with the same map hints on depleted and full known sites',()=>{
  const runs=[0,5].map(amount=>{
    const {w,n,s}=siteAt(600)
    s.foods[6].amount=s.foods[7].amount=amount
    evacuate(w,n)
    const fresh=occupy(w,n)
    assert.equal(initRival(fresh).board[6].amount,1)
    step(fresh)
    return fresh
  })
  assert.deepEqual(runs[0].rival.intel,runs[1].rival.intel)
  assert.deepEqual(runs[0].ants,runs[1].ants)
  assert.deepEqual(runs.map(s=>s.foods[6].amount),[0,5])
})
