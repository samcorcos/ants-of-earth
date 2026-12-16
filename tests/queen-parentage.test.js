import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {advance,campaign,site,visit,order,launch} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {load,dump} from '../src/save.js'
import {queenOrder,successors} from '../src/queens.js'
import {invitations} from '../src/kin-males.js'
import {founders,lineageOrder} from '../src/lineage.js'
import {familyHistory} from '../src/parentage.js'
import {founderLink,ancestryHTML} from '../src/ancestry.js'
import {bloodlineHTML} from '../src/expedition.js'
import {run} from './cultivar-run.js'

function restore(raw){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function save(w){
  const realm=structuredClone(w),n=site(realm),s=n.sim
  delete n.sim
  return dump({s,realm,muted:true,scents:true})
}
const rose=w=>ancestryHTML(w).split('class="founding-trace"')[1].split('</div>')[0]
const forecast=/Expected -4% · sampled -5%/

// A real Sierra Grove male, Willow Creek succession and subsequent flight.
// Use the existing Turning Point and advance to the first vacancy.
let saved
function family(){
  if(saved)return restore(saved)
  const w=restore(gunzipSync(readFileSync(new URL('../src/turns/rose.json.gz',import.meta.url))).toString())
  assert.ok(visit(w,'creek'))
  run(w,208)
  assert.equal(site(w,'garden').owner,'wild')
  order(w,'split','forest')
  const n=site(w),s=n.sim,d=site(w,'forest').sim
  const offer=invitations(w,n,successors(s)[2]).find(o=>o.donor.id==='forest')
  const before=[s.sugar,s.protein,d.protein]
  assert.match(queenOrder(w,offer.i),/Sierra Grove male · model generation 3/)
  assert.deepEqual([s.sugar,s.protein,d.protein],[before[0]-6,before[1]-2,before[2]-1])
  assert.equal(founders(s,'garden')[2].upkeep,-4)
  assert.match(launch(w,'garden',2),/Queen in flight/)
  run(w,36)
  assert.ok(visit(w,'garden'))
  saved=save(w)
  return restore(saved)
}

test('a paid replacement connects the flight forecast to the actual daughter after reload',()=>{
  const w=family(),n=site(w),s=n.sim
  const before=save(w)
  assert.deepEqual(s.lineage.history.map(h=>h.generation),[1,2,4])
  assert.deepEqual(familyHistory(w,s.lineage).map(h=>h.generation),[1,2,3,4])
  const familyPanel=bloodlineHTML(w).split('Family record ·')[1].split('</details>')[0]
  assert.match(familyPanel,/Model Gen 3 · Willow Creek · New queen · Sierra Grove male/)
  assert.match(familyPanel,/Queen 1111 \/ 0000 · sire 1011/)
  assert.match(familyPanel,/Model Gen 4<\/b> · Queen 1100 \/ 1011 · sire 1100/)
  assert.match(familyPanel,/Founding adult · Gen 4 · 1110 \/ 1100/)
  assert.match(rose(w),/Gen 3 · New queen · Sierra Grove male.*son 1011.*Gen 4 · Valley foragers/)
  assert.match(rose(w),forecast)
  assert.match(rose(w),/data-act="inspect:0">Inspect Worker 01 · -5% climate/)
  assert.match(founderLink(w,n),/-4% expected · -5% for her/)
  assert.equal(save(w),before)
})

test('after the parent falls only the recorded colony can explain the flight',()=>{
  const w=family(),n=site(w,'creek')
  const savedQueen=structuredClone(n.sim.lineage)
  n.sim.over=true
  advance(w,1/30)
  const old=w.ledger.find(r=>r.id===n.id&&r.ended!=null)
  assert.equal(old.lastLineage.generation,3)
  n.sim=createGame(932)
  n.sim.lineage=savedQueen
  n.sim.habitat=n.id
  n.owner='us'
  n.sim.lineage.successionLog[0].queen='Sun runners'
  assert.match(rose(w),/New queen · Sierra Grove male/)
  assert.match(rose(w),forecast)
  delete old.lastLineage
  assert.match(rose(w),/parent estimate unavailable/)
  assert.doesNotMatch(rose(w),/New queen|Inspect Worker/)
})

test('incomplete or ambiguous landing records cannot supply a missing forecast',()=>{
  for(const change of [
    ({l})=>delete l.successionLog,
    ({l})=>delete l.successionLog[0].climate,
    ({l,w})=>l.successionLog[0].time=w.time+1,
    ({r})=>r.lineage.history.at(-1).marker+=.01,
    ({r,w})=>w.ledger.push({...r,seed:r.seed+1}),
    ({w})=>w.ledger=w.ledger.filter(r=>r.id!=='creek')
  ]){
    const w=family()
    change({w,l:site(w,'creek').sim.lineage,r:w.ledger.find(r=>r.id==='creek')})
    assert.match(rose(w),/parent estimate unavailable/)
    assert.doesNotMatch(rose(w),/New queen|Inspect Worker/)
    assert.equal(founderLink(w,site(w)),'')
  }
})

test('a later parent queen cannot lend her genes to an earlier flight or to a visiting worker',()=>{
  const w=family(),s=site(w,'creek').sim
  assert.ok(visit(w,'creek'))
  s.stats.fed+=10
  s.sugar=26
  s.protein=8
  assert.match(queenOrder(w,'0'),/Sun runners · model generation 4/)
  assert.ok(visit(w,'garden'))
  const panel=bloodlineHTML(w).split('Family record ·')[1].split('</details>')[0]
  assert.match(panel,/Willow Creek · New queen · Sierra Grove male<span>Sierra Grove .*son 1011/)
  assert.doesNotMatch(panel,/Sun runners/)
  assert.match(rose(w),forecast)
  site(w).sim.ants[0].visiting=true
  assert.doesNotMatch(rose(w),/Inspect Worker/)
  assert.match(rose(w),forecast)
})

test('the founding nest can pass down a succession and a later projection in order',()=>{
  const w=campaign(createGame()),s=site(w).sim
  for(let i=1;i<6;i++)worker(s)
  Object.assign(s,{sugar:32,protein:8,rooms:1,capacity:7})
  s.stats.fed=10
  assert.match(queenOrder(w,'1'),/Canopy walkers/)
  assert.match(lineageOrder(s,'era'),/Projection/)
  assert.match(launch(w,'garden',2),/Queen in flight/)
  run(w,36)
  assert.ok(visit(w,'garden'))
  const history=familyHistory(w,site(w).sim.lineage)
  assert.deepEqual(history.map(h=>h.generation),[1,251,252])
  assert.equal(history[0].queen,'Canopy walkers')
  assert.match(rose(w),/Expected .*sampled/)
})
