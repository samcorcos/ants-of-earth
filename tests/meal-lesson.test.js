import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {dump,load} from '../src/save.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {mealProof,mealLesson,teachMeals} from '../src/meal-lesson.js'
import {firstTripHTML} from '../src/first-trip.js'
import {handoffMessage} from '../src/handoff.js'
import {setMealStops,routeReport} from '../src/haul.js'
import {lessonData,result,swapAndServe,toTime} from './meal-school.js'

const raw=gunzipSync(readFileSync(new URL('fixtures/saves/meal-school-v7.json.gz',import.meta.url))).toString()
const pupil=s=>s.ants.find(a=>a.number===2&&!a.rival)
function reload(d){
  delete site(d.realm).sim
  return lessonData(dump({s:d.s,realm:d.realm}),false)
}

test('show the real lesson only after an exact Moth return followed by nursing',()=>{
  const {s,realm}=lessonData(raw,false),a=s.ants[0],n=site(realm)
  const r=mealProof(s,n)
  assert.ok(r&&r.name==='Moth')
  assert.match(firstTripHTML(s,n),/Teach nursery stop · ~13s/)
  const key=mealLesson(s,n,a)[2]
  assert.match(teachMeals(s,n,key),/will feed/)
  assert.equal(mealLesson(s,n,a),undefined)
  assert.doesNotMatch(firstTripHTML(s,n),/You handle feeding/)
  assert.match(firstTripHTML(s,n),/Skip nursery stops/)
  assert.match(teachMeals(s,n,'teachMeals:1:off'),/keep hauling/)
  const note=s.brood[1].nurses[0].trip
  for(const mutate of [()=>note.end+=.01,()=>r.worker=2,()=>r.fate='Lost',()=>r.source.x++,()=>r.seed++,()=>r.fromCache=true,()=>s.foods[1].fell=r.end+1]){
    const old=structuredClone({note,r})
    mutate()
    assert.ok(!mealProof(s,n))
    assert.match(teachMeals(s,n,key),/changed/)
    assert.equal(s.firstTrip.meals,undefined)
    Object.assign(note,old.note)
    delete r.fromCache
    Object.assign(r,old.r)
  }
})

test('the pupil has to bring a real load home and walk to the nursery. A save during the stop preserves the receipt',()=>{
  let d=reload(lessonData(raw))
  assert.equal(d.s.firstTrip.meals,true)
  toTime(d,s=>pupil(s)?.load)
  assert.ok(pupil(d.s).haul.feedOnce)
  assert.equal(d.s.protein,0)
  d=reload(d)
  toTime(d,s=>pupil(s).career.delivered===1)
  assert.equal(d.s.protein,1)
  assert.equal(d.s.stats.fed,1)
  const b=pupil(d.s)
  assert.equal(b.job,'feed')
  assert.ok(b.haul.nurseTrip)
  assert.match(handoffMessage(d.s,b,{}),/feeding/)
  d=reload(d)
  toTime(d,s=>pupil(s).career.fed)
  assert.equal(d.s.protein,0)
  assert.equal(d.s.stats.fed,2)
  const record=d.s.brood.flatMap(b=>b.nurses??[]).find(n=>n.number===2)
  assert.equal(record.trip.end,b.haul.nurseTrip.end)
  assert.equal(pupil(d.s).haul.meals,true)
  toTime(d,s=>pupil(s).load)
  assert.equal(pupil(d.s).source,1)
  assert.equal(d.s.stats.fed,2)
})

test('follow and skip one pickup, pause future stops or take control without crediting a meal',()=>{
  const d=lessonData(raw)
  toTime(d,s=>pupil(s)?.load)
  const s=d.s,b=pupil(s)
  command(s,{type:'follow',id:b.id})
  command(s,{type:'feed',resume:true})
  assert.equal(b.haul.feedOnce,undefined)
  assert.equal(b.haul.meals,true)
  assert.match(routeReport(s),/Just haul/)
  assert.match(setMealStops(s,b.id,false),/just haul/)
  assert.match(routeReport(s),/Check brood/)
  assert.match(setMealStops(s,b.id,false),/changed/)
  assert.match(setMealStops(s,b.id,true),/next pickup/)
  assert.equal(b.haul.feedOnce,undefined)
  toTime(d,s=>b.career.delivered===1)
  assert.equal(b.career.fed,0)
  toTime(d,s=>b.load)
  assert.ok(b.haul.feedOnce)
  command(s,{type:'switch',id:b.id})
  assert.equal(b.haul,undefined)
  assert.match(setMealStops(s,b.id,false),/changed/)
  assert.equal(b.load,'protein')
})

test('a real tradeoff at the same clock, and no second meal when a sister already served it',()=>{
  const same=swapAndServe(42)
  const plain=result(same,'store'),nurse=result(same,'serve')
  assert.equal(plain.receipts[0],nurse.receipts[0])
  assert.ok(plain.four-nurse.four>20)
  assert.ok(nurse.last-plain.last>13)
  const full=swapAndServe(73)
  const skip=result(full,'store',300),check=result(full,'serve',300)
  assert.ok(check.meal2<check.receipts[0])
  assert.deepEqual(check,{...skip,policy:'serve'})
})

test('legacy route assignments give no consent to feed and malformed orders cannot load',()=>{
  const prior=JSON.parse(raw)
  prior.s.firstTrip.meals=true
  prior.s.ants[0].haul.meals=true
  const {s}=load(JSON.stringify(prior))
  assert.equal(s.firstTrip.meals,undefined)
  assert.equal(s.ants[0].haul.meals,undefined)
  for(const corrupt of [
    s=>{s.firstTrip.meals='yes'},
    s=>{s.firstTrip.meals=true; delete s.firstTrip.repeat},
    s=>{s.firstTrip.meals=true; s.firstTrip.source=0},
    s=>{s.ants[0].haul.meals=true},
    s=>{s.ants[0].haul={source:1,loads:0,meals:1}},
    s=>{s.ants[0].haul={source:1,loads:0,meals:true}; s.ants[0].auto=false}
  ]){
    const d=load(raw)
    corrupt(d.s)
    assert.throws(()=>load(dump(d)),/Incomplete/)
  }
})
