import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {order,site,visit} from '../src/campaign.js'
import {expeditionHTML} from '../src/expedition.js'
import {muster} from '../src/foray.js'
import {raidSchedule,travelProgress} from '../src/raids.js'

// Recreate a public raid warning while six Pantry workers are carrying.
function warning(){
  const {s,realm:w}=JSON.parse(gunzipSync(readFileSync(new URL('../src/turns/crop.json.gz',import.meta.url))))
  site(w).sim=s
  Object.assign(s.ants.find(a=>!a.rival&&a.number===3),{task:'idle',cooldown:0})
  assert.equal(muster(site(w)).power,4)
  const home=site(w,'home'),red=site(w,'garden')
  w.trips.push({kind:'theft',from:red.id,to:home.id,field:true,start:w.time,duration:45,progress:0,
    destSeed:home.sim.seed,redSeed:red.redNest.seed})
  return w
}
const atlas=(w,network=true)=>expeditionHTML(w,'garden','',['',''],false,{network})
const check=/Check Oak Hollow for 3 free workers on Auto\. 2 new posts and a party cost 13 sugar\. Launch in under 3s to keep Red out\./

test('The remote budget uses only public counts, even when no worker can leave',()=>{
  const w=warning(),home=site(w,'home')
  assert.equal(muster(home).party.length,3)
  const before=atlas(w)
  assert.match(before,/Contest · 4 vs 5 · 5 sugar/)
  assert.match(before,check)
  for(const a of home.sim.ants)if(!a.rival){a.load='sugar';a.task='home'}
  assert.equal(muster(home).party.length,0)
  assert.equal(atlas(w),before)
  assert.equal(visit(w,'home'),true)
  assert.match(atlas(w),/Wait for a healthy free worker on Auto/)
  assert.doesNotMatch(atlas(w),/new posts and a party/)
})
test('A visit prices the local party and verifies its real launch',()=>{
  const w=warning(),home=site(w,'home')
  const sugar=home.sim.sugar
  visit(w,'home')
  assert.match(atlas(w),/2 new posts and a party cost 13 sugar/)
  order(w,'defend','home')
  assert.match(atlas(w),/1 new post and a party cost 9 sugar/)
  order(w,'defend','home')
  assert.match(atlas(w),/keep Red out of Oak Hollow\. At most 3s to launch/)
  assert.match(order(w,'raid','garden'),/strength 5/)
  assert.equal(home.sim.sugar,sugar-13)
  assert.equal(w.trips.at(-1).party.length,3)
  assert.match(atlas(w),/Party still away/)
})
test('A tie below five can fail if Red repairs, but the raid clock takes priority',()=>{
  const w=warning(),red=site(w,'garden'),s=red.redNest
  const cue=/A repair before arrival could stop this party/
  red.defense=4
  assert.match(atlas(w),/Contest · 4 vs 4 · 5 sugar/)
  assert.match(atlas(w),/At most 3s to launch/)
  assert.doesNotMatch(atlas(w),cue)
  w.trips.pop()
  assert.match(atlas(w),cue)
  // A different private schedule must not change the public cue.
  s.tick+=900
  assert.match(atlas(w),cue)
  s.quiet=s.time+23
  assert.doesNotMatch(atlas(w),cue)
  s.quiet=s.time
  s.ants.length=2
  assert.doesNotMatch(atlas(w),cue)
})
test('Do not recommend unaffordable, impossible, hidden or late counters',()=>{
  const w=warning(),home=site(w,'home'),raid=w.trips.at(-1)
  assert.doesNotMatch(atlas(w,false),check)
  home.sim.sugar=12
  assert.doesNotMatch(atlas(w),/Check Oak Hollow/)
  home.sim.sugar=13
  assert.match(atlas(w),check)
  raid.progress=3/45
  assert.match(atlas(w),/Launch in under 20s to prevent theft/)
  raid.progress=23/45
  assert.doesNotMatch(atlas(w),/Check Oak Hollow/)
  raid.progress=0
  w.trips.push({kind:'raid',from:'home',to:'garden',progress:0,duration:22})
  assert.doesNotMatch(atlas(w),/Check Oak Hollow/)
  w.trips.pop()
  const ants=home.sim.ants
  home.sim.ants=ants.filter(a=>!a.rival).slice(0,3)
  assert.doesNotMatch(atlas(w),/Check Oak Hollow/)
  home.sim.ants=ants
  assert.match(atlas(w),check)
  raid.redSeed++
  assert.doesNotMatch(atlas(w),/Check Oak Hollow/)
  w.trips.pop()
  assert.doesNotMatch(atlas(w),/Check Oak Hollow/)
})

test('The heat watch uses the workers actually leaving, not all places in the party',()=>{
  const {s,realm:w}=JSON.parse(gunzipSync(readFileSync(new URL('../src/turns/heat.json.gz',import.meta.url))))
  const home=site(w)
  home.sim=s
  const {party,cap}=muster(home)
  assert.equal(cap,3)
  assert.equal(party.length,3)
  assert.match(atlas(w),/Contest · 3 vs 4 · 5 sugar · Heat risk/)
  assert.match(atlas(w),/7 workers \(need 8\) · 2 sugar \(need 3\)/)
  s.sugar=20
  assert.match(atlas(w),/7 workers \(need 8\) · 15 sugar \(need 3\)/)
  for(const a of s.ants)if(!a.rival&&!party.slice(0,2).includes(a))a.load='sugar'
  assert.equal(muster(home).party.length,2)
  assert.doesNotMatch(atlas(w),/Heat risk|Heat watch after launch/)
  s.sugar=7
  assert.match(atlas(w),/8 workers \(need 8\) · 2 sugar \(need 3\)/)
  s.sugar=4
  assert.match(atlas(w),/Need five sugar/)
  assert.doesNotMatch(atlas(w),/Heat risk|Heat watch after launch/)
})

test('A committed party replaces the duplicate budget even after switching sites',()=>{
  for(const extra of [false,true]){
    const w=warning()
    if(extra)Object.assign(site(w).sim.ants.find(a=>!a.rival&&a.number===2),{task:'idle',load:null,cooldown:0})
    const power=extra?5:4
    assert.equal(muster(site(w)).power,power)
    order(w,'raid','garden')
    const sent=w.trips.at(-1)
    assert.equal(sent.kind,'raid')
    for(const id of ['house','home']){
      assert.equal(visit(w,id),true)
      assert.ok(atlas(w).includes('Pantry Lane sent a party · strength '+power+' · arrives in 22s'))
      assert.doesNotMatch(atlas(w),/Check Oak Hollow|new posts and a party/)
    }
    assert.equal(atlas(w).includes('launch support'),!extra)
    sent.progress=1
    assert.doesNotMatch(atlas(w),/Pantry Lane sent a party · strength/)
    assert.match(atlas(w),/2 new posts and a party cost 13 sugar/)
  }
})

test('Expired and canceled thefts lose their Atlas warning without deleting the trip',()=>{
  const w=warning(),raid=w.trips.at(-1)
  assert.match(atlas(w),/Red raid → Oak Hollow/)
  raid.progress=1
  assert.doesNotMatch(atlas(w),/Red raid → Oak Hollow|Check Oak Hollow/)
  raid.progress=0
  raid.redSeed++
  assert.doesNotMatch(atlas(w),/Red raid → Oak Hollow|Check Oak Hollow/)
  assert.equal(w.trips.at(-1),raid)
})

test('The route reaches the yard twenty seconds before the theft check',()=>{
  const w=warning(),raid=w.trips.at(-1)
  assert.match(atlas(w),/Red raid → Oak Hollow · entry 25s · theft 45s/)
  assert.equal(raidSchedule(w,raid).tag,'Red raid in 25s')
  raid.progress=12.5/45
  assert.equal(travelProgress(raid),.5)
  assert.match(atlas(w),/entry 13s · theft 33s/)
  raid.progress=25/45
  assert.equal(travelProgress(raid),1)
  assert.equal(raidSchedule(w,raid).tag,'Red in yard')
  assert.match(atlas(w),/in yard · theft 20s/)
  raid.progress=30/45
  assert.equal(travelProgress(raid),1)
  assert.match(atlas(w),/in yard · theft 15s/)
  delete raid.field
  assert.equal(travelProgress(raid),raid.progress)
  assert.match(atlas(w),/Red raid → Oak Hollow · theft 15s/)
})
