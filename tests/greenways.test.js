import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,order,site} from '../src/campaign.js'
import {createGame} from '../src/sim.js'
import {corridors,migrationWalk,walkPosition} from '../src/greenways.js'
import {migrationTime} from '../src/shoreline.js'
import {shoreAdvice} from '../src/mechanics/shoreline.view.js'
import {parkAnchor,parkSeed} from '../src/park.js'
import {deck} from '../src/sunrise.js'
import {projected} from '../src/river-plan.js'
import {sample,windows} from '../src/cover.js'
import {grow,launchGarden,oak,rescue} from './greenways-run.js'

test('all Fair Oaks walks follow the projected scene and cross water only at the Sunrise span',()=>{
  const [x,top]=projected(deck[0].x,deck[0].y)
  const [,bottom]=projected(deck[1].x,deck[1].y)
  const crossings=[0,0],reversals=[0,0],banks=new Set()
  const destinations=[[278,97],[325,312]]
  for(const {seed} of [...windows(),{seed:parkSeed}]){
    let bridges=0
    for(const [i,id] of ['garden','house'].entries()){
      const {short,shade}=corridors(seed,id)
      const home={id:'home',sim:{seed,mode:'park'}}
      const gaps=[0,20,40,60,80,100].map(t=>
        migrationWalk(home,{id},'scout',t).seconds-migrationWalk(home,{id},'carrier',t).seconds)
      if(Math.min(...gaps)<=-5&&Math.max(...gaps)>=5)reversals[i]++
      assert.ok(short.km<=shade.km+1e-8)
      assert.ok(shade.percent>=short.percent)
      assert.equal(short.bridge,shade.bridge)
      if(short.inferred)banks.add(seed)
      if(short.bridge){bridges++;crossings[i]++}
      for(const r of [short,shade]){
        assert.deepEqual(r.trail[0].at,parkAnchor(1150,1200,seed))
        assert.deepEqual(r.trail.at(-1).at,destinations[i])
        let span=false
        for(const p of r.trail){
          assert.ok(p.length<=Math.sqrt(8)+1e-8)
          const [u,v]=p.at
          const ndvi=sample(Math.floor(u/2),Math.floor(v/2))
          if(ndvi===undefined){
            span=true
            assert.ok(Math.abs(u-x)<=1&&v>=top-1&&v<=bottom+1)
          }else if(!r.inferred&&!r.bridge)assert.equal(p.shade,ndvi>=53)
        }
        if(span)assert.ok(r.bridge)
        assert.ok(Math.abs(r.km-r.distance*.3048006096/(.095*.195*1000))<1e-8)
      }
    }
    // The two destinations are on opposite banks throughout the atlas.
    assert.equal(bridges,1)
  }
  assert.deepEqual(crossings,[338,434])
  assert.deepEqual(reversals,[451,152])
  assert.equal(banks.size,3)
})

test('weather changes speed during a committed walk. A fixed specialist can lose either way',()=>{
  const w=campaign(createGame(oak,'park')),home=site(w),garden=site(w,'garden')
  const timed=(t,role)=>migrationWalk(home,garden,role,t)
  assert.equal(shoreAdvice(w,garden),'')
  assert.equal(timed(0).label,'Cover')
  assert.equal(timed(45).label,'Short')
  const hot=timed(88,'scout'),cloud=timed(48,'scout')
  assert.equal(hot.route,cloud.route)
  assert.equal(hot.seconds,52)
  assert.equal(cloud.seconds,24)
  assert.equal(timed(88,'carrier').seconds,38)
  assert.equal(timed(48,'carrier').seconds,30)
  // A short walk leaving under a cloud can hit the returning sun.
  assert.ok(timed(78).seconds>timed(78,'carrier').seconds)
  for(const t of [0,5,hot.seconds]){
    assert.deepEqual(walkPosition(hot.route,88,t).slice(0,2),hot.route.trail.at(t<=5?0:-1).at)
  }
  assert.notDeepEqual(walkPosition(hot.route,88,15),walkPosition(cloud.route,48,15))
  assert.equal(migrationTime(garden,home),40)
  assert.equal(migrationTime(home,site(w,'creek')),40)
  home.sim.relocated=true
  assert.equal(migrationTime(home,garden),40)
})

test('one named sister saves aphids by switching trails as cloud timing changes',()=>{
  const start=grow()
  const sister=site(start).sim.ants.find(q=>!q.rival&&q.number===6)
  for(const delay of [0,40,43,80]){
    const w=launchGarden(start,delay),n=site(w,'garden'),a=site(w)
    assert.match(shoreAdvice(w,n),/2.2 km · 26% green/)
    const short=rescue(w,'scout'),cover=rescue(w,'carrier')
    assert.equal(short.id,sister.id)
    assert.equal(cover.id,sister.id)
    if(delay===80){
      assert.ok(short.eta+5<cover.eta)
      assert.ok(short.guard<cover.guard&&short.dew<cover.dew)
      assert.ok(short.lost<cover.lost)
    }else if(delay===40){
      // The five-second starter chamber lets the queen leave earlier.
      // A quicker guard alone no longer saves a bloom at this departure.
      assert.deepEqual([short.eta,cover.eta],[39,36])
      assert.deepEqual([short.guard,cover.guard],[90,87])
      assert.deepEqual([short.lost,cover.lost],[4,4])
      assert.equal(short.dew,undefined)
      assert.equal(cover.dew,undefined)
    }else{
      assert.ok(short.eta>cover.eta)
      assert.ok(short.guard>cover.guard&&short.lost>cover.lost)
      if(delay===43){
        assert.equal(short.dew,undefined)
        assert.ok(cover.dew<105)
      }
    }
    const forecast=migrationTime(a,n)
    order(w,'move1','garden')
    assert.equal(w.trips.find(t=>t.kind==='move').duration,forecast)
  }
})
