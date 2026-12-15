import {test} from 'node:test'
import assert from 'node:assert/strict'
import {redRegionStep,raidReady,redDeparture,redReturn,settleRed,contestRed,redVictim,redRegionHTML} from '../src/red-region.js'
import {campaign,advance,site,order} from '../src/campaign.js'
import {createGame,step,worker} from '../src/sim.js'

function region(stores=3){
  const w={tick:0,time:0,seed:42}
  const n={id:'garden',name:'Rose Garden',owner:'red',index:1,stores,defense:2}
  return {w,n}
}

function run({w,n},seconds){
  for(let i=0;i<seconds*30;i++){
    w.tick++
    w.time=w.tick/30
    redRegionStep(w,n,1/30,()=>{})
  }
}

function ready(){
  const state=region()
  for(let t=0;t<500&&!raidReady(state.n);t++)run(state,1)
  assert.ok(raidReady(state.n))
  return state
}

test('legacy occupied sites preserve stores and grow from ordinary foraging and nursing',()=>{
  const state=region(7),{n}=state
  run(state,1)
  assert.equal(n.stores,7)
  const s=n.redNest
  assert.equal(s.ants.length,2)
  assert.ok(s.ants.every(a=>a.rival))
  assert.ok(s.rival.intel.board[6])
  assert.equal(s.rival.intel.board[0],undefined)
  const saved=JSON.parse(JSON.stringify(state))
  for(const copy of [state,saved])run(copy,330)
  assert.ok(s.rival.stats.delivered>10)
  assert.ok(s.rival.stats.fed>0)
  assert.ok(s.ants.length>=4)
  assert.equal(s.sugar,0)
  assert.equal(s.over,false)
  assert.equal(n.stores,s.rival.sugar)
  assert.deepEqual(JSON.parse(JSON.stringify(state)),JSON.parse(JSON.stringify(saved)))
  assert.match(redRegionHTML(n),/loads delivered/)
})

test('no traffic means no income. An empty site can starve and reopen without a raid',()=>{
  const state=region(0),{n,w}=state
  const s=settleRed(w,n)
  for(const f of s.foods)f.amount=0
  run(state,90)
  assert.equal(n.stores,0)
  assert.equal(n.defense,2)
  assert.equal(redDeparture(n),null)
  run(state,210)
  assert.equal(n.owner,'wild')
  assert.equal(n.redNest,undefined)
  assert.equal(n.defense,0)
  assert.equal(s.over,false)
})

test('raids reserve three real workers and paid provisions. Guard losses stay lost after reload',()=>{
  const {n}=ready()
  const before=n.redNest.ants.length,sugar=n.stores
  const ids=n.redNest.ants.map(a=>a.id)
  const trip={...redDeparture(n),to:'home',start:300,duration:45}
  assert.equal(n.stores,sugar-4)
  assert.equal(n.redNest.ants.length,before-3)
  assert.equal(n.redNest.rival.outgoing,3)
  assert.equal(redDeparture(n),null)
  assert.ok(trip.redTeam.every(a=>ids.includes(a.id)))
  for(const result of ['scattered','guarded','cancel','loot']){
    const copy=JSON.parse(JSON.stringify({n,trip}))
    redReturn(copy.n,copy.trip,result,8)
    const s=copy.n.redNest
    const loss=result==='scattered'?3:result==='guarded'?1:0
    assert.equal(s.ants.length,before-loss)
    assert.equal(s.rival.stats.lost,loss)
    assert.equal(s.rival.outgoing,0)
    assert.equal(new Set(s.ants.map(a=>a.id)).size,before-loss)
    redReturn(copy.n,copy.trip,result)
    assert.equal(s.ants.length,before-loss)
    if(result==='scattered')assert.equal(raidReady(copy.n),false)
  }
})

test('a partial challenge halts a ready raid and buys time before repairs resume',()=>{
  const state=ready(),{n}=state
  const defense=n.defense,sugar=n.stores
  contestRed(n,false,1)
  assert.equal(n.stores,sugar-2)
  assert.match(redRegionHTML(n),/120s/)
  assert.equal(raidReady(n),false)
  run(state,119)
  assert.equal(n.defense,defense)
  assert.equal(raidReady(n),false)
  run(state,180)
  assert.ok(n.defense>defense)
  const seed=n.redNest.seed,ground=n.groundSeed
  contestRed(n,true)
  assert.ok(!n.redNest)
  state.w.tick++
  const replacement=settleRed(state.w,n)
  assert.notEqual(replacement.seed,seed)
  assert.equal(replacement.groundSeed,ground)
})

test('Red chooses public neighbors by past returns, ignoring remote stores and garrisons',()=>{
  const a={id:'home',get sim(){throw Error('Remote pantry read')}}
  const b={id:'creek',get defense(){throw Error('Remote guard count read')}}
  const source={sim:{seed:7}}
  const trip={local:true,sourceSeed:7,to:'home',start:5,duration:45}
  assert.equal(redVictim(source,[a,b],0),a)
  redReturn(source,trip,'scattered')
  assert.equal(redVictim(source,[a,b],60),b)
  assert.equal(redVictim(source,[a,b],700),a)
  redReturn(source,{...trip,start:710,to:'creek'},'loot',8)
  assert.equal(redVictim(source,[a,b],800),b)
  redReturn(source,{...trip,start:850,to:'creek'},'loot',0)
  assert.equal(redVictim(source,[a,b],915),a)
})

test('an attack from the Atlas reaches a real occupied site and defeats it before repairs',()=>{
  const s=createGame(42)
  for(let i=0;i<6;i++)worker(s)
  s.sugar=40
  const w=campaign(s),garden=site(w,'garden')
  garden.owner='red'
  garden.stores=5
  garden.defense=2
  order(w,'raid','garden')
  for(let i=0;i<23*30;i++){step(s);advance(w,1/30)}
  assert.equal(garden.owner,'wild')
  assert.ok(!garden.redNest)
  assert.equal(w.trips[0].spoils,2)
  assert.ok(Number.isInteger(garden.groundSeed))
})

test('a regional drought can dislodge Red when it removes the last exposed fruit',()=>{
  const exposed=region(0)
  exposed.w.climateStart=4500
  exposed.w.tick=(4500+2*2040+360)*30
  exposed.w.time=exposed.w.tick/30
  const calm=structuredClone(exposed)
  calm.w.climateStart+=10000
  run(exposed,360)
  run(calm,360)
  assert.equal(exposed.n.owner,'wild')
  assert.equal(calm.n.owner,'red')
  assert.ok(calm.n.redNest.rival.stats.delivered>0)
})

test('an occupied nest cannot inherit a different settlement’s expedition or route memory',()=>{
  const state=ready(),{w,n}=state
  const trip={...redDeparture(n),to:'home',start:w.time,duration:45}
  contestRed(n,true,4)
  w.tick++
  settleRed(w,n)
  const before=JSON.stringify(n)
  redReturn(n,trip,'loot',8)
  assert.equal(JSON.stringify(n),before)
})
