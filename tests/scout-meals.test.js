import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dump} from '../src/save.js'
import {command} from '../src/sim.js'
import {site} from '../src/campaign.js'
import {openingOrder,scoutGoal} from '../src/opening.js'
import {teachMeals} from '../src/meal-lesson.js'
import {lessonData,swapAndServe,toTime} from './meal-school.js'
import {compare} from './scout-meals.js'

const ask=s=>scoutGoal(s,s.ants[0])
const pick=(s,key)=>openingOrder(s,key.slice(8),command)

test('only a paid fruit return and a still active meal lesson free the teacher for this scout',()=>{
  const d=lessonData(swapAndServe(42)),{s,realm}=d,a=s.ants[0],n=site(realm)
  assert.ok(!ask(s))
  toTime(d,()=>ask(s)?.[2].startsWith('opening:early-'))
  const [_,description,key]=ask(s)
  assert.match(description,/give up the fruit/)
  assert.ok(description.length<=140)
  const sugar=s.sugar
  s.sugar=3
  assert.ok(!ask(s))
  assert.match(pick(s,key),/changed/)
  s.sugar=sugar
  teachMeals(s,n,'teachMeals:1:off')
  assert.ok(!ask(s))
  assert.match(pick(s,key),/changed/)
  assert.equal(a.haul.source,0)
  teachMeals(s,n,'teachMeals:1:on')
  toTime(d,()=>a.load==='sugar')
  const path=structuredClone(a.path)
  assert.match(pick(s,key),/unload first/)
  assert.deepEqual(a.path,path)
  assert.equal(a.load,'sugar')
  assert.ok(!a.haul)
  assert.equal(a.role,'scout')
  assert.doesNotMatch(ask(s)[1],/fruit run/)
  delete n.sim
  const copy=lessonData(dump({s,realm}),false)
  assert.ok(copy.s.opening.active)
  assert.equal(copy.s.firstTrip.meals,true)
  assert.equal(copy.s.ants[0].load,'sugar')
  teachMeals(copy.s,site(copy.realm),'teachMeals:1:off')
  assert.match(ask(copy.s)[1],/haul protein/)
  copy.s.foods[1].amount=0
  assert.match(ask(copy.s)[1],/no longer clear/)
})

test('the extra scout keeps the nursery visit while trading stock for discoveries',()=>{
  const raw=swapAndServe()
  const stay=compare(raw,'stay'),search=compare(raw,'finish'),take=compare(raw,'claim')
  assert.ok(search.found.length>stay.found.length)
  assert.ok(search.birth[0]<stay.birth[0])
  assert.ok(search.birth[0]<take.birth[0])
  assert.ok(search.found.length>take.found.length)
  assert.ok(take.claim[0]<120)
  for(const r of [search,take]){
    assert.ok(r.served)
    assert.equal(r.delivery,stay.delivery)
    assert.equal(r.served,stay.served)
    assert.equal(r.empty,undefined)
  }
})
