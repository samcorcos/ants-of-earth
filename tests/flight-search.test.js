import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,launch} from '../src/campaign.js'
import {worker,createGame} from '../src/sim.js'
import {flightForecast} from '../src/kin-flight.js'
import {searchOrder,searchHTML} from '../src/search.js'
import {mateHTML,chooseSire} from '../src/mate-choice.js'
import {familyHTML} from '../src/descent.js'

function flight(seed=42){
  const s=createGame(seed),w=campaign(s),a=site(w),dest=site(w,'garden')
  for(let i=1;i<6;i++)worker(s)
  Object.assign(s,{sugar:24,protein:8})
  w.unlocked=true
  a.intent={to:dest.id,at:45}
  return {w,s,read:()=>flightForecast(w,a,dest)}
}

test('the sire choice explains the free, local alternative and what a queen can pass on',()=>{
  const {s}=flight()
  for(const offer of [mateHTML(s,2),familyHTML(s)]){
    assert.match(offer,/Orders → Search.*one nest for free/)
    assert.match(offer,/Later queens can pass it on/)
  }
  const rose=createGame()
  campaign(rose)
  worker(rose)
  worker(rose)
  assert.equal(searchHTML(rose),'')
  worker(rose)
  assert.match(searchHTML(rose),/search:fan/)
})

test('local orders and a paid flight forecast follow the actual departing family',()=>{
  const labels={classic:'Roam',fan:'Fan out',return:'Retrace'}
  const offers=new Set()
  for(const seed of [42,16,91])for(const mode of ['fan','return','adapt'])for(const investment of ['none','scout','light']){
    const {w,s,read}=flight(seed)
    assert.doesNotMatch(read(),/would inherit/)
    searchOrder(s,mode)
    assert.match(read(),/would inherit Roam/)
    if(investment!=='none')assert.match(chooseSire(s,investment,2),/funded/)
    const before=structuredClone(w),offer=read()
    assert.deepEqual(w,before)
    assert.match(launch(w,'garden',1),/Queen in flight/)
    const inherited=w.trips[0].lineage.search||'classic'
    assert.ok(offer.includes('would inherit '+labels[inherited]))
    if(inherited!==mode)assert.ok(offer.includes((labels[mode]||'Adapt')+' stays at this nest'))
    assert.equal(s.protein,investment==='none'?6:4)
    offers.add(inherited)
  }
  assert.equal(offers.size,3)
})

test('a closed mating pool and changed family are re-evaluated before departure',()=>{
  const {w,s,read}=flight()
  s.lineage.search='fan'
  searchOrder(s,'classic')
  assert.match(read(),/would inherit Fan out.*Roam stays at this nest/)
  chooseSire(s,'scout',2)
  assert.doesNotMatch(read(),/would inherit Fan out/)
  s.lineage.corridor=false
  assert.match(read(),/would inherit Fan out/)
  assert.match(launch(w,'garden',1),/Queen in flight/)
  assert.equal(w.trips[0].lineage.search,'fan')
})
