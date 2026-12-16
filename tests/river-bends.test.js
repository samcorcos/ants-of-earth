import test from 'node:test'
import assert from 'node:assert/strict'
import {placeStart,placeHTML} from '../src/place.js'
import {river} from '../src/locality.js'
import {homeAnchor,projected} from '../src/river-plan.js'
import {deck} from '../src/sunrise.js'
import {sample,windows} from '../src/cover.js'
import {spanPoint} from '../src/sunrise-map.js'
import {bankLanding,corridors,previewWalk,migrationWalk,walkPosition} from '../src/greenways.js'
import {migrationTime} from '../src/shoreline.js'
import {shoreAdvice} from '../src/mechanics/shoreline.view.js'
import {readiness,available} from '../src/migration.js'
import {campaign,order,site} from '../src/campaign.js'
import {createGame} from '../src/sim.js'
import {launchGarden} from './greenways-run.js'
import {play} from './shoreline-run.js'
import {opening,cross,bloom,reserveReturn,reload} from './river-bends-run.js'

test('a river pin stays on the public line while sisters walk from adjacent ground',()=>{
  const [u,top]=projected(deck[0].x,deck[0].y),[,bottom]=projected(deck[1].x,deck[1].y)
  const picker=placeHTML()
  for(const [id,index,at,far] of [
    ['bend',8,[117,259],'house'],['hook',25,[187,315],'garden'],['reach',44,[273,225],'garden']
  ]){
    const {seed,mode}=placeStart(id),w=campaign(createGame(seed,mode)),home=site(w)
    assert.deepEqual(homeAnchor(w),projected(...river[index]))
    assert.deepEqual(bankLanding(seed),at)
    const [x,y]=homeAnchor(w)
    assert.ok(Math.hypot(x-at[0],y-at[1])<2.5)
    assert.ok(picker.includes('cross at Sunrise to reach '+site(w,far).name+'.'))
    for(const dest of ['house','garden']){
      const n=site(w,dest)
      assert.equal(shoreAdvice(w,n),'')
      const pair=corridors(seed,dest)
      assert.equal(pair.short.bridge,dest===far)
      for(const route of [pair.short,pair.shade]){
        assert.ok(route.inferred)
        assert.deepEqual(route.trail[0].at,at)
        assert.equal(route.bridge,dest===far)
        for(const p of route.trail){
          const [x,y]=p.at
          if(sample(Math.floor(x/2),Math.floor(y/2))===undefined)
            assert.ok(dest===far&&Math.abs(x-u)<=1&&y>=top-1&&y<=bottom+1)
        }
      }
    }
  }
  // The Atlas places the full nest badge southeast of the crossing
  // when it would cover the ledge. Check every eligible nearby yard.
  const [sx,sy]=projected(spanPoint.x,spanPoint.y)
  const adjacent=windows().filter(p=>Math.hypot(p.x-sx,p.y-sy)<20)
  assert.ok(adjacent.length)
  for(const {seed} of adjacent)assert.ok(corridors(seed,'garden').short.bridge)
  const w=campaign(createGame(42))
  assert.equal(bankLanding(42),undefined)
  assert.equal(migrationTime(site(w),site(w,'garden')),40)
})

test('South Hook, same Scout gets the first protected drop only after a role change',()=>{
  const start=opening('hook')
  const pre=structuredClone(start)
  play(pre,50)
  assert.ok(pre.unlocked)
  const garden=site(pre,'garden'),house=site(pre,'house')
  assert.equal(previewWalk(site(pre),garden).route.bridge,true)
  assert.equal(previewWalk(site(pre),house).route.bridge,false)
  assert.match(shoreAdvice(pre,garden),/South Hook.*4.2 km via the Sunrise crossing/)
  assert.match(shoreAdvice(pre,house),/2.3 km on this side/)
  assert.doesNotMatch(shoreAdvice(pre,garden),/Scout \d+s/)
  const w=launchGarden(start,50),n=site(w,'garden')
  const key=w.seed+'/'+available(site(w).sim).find(b=>b.number===3).id
  assert.match(shoreAdvice(w,n),/Scout 36s \/ Carrier 43s/)
  assert.match(shoreAdvice(w,n),/collect honeydew/)
  const direct=bloom(w,3,'scout'),keep=bloom(w,3,'scout',null).report
  const covered=bloom(w,3,'carrier').report
  const r=direct.report
  for(const trial of [r,keep,covered])assert.equal(trial.key,key)
  assert.deepEqual([r.eta,r.guard,r.dew,r.secured,r.lost],[36,86,102,142,3])
  assert.ok(r.banked)
  assert.equal(r.tender,1)
  assert.equal(r.hauler,r.now)
  assert.deepEqual([keep.eta,keep.dew,keep.banked],[36,102,false])
  assert.deepEqual([covered.eta,covered.dew,covered.lost],[43,undefined,4])
  assert.equal(covered.banked,false)
  assert.equal(covered.tender,covered.now)
  // This is a playable interval. Waiting another ten seconds before the
  // queen flight and ten seconds before reassignment can still work.
  const later=launchGarden(start,60)
  assert.ok(bloom(later,3,'scout',10).report.banked)
  assert.equal(bloom(later,3,'carrier',10).report.banked,false)

  const wait=reserveReturn(direct,false)
  assert.match(readiness(site(wait),site(wait,'home'),1),/Reserve 1 space/)
  assert.doesNotMatch(shoreAdvice(wait,site(wait,'home')),/choose that sister below/)
  const back=reserveReturn(direct),a=site(back),home=site(back,'home')
  assert.equal(readiness(a,home,1),'')
  assert.match(shoreAdvice(back,home),/at Sunrise/)
  assert.ok(a.sim.time<home.sim.time-600)
  const trail=migrationWalk(a,home,'scout'),out=migrationWalk(home,a,'scout')
  assert.deepEqual(trail.route.trail.map(p=>p.at),out.route.trail.map(p=>p.at).reverse())
  assert.ok(Math.abs(trail.route.trail.reduce((sum,p)=>sum+p.length,0)-out.route.distance)<1e-8)
  assert.deepEqual(walkPosition(trail.route,back.time,0).slice(0,2),out.route.trail.at(-1).at)
  assert.deepEqual(walkPosition(trail.route,back.time,trail.seconds).slice(0,2),bankLanding(back.seed))
  const result=cross(back,r.now,'general','home')
  assert.equal(result.key,key)
  assert.equal(result.eta,migrationTime(a,home))
  assert.deepEqual([result.eta,migrationTime(a,home,'carrier')],[51,49])
  assert.equal(result.number,10)
  // Old saves keep the price they were charged. The historical clock,
  // even if longer or shorter than today's walk, is authoritative.
  order(back,'chooseMigrant','home',available(a.sim).find(b=>b.career.originKey===key).id)
  const old=back.trips.find(t=>t.kind==='move')
  old.duration=40
  const prior=reload(back),returned=()=>site(prior,'home').sim.ants.some(b=>b.career.originKey===key)
  play(prior,39)
  assert.equal(returned(),false)
  assert.ok(play(prior,2,returned))
})

test('West Bend changes the faster route, Upper Reach can punish chasing the first drop',()=>{
  const start=opening('bend')
  for(const delay of [40,80]){
    const w=launchGarden(start,delay)
    const short=bloom(w,6,'scout',2).report,cover=bloom(w,6,'carrier',2).report
    assert.equal(short.key,cover.key)
    if(delay===40){
      assert.deepEqual([short.eta,cover.eta],[53,42])
      assert.deepEqual([short.dew,cover.dew],[undefined,102])
      assert.ok(cover.lost<short.lost)
    }else{
      assert.deepEqual([short.eta,cover.eta],[34,38])
      assert.ok(short.guard<cover.guard&&short.dew<cover.dew&&short.secured<cover.secured)
    }
  }
  const w=launchGarden(opening('reach'),90)
  const short=bloom(w,6,'scout',2).report,cover=bloom(w,6,'carrier',2).report
  assert.deepEqual([short.eta,cover.eta],[24,29])
  assert.ok(short.dew<cover.dew&&short.lost<cover.lost)
  assert.equal(short.banked,false)
  assert.ok(cover.banked)
})
