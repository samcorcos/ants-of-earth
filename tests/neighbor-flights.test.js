import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,order} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {lineageOrder,lineageHTML,inherit,founders} from '../src/lineage.js'
import {invitations} from '../src/kin-males.js'
import {successors,queenOrder,queenHTML} from '../src/queens.js'
import {ancestryHTML} from '../src/ancestry.js'
import {broodOdds} from '../src/descent.js'

function branches(ground='dune',eras=5){
  const w=campaign(createGame(42)),s=site(w).sim,b=createGame(73)
  Object.assign(site(w,'garden'),{owner:'us',sim:b})
  b.habitat='garden'
  b.lineage=inherit(s.lineage,'garden','mixed',73)
  for(const n of [s,b]){
    for(let i=0;i<5;i++)worker(n)
    Object.assign(n,{sugar:50,protein:20})
    n.stats.fed=10
    lineageOrder(n,'close')
    lineageOrder(n,n===s?'dune':ground)
    for(let i=0;i<(n===s?5:eras);i++)lineageOrder(n,'era')
    lineageOrder(n,n.lineage.speciated?'neighbors':'open')
  }
  order(w,'split','garden')
  return JSON.parse(JSON.stringify(w))
}
const offer=w=>invitations(w,site(w),successors(site(w).sim)[2])[0]

test('two separated seasons can coincide with each other while excluding ancestral males',()=>{
  for(const direction of ['dune','canopy']){
    const w=branches(direction),s=site(w).sim,b=site(w,'garden').sim
    assert.equal(s.lineage.isolation,100)
    assert.equal(b.lineage.isolation,100)
    assert.match(lineageHTML(s),/Allow neighbor flights/)
    assert.equal(s.lineage.corridor,false)
    assert.match(ancestryHTML(w),direction==='canopy'?/100% late/:/100% early/)
    const choice=offer(w)
    if(direction==='canopy'){
      assert.equal(choice,undefined)
      continue
    }
    assert.ok(choice)
    assert.equal(choice.candidate.isolation,100)
    // A closed nest may never spend through an obsolete offer.
    for(const colony of [s,b]){
      lineageOrder(colony,'neighbors')
      const before=structuredClone(w)
      assert.equal(offer(w),undefined)
      assert.match(queenOrder(w,choice.i),/no longer available/)
      assert.deepEqual(w,before)
      lineageOrder(colony,'neighbors')
    }
    queenOrder(w,choice.i)
    assert.equal(s.lineage.family.source.id,'garden')
    assert.equal(s.lineage.family.local,false)
    assert.equal(s.lineage.speciated,true)
    assert.equal(s.lineage.isolation,100)
    assert.match(founders(s)[0].detail,/Local mates only/)
  }
})

test('an intermediate flight can restore overlap without silently reopening the ancestral corridor',()=>{
  const w=branches('dune',4),s=site(w).sim,b=site(w,'garden').sim
  const choice=offer(w)
  assert.equal(choice.candidate.isolation,90)
  assert.match(queenHTML(w,site(w)),/Restores overlap/)
  const mean=(s.lineage.genes.climate+b.lineage.genes.climate)/2
  assert.ok(Math.abs(choice.candidate.genes.climate-mean)<.071)
  queenOrder(w,choice.i)
  assert.equal(s.lineage.speciated,false)
  assert.equal(s.lineage.corridor,false)
  assert.equal(s.lineage.isolation,90)
  assert.ok(s.lineage.history.at(-1).split)
  assert.match(s.lineage.successionLog.at(-1).cross,/overlap restored/)
  assert.match(founders(s)[0].detail,/Local mates only/)
  lineageOrder(s,'open')
  assert.equal(s.lineage.corridor,true)
})

test('different size odds can have identical climate and neutral marker divergence',()=>{
  const w=branches(),s=site(w).sim
  const parent=campaign(createGame(42)).nodes[0].sim.lineage
  const [a,b]=['light','strong'].map(investment=>inherit({...parent,investment},'garden','mixed',42))
  assert.deepEqual(a.genes,b.genes)
  assert.equal(a.divergence,b.divergence)
  assert.equal(broodOdds(a.family).large,0)
  assert.equal(broodOdds(b.family).large,.75)
  assert.match(ancestryHTML(w),/Size genes are separate/)
  assert.match(lineageHTML(s),/climate and neutral marker only/)
})

test('an outside male shifts flight timing for departing and resident daughters alike',()=>{
  for(const direction of ['dune','canopy']){
    const s=site(branches(direction,4),'garden').sim
    const parent=structuredClone(s.lineage)
    const open=inherit(s.lineage,'forest','shade',55)
    assert.equal(open.season,parent.season/2)
    assert.equal(open.isolation,successors(s)[1].candidate.isolation)
    assert.deepEqual(parent,s.lineage)
    lineageOrder(s,'close')
    const local=inherit(s.lineage,'forest','shade',55)
    assert.equal(local.season,parent.season)
    assert.equal(local.isolation,parent.isolation)
    assert.ok(!local.speciated)
    lineageOrder(s,'era')
    assert.ok(s.lineage.speciated)
    assert.equal(open.season,parent.season/2)
  }
})

test('the split warning compares potential habitats before an irreversible choice without sampling the next flight',()=>{
  const w=branches('dune',4),s=site(w,'garden').sim
  const targets=['forest','desert'].map(id=>site(w,id))
  const before=structuredClone(s)
  const html=lineageHTML(s,targets)
  assert.match(html,/One projection from a split if isolated/)
  assert.match(html,/Sierra Grove · -\d+% vs \+\d+%/)
  assert.match(html,/Mojave Wash · -\d+% vs -\d+%/)
  assert.deepEqual(before,s)
  lineageOrder(s,'close')
  assert.match(lineageHTML(s,targets),/One projection from a split if isolated/)
  lineageOrder(s,'era')
  assert.doesNotMatch(lineageHTML(s,targets),/One projection from a split if isolated/)
})
