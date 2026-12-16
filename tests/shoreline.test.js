import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,order} from '../src/campaign.js'
import {createGame,command} from '../src/sim.js'
import {prepareNatoma,lakeSeed} from '../src/natoma.js'
import {shorePlan} from '../src/shore-plan.js'
import {rememberShore,migrationTime,shoreGoal} from '../src/shoreline.js'
import {traceHTML} from '../src/tracememory.js'
import {firstTrip,prepare,dig,aid,play} from './shoreline-run.js'
import {available} from '../src/migration.js'
import {welcomeHTML} from '../src/welcome.js'

const restore=w=>JSON.parse(JSON.stringify(w))
test('a draft is not a trail. Mid-carry restore records only a delivered load',()=>{
  const w=campaign(createGame(lakeSeed,'natoma')),s=site(w).sim,f=s.foods[10]
  command(s,{type:'move',...shorePlan(s).scout})
  assert.ok(play(w,100,()=>f.seen))
  assert.match(shoreGoal(s,s.ants[0])[1],/east tip/)
  command(s,{type:'trail',id:10,points:shorePlan(s).bridge.waypoints})
  assert.equal(migrationTime(site(w),site(w,'garden')),40)
  assert.match(shoreGoal(s,s.ants[0])[1],/Orders/)
  command(s,{type:'food',id:10})
  assert.ok(play(w,30,()=>s.ants[0].load))
  assert.equal(s.shoreCrossing,undefined)
  const reload=restore(w)
  for(const realm of [w,reload]){
    const a=site(realm),n=site(realm,'garden')
    assert.ok(play(realm,60,()=>a.sim.stats.delivered))
    assert.equal(migrationTime(a,n),25)
    assert.equal(migrationTime(n,a),40)
    assert.equal(migrationTime(a,site(realm,'house')),40)
    assert.match(shorePlan(a.sim).phase,/25s via east tip/)
    assert.match(traceHTML(realm,'home'),/Rose Garden · 25s/)
  }
  assert.deepEqual(restore(s.shoreCrossing),restore(site(reload).sim.shoreCrossing))
})

test('lost loads, partial trips and cache pickups cannot establish the crossing',()=>{
  const w=campaign(createGame(lakeSeed,'natoma')),n=site(w)
  firstTrip(w,10,true)
  const {trace}=n.sim.shoreCrossing
  delete n.sim.shoreCrossing
  for(const override of [{fate:'Load lost'},{fromCache:true},{path:trace.path.slice(1)},{path:trace.path.slice(0,-1)}]){
    rememberShore(n,{...trace,...override})
    assert.equal(n.sim.shoreCrossing,undefined)
  }
})

test('terrain reverses the quickest real delivery. The best return survives slower trips',()=>{
  const times=[]
  for(const wet of [true,false]){
    const pair=[]
    for(const east of [false,true]){
      const s=createGame(lakeSeed)
      prepareNatoma(s)
      // Dry counterfactual retains the same coordinates, obstacles and workers.
      if(!wet)s.mode='oak'
      const w=campaign(s)
      firstTrip(w,10,east,wet?undefined:[{x:1650,y:805}])
      pair.push(w.time)
      if(!wet)assert.equal(s.shoreCrossing,undefined)
      else{
        assert.equal(s.shoreCrossing.seconds,east?25:38)
        firstTrip(w,10,!east)
        assert.equal(s.shoreCrossing.seconds,25)
      }
    }
    times.push(pair)
  }
  assert.ok(times[0][0]>times[0][1]+7)
  assert.ok(times[1][0]<times[1][1])
})

test('the dry crossing buys the first honeydew before the rain washes the peach away',()=>{
  for(const east of [true,false]){
    const w=prepare(east,'meals')
    dig(w)
    const outcome=aid(w)
    assert.equal(outcome.sent,37)
    assert.equal(outcome.lost,east?1:3)
    assert.equal(outcome.landed-outcome.sent,east?26:39)
    assert.equal(!!outcome.secured,east)
    assert.ok(outcome.honeydew>=outcome.guarded)
  }
})

test('even the east tip can miss the first garden harvest when every sister is busy',()=>{
  const w=prepare(true,'north')
  dig(w)
  assert.equal(site(w,'home').sim.shoreCrossing.seconds,25)
  assert.equal(available(site(w,'home').sim).length,0)
  assert.match(welcomeHTML(w),/healthy free sisters/)
  const outcome=aid(w)
  assert.ok(outcome.sent>37)
  assert.equal(outcome.landed-outcome.sent,26)
  assert.equal(outcome.lost,2)
  assert.equal(outcome.secured,undefined)
})

test('a named migrant uses the same ETA, pays one sugar and retains the same age after reload',()=>{
  const w=prepare(true,'meals')
  dig(w)
  const a=site(w,'home'),n=site(w)
  assert.match(welcomeHTML(w),/25s away/)
  const b=available(a.sim)[0],stored=a.sim.sugar
  assert.ok(b)
  const age=a.sim.time-b.career.born
  const result=order({...w,active:'home'},'chooseMigrant','garden',b.id)
  assert.match(result,/25s/)
  assert.equal(a.sim.sugar,stored-1)
  assert.equal(w.trips.find(t=>t.kind==='move').duration,25)
  const saved=restore(w)
  for(const world of [w,saved]){
    play(world,24)
    assert.equal(site(world).sim.incoming,1)
    play(world,2)
    const h=site(world).sim
    const adopted=h.ants.find(a=>!a.rival&&a.origin)
    assert.equal(adopted.career.originNumber,b.number)
    assert.ok(Math.abs(h.time-adopted.career.born-age-26)<.1)
  }
})
