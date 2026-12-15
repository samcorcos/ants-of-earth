import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {createLineage,inherit,lineageHTML,lineageOrder} from '../src/lineage.js'
import {recruitOrder,sampleTrails,recruitSense} from '../src/recruit.js'
import {biasOf} from '../src/worker-traits.js'
import {queenOrder} from '../src/queens.js'
import {broodOdds} from '../src/descent.js'
import {inspectorHTML} from '../src/roles.js'

test('a projected climate cannot rewrite a current worker, a veteran, a migrant or an individual memory',()=>{
  const w=campaign(createGame(28)),s=site(w).sim
  s.lineage=inherit(createLineage('trail',42),'home','sun',28)
  for(let i=0;i<5;i++)worker(s)
  Object.assign(s,{sugar:50,protein:15})
  s.stats.fed=10
  const a=s.ants.find(a=>!a.rival&&a.number===2)
  assert.equal(a.career.frame.size,1)
  const f=s.foods[0]
  f.seen=true
  recruitOrder(s,'old')
  Object.assign(a,{x:f.x,y:f.y,auto:true})
  sampleTrails(s)
  Object.assign(a,s.home)
  queenOrder(w,'0')
  assert.equal(broodOdds(s.lineage.family).large,0)
  const migrant=worker(s)
  migrant.origin='Rose Garden'
  migrant.career.inherited={climate:-.6,generation:3,search:'return'}
  const current=worker(s)
  const before=structuredClone(s)
  lineageOrder(s,'era')
  const prior=structuredClone(s.ants)
  delete prior.find(b=>b.id===current.id).career.inherited
  assert.deepEqual(prior,before.ants)
  assert.deepEqual(s.brood,before.brood)
  assert.equal(s.time,before.time)
  assert.equal(s.lineage.generation,252)
  assert.equal(s.lineage.replacements,1)
  assert.equal(biasOf(s,a),before.ants.find(b=>b.id===a.id).career.inherited.climate)
  assert.equal(biasOf(s,migrant),-.6)
  assert.notEqual(biasOf(s,current),s.lineage.genes.climate)
  assert.equal(biasOf(s,current),before.lineage.genes.climate)
  assert.match(recruitSense(s,a).get(0).why,/Remembering my visit/)
  assert.doesNotMatch(recruitSense(s,current).get(0).why,/Remembering my visit/)
  const inspect=a=>inspectorHTML(s,a,()=>'',()=>'')
  assert.match(inspect(a),/Raised in generation 1/)
  assert.match(inspect(current),/Raised in generation 2/)
  assert.match(lineageHTML(s),/250 projected \+ 2 queen changes/)
  assert.match(lineageHTML(s),/No time passes here/)
  assert.equal(biasOf(s,worker(s)),s.lineage.genes.climate)
  const child=inherit(s.lineage,'house','sun',88)
  const d=createGame(88)
  d.lineage=child
  assert.match(lineageHTML(d),/250 projected \+ 3 queen changes/)
})
