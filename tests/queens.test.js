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
  const retained=structuredClone(n.sim.ants)
  for(const a of retained)if(!a.rival){
    assert.deepEqual(a.career.inherited,{climate:0,search:'classic',generation:0})
    delete a.career.inherited
  }
  assert.deepEqual(retained,old)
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

import {climateLoad} from '../src/lineage.js'
import {seasonForecast} from '../src/seasons-long.js'
import {searchTarget,searchOrder} from '../src/search.js'
import {relocate,settle} from '../src/migration.js'

test('the standing workforce keeps its climate and scouting until new sisters emerge',()=>{
  const w=world(),n=site(w),s=n.sim
  const prior=seasonForecast(w,n).extra
  const old=s.ants.find(a=>!a.rival)
  old.auto=true
  const dry=successors(s)[0]
  queenOrder(w,'0')
  const count=s.ants.filter(a=>!a.rival).length
  assert.equal(climateLoad(s,count),0)
  assert.equal(seasonForecast(w,n).extra,prior)
  assert.equal(searchTarget(s,old),undefined)
  searchOrder(s,'fan')
  assert.ok(searchTarget(s,old))
  searchOrder(s,'inherit')
  assert.equal(searchTarget(s,old),undefined)
  assert.ok(dry.upkeep<0)
  worker(s)
  assert.equal(climateLoad(s,count+1),dry.upkeep/100)
  s.sugar=25;s.protein=6;s.stats.fed+=10
  queenOrder(w,'1')
  assert.equal(climateLoad(s,count+1),dry.upkeep/100)
  const saved=JSON.parse(JSON.stringify(w))
  assert.equal(climateLoad(site(saved).sim,count+1),dry.upkeep/100)
})
test('a migrant retains her own climate costs and scouting in the receiving habitat',()=>{
  const w=world(),a=site(w),n=site(w,'forest')
  n.sim=createGame(21)
  n.sim.habitat=n.id
  n.owner='us'
  a.sim.lineage.genes.climate=1
  a.sim.lineage.generation=2
  a.sim.lineage.search='fan'
  const trip=relocate(a,n,1)
  assert.equal(trip.party.length,1)
  settle(a,n,{...trip,duration:15})
  const newcomer=n.sim.ants.find(b=>b.origin===a.name)
  assert.equal(newcomer.career.inherited.search,'fan')
  assert.equal(climateLoad(n.sim,2),cost(1,'forest')/100)
})

import {broodOdds} from '../src/descent.js'
test('maternal assortment and sire mix determine the new family odds',()=>{
  assert.deepEqual(broodOdds({queen:[0,0],sires:[0]}),{small:1,large:0,adjustment:-22})
  assert.deepEqual(broodOdds({queen:[15,15],sires:[15]}),{small:0,large:1,adjustment:22})
  assert.deepEqual(broodOdds({queen:[0,15],sires:[0,15]}),{small:11/32,large:11/32,adjustment:0})
})
test('the sugar order includes body size when picking a successor',()=>{
  const w=world(73),s=site(w).sim
  const options=successors(s)
  const least=options.sort((a,b)=>a.expected-b.expected||a.gap-b.gap)[0]
  queenOrder(w,'frugal')
  successionStep(w,site(w),()=>{})
  assert.deepEqual(s.lineage.family,least.candidate.family)
  assert.equal(s.queenPlan,'frugal')
})
