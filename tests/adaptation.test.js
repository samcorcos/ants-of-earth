import {test} from 'node:test'
import assert from 'node:assert/strict'
import {adaptationProof,adaptationAdvice,adapted,recordCohort} from '../src/adaptation.js'
import {campaign,site,mission} from '../src/campaign.js'
import {createGame,step,worker} from '../src/sim.js'
import {inherit,founders,lineageOrder} from '../src/lineage.js'
import {queenOrder} from '../src/queens.js'
import {relocate,settle} from '../src/migration.js'

function pair(){
  const w=campaign(createGame(73))
  for(const id of ['garden','house']){
    const n=site(w,id),s=createGame(73)
    n.sim=s
    n.owner='us'
    s.habitat=id
    s.lineage=inherit(site(w).sim.lineage,id,id==='garden'?'shade':'sun',73)
    for(let i=0;i<5;i++)worker(s)
    s.sugar=40
    s.protein=12
    s.stats.fed=10
  }
  w.active='house'
  return [w,site(w).sim,site(w,'garden')]
}
test('one locally selected generation must emerge before a wet and dry pair can qualify',()=>{
  const [w,s,garden]=pair()
  lineageOrder(s,'dune')
  lineageOrder(s,'era')
  assert.ok(!adapted(w))
  assert.match(adaptationAdvice(w),/lower family upkeep/)
  const b=s.brood.find(b=>b.stage==='pupa')
  b.progress=.99999
  step(s)
  assert.equal(s.lineage.cohort,undefined)
  assert.ok(!adapted(w))
  assert.equal(s.ants.find(a=>a.number===7).career.inherited.generation,1)
  // This pupa comes from a newly laid egg.
  s.brood.push({stage:'pupa',progress:.99999})
  s.pupae++
  step(s)
  assert.equal(s.lineage.cohort.number,8)
  assert.ok(adapted(w))
  assert.equal(mission(w)[6][2],true)
  assert.deepEqual(adaptationProof(w).branches.map(b=>b.side),['dry','wet'])
  garden.owner='kin'
  assert.ok(adapted(w))
  garden.owner='red'
  assert.ok(!adapted(w))
  garden.owner='us'
  garden.sim.sugar=0
  assert.ok(!adapted(w))
  garden.sim.sugar=1
  garden.sim.lineage.genes.climate=.5
  assert.ok(!adapted(w))
  garden.sim.lineage.genes.climate=-.5
  garden.sim.ants.filter(a=>!a.rival).slice(0,3).forEach(a=>a.visiting=true)
  assert.ok(!adapted(w))
})

test('a projection cannot turn eggs laid before succession into adaptation proof',()=>{
  const [w,s]=pair()
  queenOrder(w,'0')
  assert.equal(s.lineage.generation,2)
  assert.ok(s.brood.every(b=>b.natal))
  const copy=JSON.parse(JSON.stringify(s))
  copy.brood.find(b=>b.stage==='pupa').progress=.99999
  step(copy)
  assert.equal(copy.ants.find(a=>a.number===7).career.inherited.generation,1)
  assert.equal(copy.lineage.cohort,undefined)
  recordCohort(copy,{}, {number:8})
  assert.equal(copy.lineage.cohort.generation,2)
  const brood=structuredClone(s.brood)
  lineageOrder(s,'dune')
  lineageOrder(s,'era')
  assert.deepEqual(s.brood,brood)
  const resumed=JSON.parse(JSON.stringify(s))
  resumed.brood.find(b=>b.stage==='pupa').progress=.99999
  step(resumed)
  const prior=resumed.ants.find(a=>a.number===7)
  assert.equal(prior.career.inherited.generation,1)
  assert.deepEqual(prior.career.frame,copy.ants.find(a=>a.number===7).career.frame)
  assert.equal(resumed.lineage.cohort,undefined)
  resumed.brood.push({stage:'pupa',progress:.99999})
  resumed.pupae++
  step(resumed)
  assert.equal(resumed.lineage.cohort.generation,252)
  assert.equal(resumed.lineage.cohort.number,8)
})

test('an inherited era alone cannot count as local selection',()=>{
  const [,s]=pair()
  lineageOrder(s,'era')
  const child=inherit(s.lineage,'desert','sun',542)
  assert.equal(child.eras,1)
  recordCohort({lineage:child},{},{number:2})
  assert.equal(child.cohort,undefined)
})

test('a traveling daughter cannot stand in for a resident, but another daughter can',()=>{
  const [w,s,garden]=pair()
  const home=site(w)
  lineageOrder(s,'dune')
  lineageOrder(s,'era')
  const daughter=worker(s)
  recordCohort(s,{},daughter)
  assert.equal(adaptationProof(w).branches[0].family.number,daughter.number)
  const trip=relocate(home,garden,1,daughter.id)
  assert.ok(trip)
  assert.ok(!adapted(w))
  settle(home,garden,{...trip,duration:40})
  assert.ok(!adapted(w))
  const next=worker(s)
  recordCohort(s,{},next)
  assert.equal(adaptationProof(w).branches[0].family.number,next.number)
  const restored=JSON.parse(JSON.stringify(w))
  assert.equal(adaptationProof(restored).branches[0].family.number,next.number)
})

test('a projected family cannot hide a climate penalty among its current sisters',()=>{
  const [w,s]=pair()
  s.lineage.genes.climate=-.4
  lineageOrder(s,'close')
  lineageOrder(s,'dune')
  lineageOrder(s,'era')
  const daughter=worker(s)
  recordCohort(s,{},daughter)
  assert.ok(s.lineage.genes.climate>0)
  assert.ok(!adapted(w))
  assert.match(adaptationAdvice(w),/resident upkeep/)
  const older=s.ants.filter(a=>a.career?.inherited)
  s.ants=s.ants.filter(a=>!older.includes(a))
  for(let i=0;i<3;i++)worker(s)
  assert.ok(adapted(w))
})

test('closing the corridor limits founding flights as well as succession',()=>{
  const [,s]=pair()
  const l=s.lineage
  l.genes.climate=0
  lineageOrder(s,'close')
  assert.ok(founders(s,'desert').every(f=>f.name.startsWith('Local')&&Math.abs(f.upkeep)<=2))
  for(let i=0;i<200;i++)for(const choice of ['sun','shade','mixed']){
    const child=inherit(l,'desert',choice,i)
    assert.ok(Math.abs(child.genes.climate)<=.07)
    assert.ok(child.family.local)
  }
  lineageOrder(s,'open')
  assert.ok(inherit(l,'desert','sun',73).genes.climate>.35)
  assert.ok(inherit(l,'desert','shade',73).genes.climate<-.35)
})
