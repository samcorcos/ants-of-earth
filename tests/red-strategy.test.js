import {test} from 'node:test'
import assert from 'node:assert/strict'
import {contestRed,redFlight,lostFlight,redRaceNote,raidPlan,redDeparture,redReturn,settleRed,redRegionHTML} from '../src/red-region.js'
import {distressQueue} from '../src/distress.js'
import {campaign,site} from '../src/campaign.js'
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
  const first=redFlight(n)
  assert.equal(first.fast,false)
  assert.equal(n.stores,7)
  assert.match(lostFlight(n,first),/Launch early/)
  const poor=structuredClone(n)
  assert.equal(redFlight(poor).fast,false)
  assert.equal(poor.stores,2)
  n.stores=9
  const expired=structuredClone(n),replaced=structuredClone(n)
  expired.redNest.time+=361
  assert.equal(redFlight(expired).fast,false)
  replaced.redNest.seed++
  delete replaced.redNest.rival.raceUntil
  assert.equal(lostFlight(replaced,first),'')
  assert.equal(redFlight(replaced).fast,false)
  const wealthy=JSON.parse(JSON.stringify(n))
  assert.match(redRegionHTML(wealthy),/nine sugar/)
  assert.equal(redFlight(wealthy).fast,true)
  assert.equal(wealthy.stores,2)
  assert.equal(wealthy.redNest.rival.sugar,2)
  wealthy.stores=12
  assert.equal(redFlight(wealthy).fast,false)
  n.stores=12
  contestRed(n,false,1)
  assert.equal(n.stores,10)
  assert.equal(redFlight(n).fast,false)
  assert.equal(n.stores,5)
})

test('a failed first flight spends the local Red pantry only, with accurate ETA when racing',()=>{
  const w=campaign(createGame(42)),home=site(w),s=home.sim,target=site(w,'house')
  const stock=s.sugar
  s.rival.sugar=10
  const first=redFlight(home)
  assert.equal(s.rival.sugar,7)
  lostFlight(home,first)
  const next=redFlight(home)
  assert.equal(next.fast,true)
  assert.equal(s.rival.sugar,2)
  assert.equal(s.sugar,stock)
  w.trips.push({...next,kind:'red',to:'house',duration:35,progress:.2})
  assert.match(redRaceNote(w,target,35),/two extra sugar.*28s.*too late/)
  w.trips.push({kind:'found',to:'house',duration:35,progress:.4})
  assert.match(redRaceNote(w,target,35),/Your queen lands in 21s/)
  assert.equal(redRaceNote(w,site(w,'garden'),35),'')
})
