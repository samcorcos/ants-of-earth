import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {flightClock,firstRace} from '../src/flight-window.js'
import {expeditionHTML} from '../src/expedition.js'
import {timeLeft,launchWindow} from '../src/trip-time.js'
import {step} from '../src/sim.js'
import {advance,site,launch} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {load} from '../src/save.js'
import {unlocks} from '../src/unlocks.js'

const raw=gunzipSync(readFileSync(new URL('./fixtures/saves/pantry-race-v6.json.gz',import.meta.url))).toString()
function restore(){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function play(w,frames){
  for(let i=0;i<frames;i++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
const view=w=>unlocks(site(w).sim,w)
const notice=w=>firstRace(w,view(w))

test('the first queen window agrees with the atlas at the saved frame and one tick before departure',()=>{
  const w=restore()
  assert.equal(site(w,'garden').owner,'red')
  const offer=notice(w)
  assert.equal(offer.id,'house')
  assert.equal(offer.seconds,7)
  assert.equal(timeLeft(offer.t),42)
  assert.equal(launchWindow(offer.t,35),7)
  assert.match(offer.title,/Pantry Lane.*42s/)
  assert.match(offer.body,/under 7s.*29 sugar/)
  const atlas=()=>expeditionHTML(w,'house','',0)
  assert.match(atlas(),/Red lands in 42s\. Launch in under 7s/)
  assert.match(atlas(),/Pantry Lane · 42s<progress/)
  play(w,209)
  assert.equal(notice(w).seconds,1)
  assert.match(atlas(),/Red lands in 36s\. Launch in under 1s/)
  play(w,1)
  assert.equal(notice(w).ready,false)
  assert.match(notice(w).body,/Too late/)
  assert.match(atlas(),/Red lands in 35s.*too late/)
  play(w,150)
  assert.equal(notice(w),undefined)
})

test('winning the last tick before the cutoff costs the full investment, as does losing the tie',()=>{
  for(const [frames,result] of [[209,'us'],[210,'red'],[211,'red']]){
    const w=restore(),s=site(w).sim
    play(w,frames)
    const sugar=s.sugar,protein=s.protein
    assert.equal(notice(w).ready,result==='us')
    launch(w,'house',0)
    assert.equal(s.sugar,sugar-10)
    assert.equal(s.protein,protein-2)
    assert.equal(notice(w),undefined)
    play(w,36*30)
    assert.equal(site(w,'house').owner,result,'launch after '+frames+' ticks')
    if(result==='us')assert.ok(site(w,'house').sim.ants.some(a=>!a.rival))
  }
})

test('only a playable visible first race gets a temporary slowdown, X overrides this flight only',()=>{
  const w=restore(),s=site(w).sim,clock=flightClock()
  const update=(visible=true,paused=false)=>clock.update(w,view(w),4,visible,paused)
  const snapshot=structuredClone(w)
  assert.equal(firstRace(w,{atlas:false}),undefined)
  assert.equal(update(false),null)
  assert.equal(clock.pace(4),4)
  assert.equal(update(true,true).slow,false)
  assert.equal(update().slow,true)
  assert.match(update().title,/X resumes 4×/)
  assert.equal(clock.destination,'house')
  assert.equal(clock.pace(4),1)
  assert.equal(clock.resume(),true)
  assert.equal(update().slow,false)
  assert.equal(clock.pace(4),4)
  assert.equal(clock.resume(),false)
  assert.deepEqual(w,snapshot)
  s.sugar=0
  assert.match(update().body,/Gather 10 sugar/)
  assert.equal(flightClock().update(w,view(w),4,true).slow,false)
  w.trips[0].from='forest'
  assert.equal(firstRace(w,{atlas:true,network:false}),undefined)
  assert.ok(firstRace(w,{atlas:true,network:true}))
  w.achieved.flight=true
  assert.equal(update(),null)
})
