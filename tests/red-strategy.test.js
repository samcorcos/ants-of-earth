import {redFlight} from '../src/red-flight.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {contestRed,lostFlight,redRaceNote,raidPlan,redDeparture,redReturn,settleRed,redRegionHTML} from '../src/red-region.js'
import {distressQueue} from '../src/distress.js'
import {campaign,site,cost} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {arriveParty} from '../src/incursion.js'

function ready(){
  const w=campaign(createGame(42)),n=site(w,'garden')
  Object.assign(n,{owner:'red',stores:12,defense:3})
  const s=settleRed(w,n)
  for(let i=0;i<5;i++)worker(s,true)
  return {w,n}
}
function depart(n,time=0){
  return {...redDeparture(n,'home',time),from:'garden',to:'home',duration:45,start:time,
    field:true,kind:'theft',progress:0}
}

test('only a missing party changes approach, and only at the same source and destination',()=>{
  const {n}=ready()
  const t=depart(n)
  assert.equal(t.side,'SE')
  assert.equal(n.stores,8)
  redReturn(n,t,'scattered')
  assert.match(redRegionHTML(n),/change approach/)
  const branch=JSON.parse(JSON.stringify(n))
  const opaque={redVisits:branch.redVisits,get sim(){throw Error('private')}}
  assert.deepEqual(raidPlan(opaque,'home',190),{side:'NW',flank:true})
  assert.deepEqual(raidPlan(opaque,'house',190),{side:'SE'})
  assert.deepEqual(raidPlan(opaque,'home',605),{side:'SE'})
  const replacement=ready().n
  assert.deepEqual(raidPlan(replacement,'home',190),{side:'SE'})
  for(const outcome of ['cancel','guarded','loot','scattered']){
    const copy=structuredClone(branch),next=depart(copy,190)
    assert.equal(next.side,'NW')
    assert.equal(next.redTeam.length,3)
    assert.equal(copy.stores,4)
    redReturn(copy,next,outcome,8)
    const expected=outcome==='scattered'?{side:'NE',flank:true}:
      outcome==='cancel'?{side:'NW',flank:true}:{side:'NW'}
    assert.deepEqual(raidPlan(copy,'home',380),expected)
  }
})

test('each announced bearing is the visible approach to the same entrance, including after reload',()=>{
  for(const side of ['NW','NE','SW','SE']){
    const {n,w}=ready()
    const t=depart(n)
    Object.assign(t,{side,flank:true})
    w.trips.push(t)
    const copy=JSON.parse(JSON.stringify(w)),s=site(copy).sim
    const [alert]=distressQueue(copy)
    assert.ok(alert.status.startsWith(side+' flank'))
    assert.equal(alert.seconds,45)
    assert.match(alert.detail,/Hold the entrance/)
    arriveParty(s,copy.trips[0])
    const visitors=s.ants.filter(a=>a.visiting)
    assert.equal(visitors.length,3)
    for(const a of visitors){
      assert.equal(a.x<s.home.x,side.endsWith('W'))
      assert.equal(a.y<s.home.y,side.startsWith('N'))
      assert.deepEqual(a.target,s.home)
    }
    assert.equal(s.incursion.ends,s.time+20)
  }
})

test('losing a flight can accelerate one more queen only when the parent can spare two extra sugar',()=>{
  const {n}=ready()
  const price=cost(n)
  const send=base=>redFlight(base,price)
  n.redNest.rival.protein=6
  const first=send(n)
  assert.equal(first.fast,false)
  assert.equal(n.stores,2)
  assert.equal(n.redNest.rival.protein,4)
  assert.match(lostFlight(n,first),/Launch early/)
  n.redNest.time+=145
  const poor=structuredClone(n)
  poor.stores=poor.redNest.rival.sugar=13
  assert.equal(send(poor).fast,false)
  assert.equal(poor.stores,3)
  n.stores=n.redNest.rival.sugar=14
  const expired=structuredClone(n),replaced=structuredClone(n)
  expired.redNest.time+=361
  assert.equal(send(expired).fast,false)
  replaced.redNest.seed++
  delete replaced.redNest.rival.raceUntil
  assert.equal(lostFlight(replaced,first),'')
  assert.equal(send(replaced).fast,false)
  const wealthy=JSON.parse(JSON.stringify(n))
  assert.match(redRegionHTML(wealthy),/fourteen sugar/)
  assert.equal(send(wealthy).fast,true)
  assert.equal(wealthy.stores,2)
  assert.equal(wealthy.redNest.rival.sugar,2)
  wealthy.stores=wealthy.redNest.rival.sugar=14
  wealthy.redNest.time+=145
  assert.equal(send(wealthy).fast,false)
  n.stores=n.redNest.rival.sugar=12
  contestRed(n,false,1)
  assert.equal(n.stores,10)
  assert.equal(send(n),undefined)
  n.redNest.time+=120
  assert.equal(send(n).fast,false)
  assert.equal(n.stores,0)
})

test('a failed first flight spends the local Red pantry only, with accurate ETA when racing',()=>{
  const w=campaign(createGame(42)),home=site(w),s=home.sim,target=site(w,'house')
  const stock=s.sugar
  for(let i=0;i<4;i++)worker(s,true)
  s.rival.sugar=24
  s.rival.protein=4
  const first=redFlight(home,cost(target))
  assert.equal(s.rival.sugar,14)
  lostFlight(home,first)
  s.time+=145
  const next=redFlight(home,cost(target))
  assert.equal(next.fast,true)
  assert.equal(s.rival.sugar,2)
  assert.equal(s.sugar,stock)
  w.trips.push({...next,kind:'red',to:'house',duration:35,progress:.2})
  assert.match(redRaceNote(w,target,35),/two extra sugar.*28s.*too late/)
  w.trips.push({kind:'found',to:'house',duration:35,progress:.4})
  assert.match(redRaceNote(w,target,35),/Your queen lands in 21s/)
  assert.equal(redRaceNote(w,site(w,'garden'),35),'')
})
