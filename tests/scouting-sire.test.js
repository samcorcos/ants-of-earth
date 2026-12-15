import {test} from 'node:test'
import assert from 'node:assert/strict'
import {campaign,launch,site} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {load,dump} from '../src/save.js'
import {chooseSire,mateHTML,preview} from '../src/mate-choice.js'
import {scoutOffer,familyHTML} from '../src/descent.js'
import {lineageOrder,inherit} from '../src/lineage.js'
import {searchOrder,searchTarget} from '../src/search.js'

function parent(seed=42){
  const s=createGame(seed)
  for(let i=0;i<5;i++)worker(s)
  s.sugar=16
  s.protein=4
  return campaign(s)
}

test('The offer is a fixed alternative for one queen. No change to ground, queen, size or climate draws.',()=>{
  const offers=new Set()
  for(const seed of [42,16,91,76]){
    const w=parent(seed),s=site(w).sim
    const original=structuredClone(w)
    assert.deepEqual(preview(s,'scout'),preview(s,'single'))
    const before=scoutOffer(s)
    assert.ok(mateHTML(s,2).includes(before.label))
    assert.ok(familyHTML(s).includes(before.label))
    assert.deepEqual(w,original)
    chooseSire(s,'scout',2)
    chooseSire(s,'strong',2)
    lineageOrder(s,'mate-scout')
    assert.equal(s.protein,2)
    assert.deepEqual(scoutOffer(s),before)
    launch(w,'house',0)
    launch(original,'house',0)
    const [flight,control]=[w,original].map(r=>r.trips[0])
    assert.equal(flight.seed,control.seed)
    assert.equal(site(w,'house').groundSeed,site(original,'house').groundSeed)
    const child=flight.lineage,free=control.lineage
    assert.equal(child.family.choice,'scout')
    assert.deepEqual(child.family.queen,free.family.queen)
    assert.deepEqual(child.family.sires,free.family.sires)
    assert.deepEqual(child.genes,free.genes)
    assert.equal(before.label,child.search==='fan'?'Roam → Fan out':'Roam → Retrace')
    assert.equal(inherit(child,'garden','mixed',seed).search,child.search)
    offers.add(child.search)
  }
  assert.deepEqual(offers,new Set(['fan','return']))
})

test('A paid reservation survives loading. Closing the population cannot introduce an outside tendency.',()=>{
  const w=parent(),s=site(w).sim
  chooseSire(s,'scout',2)
  delete site(w).sim
  const save=load(dump({s,realm:w}))
  const r=save.realm,l=save.s.lineage
  site(r).sim=save.s
  assert.equal(l.investment,'scout')
  assert.deepEqual(scoutOffer(save.s),scoutOffer(s))
  l.corridor=false
  assert.ok(scoutOffer(save.s).closed)
  launch(r,'garden',1)
  assert.equal(r.trips[0].lineage.search,undefined)
  assert.equal(r.trips[0].lineage.family.choice,'single')
  const isolated=site(parent()).sim
  isolated.lineage.speciated=true
  assert.match(chooseSire(isolated,'scout',2),/Isolated/)
  assert.equal(isolated.protein,4)
  assert.equal(isolated.lineage.investment,undefined)
})

test('An inherited tendency is overridden by orders and carries no memory of patches',()=>{
  const w=parent(),s=site(w).sim
  s.searchBook={sugar:{0:{strength:6,at:s.time}},protein:{}}
  chooseSire(s,'scout',2)
  launch(w,'house',0)
  const next=createGame(w.trips[0].seed)
  next.lineage=w.trips[0].lineage
  assert.equal(next.searchBook,undefined)
  assert.equal(next.lineage.searchBook,undefined)
  const a=next.ants[0]
  a.auto=true
  const target=searchTarget(next,a)
  assert.ok(target)
  searchOrder(next,'classic')
  assert.equal(searchTarget(next,a),undefined)
  searchOrder(next,'inherit')
  assert.deepEqual(searchTarget(next,a),target)
})

test('closing the corridor returns an unused scouting reservation exactly once',()=>{
  const s=site(parent()).sim
  chooseSire(s,'strong',2)
  chooseSire(s,'scout',2)
  assert.equal(s.protein,2)
  assert.match(lineageOrder(s,'close'),/2 protein returned/)
  assert.equal(s.lineage.investment,undefined)
  lineageOrder(s,'close')
  assert.equal(s.protein,4)
  lineageOrder(s,'open')
  chooseSire(s,'strong',2)
  lineageOrder(s,'close')
  assert.equal(s.protein,2)
  assert.equal(s.lineage.investment,'strong')
})
