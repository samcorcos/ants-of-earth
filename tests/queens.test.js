import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {queenOrder,successors,successionStep} from '../src/queens.js'
import {cost,inherit} from '../src/lineage.js'

function world(seed=73,habitat='desert'){
  const s=createGame(seed),w=campaign(s),n=site(w,habitat)
  delete site(w).sim
  site(w).owner='wild'
  n.owner='us';n.sim=s
  w.active=habitat
  s.habitat=habitat
  s.sugar=25;s.protein=6;s.stats.fed=10
  for(let i=0;i<4;i++)worker(s)
  return w
}
test('succession needs a cohort, an adult workforce and real stores, without rerolling after refusal',()=>{
  const w=world(),s=site(w).sim
  s.stats.fed=9
  assert.match(queenOrder(w,'0'),/feed ten/)
  s.stats.fed++
  const preview=successors(s)[0]
  s.protein=2
  assert.match(queenOrder(w,'0'),/three protein/)
  s.protein=6
  const old=structuredClone(s.ants)
  const saved=JSON.parse(JSON.stringify(w))
  const n=site(saved)
  assert.match(queenOrder(saved,'0'),/generation 1/)
  assert.deepEqual(n.sim.ants,old)
  assert.deepEqual(n.sim.lineage.genes,preview.candidate.genes)
  assert.deepEqual(n.sim.lineage.family,preview.candidate.family)
  assert.deepEqual([n.sim.sugar,n.sim.protein],[21,4])
  assert.match(queenOrder(saved,'1'),/feed ten/)
  assert.ok(worker(n.sim).career.frame)
})
test('a dry queen beats her sister in the desert and costs more under a wet canopy',()=>{
  const s=site(world()).sim
  const [dry,wet]=successors(s)
  assert.ok(dry.upkeep<wet.upkeep)
  assert.ok(cost(dry.candidate.genes.climate,'forest')>cost(wet.candidate.genes.climate,'forest'))
})
test('independent branches pursue local adaptation without spending through a shortage',()=>{
  const w=world(),n=site(w),s=n.sim
  const chosen=successors(s).sort((a,b)=>a.upkeep-b.upkeep)[0]
  successionStep(w,n,()=>{})
  assert.equal(s.lineage.generation,0)
  n.owner='kin'
  s.sugar=15
  successionStep(w,n,()=>{})
  assert.equal(s.lineage.generation,0)
  s.sugar=16
  successionStep(w,n,()=>{})
  assert.deepEqual(s.lineage.genes,chosen.candidate.genes)
  assert.equal(s.lineage.generation,1)
  assert.equal(s.sugar,12)
  assert.equal(s.lineage.speciated,false)
})
test('scout orders do not become inherited memories and funded flights keep their mating budget',()=>{
  const w=world(),s=site(w).sim
  s.lineage.investment='many'
  s.searchPolicy='return'
  queenOrder(w,'0')
  const child=inherit(s.lineage,'garden','mixed',177)
  assert.equal(child.search,s.lineage.search)
  assert.equal(child.family.sires.length,3)
  assert.equal(s.lineage.family.sires.length,1)
  assert.equal(s.searchPolicy,'return')
})
test('local selection preserves the founding entry, bounds history and never claims speciation from scent',()=>{
  const w=world(),s=site(w).sim
  queenOrder(w,'local')
  for(let generation=1;generation<=40;generation++){
    s.stats.fed=generation*10
    s.sugar=30;s.protein=6
    successionStep(w,site(w),()=>{})
  }
  assert.equal(s.lineage.replacements,40)
  assert.equal(s.lineage.successionLog.length,10)
  assert.equal(s.lineage.successionLog[0].generation,1)
  assert.equal(s.lineage.successionLog.at(-1).generation,40)
  assert.equal(s.lineage.speciated,false)
  assert.equal(s.lineage.eras,0)
})
