import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,launch,visit} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {cost} from '../src/lineage.js'
import {unlocks} from '../src/unlocks.js'
import {expeditionHTML} from '../src/expedition.js'
import {founderLink} from '../src/ancestry.js'
import {run} from './cultivar-run.js'

function flight(){
  const w=campaign(createGame(42)),s=site(w).sim
  for(let i=1;i<6;i++)worker(s)
  Object.assign(s,{sugar:16,protein:5,rooms:1,capacity:7})
  w.unlocked=true
  assert.match(launch(w,'garden',0),/Queen in flight/)
  run(w,36)
  assert.ok(visit(w,'garden'))
  return w
}
const original=flight()
const atlas=(w,id=w.active)=>expeditionHTML(w,id,'','',false,unlocks(site(w).sim,w))

test('before summer the daughter links the actual Worker 01 to the earlier forecast, without opening Lineage',()=>{
  const w=structuredClone(original),n=site(w),s=n.sim,a=s.ants[0]
  const actual=cost(s.lineage.genes.climate,n.id)
  const before=structuredClone(w)
  const link=founderLink(w,n)
  assert.ok(link.includes('data-act="inspect:'+a.id+'"'))
  assert.ok(link.includes('Sun runners'))
  assert.ok(link.includes('+15% expected · +'+actual+'% for her'))
  assert.ok(atlas(w).includes(link))
  assert.doesNotMatch(atlas(w),/data-act="lineages"/)
  assert.deepEqual(w,before)
  s.rooms=1
  assert.ok(atlas(w).includes(link))
  site(w,'home').sim.lineage.genes.climate=-.9
  assert.ok(atlas(w).includes(link))
  assert.ok(visit(w,'home'))
  assert.doesNotMatch(atlas(w,'garden'),/Inspect Worker 01/)
  assert.ok(visit(w,'garden'))
  site(w,'home').sim.history.won=true
  assert.match(atlas(w),/data-act="lineages"/)
  assert.doesNotMatch(atlas(w),/Inspect Worker 01/)
})

test('a missing record, replacement colony, visiting worker or bud cannot stand in for the first resident',()=>{
  for(const change of [
    ({w})=>w.ledger=[],
    ({row})=>row.ended=1,
    ({row})=>row.seed++,
    ({row})=>delete row.lineage.history[0].local,
    ({s})=>s.founding.adults=2,
    ({s})=>s.lineage.generation++,
    ({s})=>s.lineage.genes.climate=0,
    ({a})=>a.origin='Willow Creek',
    ({a})=>a.visiting=true,
    ({a})=>a.number=2,
    ({a})=>a.health=0
  ]){
    const w=structuredClone(original),n=site(w),s=n.sim,a=s.ants[0]
    change({w,row:w.ledger[0],s,a})
    assert.equal(founderLink(w,n),'')
  }
})
