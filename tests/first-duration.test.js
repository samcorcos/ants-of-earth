import assert from 'node:assert/strict'
import test from 'node:test'
import {site} from '../src/campaign.js'
import {firstDuration} from '../src/first-duration.js'
import {chooseTrip} from '../src/first-trip.js'
import {opened} from './east-peach-run.js'
import {begin,restore} from './peach-pass-run.js'
import {play} from './shoreline-run.js'

test('from main to east or marked both ways, Worker 02 pays her own first walk',()=>{
  for(const window of ['north','canal']){
    const initial=opened(window),times=[]
    for(const way of ['east','direct','rim']){
      const w=restore(begin(initial,way,'once').w),s=site(w).sim,f=s.foods[0]
      const emerge=Math.ceil((1-s.brood.find(b=>b.stage==='pupa').progress)*240)
      const before=JSON.stringify(w)
      const estimate=firstDuration(s,f,emerge)
      assert.equal(JSON.stringify(w),before)
      times.push(estimate)
      if(way==='east'){
        for(const change of [{amount:0},{seen:false},{taught:false},{fades:s.time+1},{alarm:s.time+1}])
          assert.equal(firstDuration(s,{...f,...change},emerge),undefined)
        for(const change of [{mode:'natoma'},{shaft:undefined},{ants:[{task:'shaft'}]}])
          assert.equal(firstDuration({...s,...change},f,emerge),undefined)
      }
      chooseTrip(s,0)
      assert.ok(play(w,35,()=>s.issued===2))
      const b=s.ants.find(a=>!a.rival&&a.number===2),born=s.time
      assert.equal(b.source,0)
      assert.ok(play(w,20,()=>b.load))
      assert.equal(b.path.at(-1).x,way==='east'?s.shaft.x:s.home.x)
      assert.ok(play(w,35,()=>b.career.delivered))
      assert.ok(Math.abs(s.time-born-estimate)<.6,window+' '+way+' '+estimate+' vs '+(s.time-born))
    }
    assert.ok(times[0]<times[1]&&times[1]<times[2])
  }
})
