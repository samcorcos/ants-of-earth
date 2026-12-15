import test from 'node:test'
import assert from 'node:assert/strict'
import {mature} from './mature.js'
import {campaign} from '../src/campaign.js'
import {command,step,surface} from '../src/sim.js'
import {searchOrder,shelters,searchHTML} from '../src/resettle.js'

const {s:base}=mature()
campaign(base)
function trial(){
  const s=structuredClone(base)
  assert.match(searchOrder(s,'2',surface),/Inspectors/)
  return s
}
function until(s,check){
  for(let i=0;i<1800&&!check(s);i++)step(s)
  assert.ok(check(s),s.lastSearch?.message)
}
const lead=s=>s.ants.find(a=>a.id===s.searchNest.ids[0])

test('three inspectors must meet and return before the move costs sugar',()=>{
  const s=trial(),old={...s.home}
  until(s,g=>g.searchNest.atSite===3)
  assert.equal(s.searchNest.step,'inspect')
  const reserve=s.sugar
  for(let i=0;i<90;i++)step(s)
  assert.equal(s.searchNest.step,'inspect')
  command(s,{type:'follow',id:lead(s).id})
  command(s,{type:'follow',id:s.searchNest.ids[1]})
  assert.ok(!lead(s).auto)
  assert.match(searchOrder(s,'cancel',surface),/Keeping/)
  assert.ok(s.sugar>=reserve-1)
  assert.deepEqual(s.home,old)
  assert.ok(s.ants.every(a=>!a.inspecting))
})
test('taking control during inspection cancels without losing the new order',()=>{
  const s=trial(),a=lead(s)
  command(s,{type:'switch',id:a.id})
  assert.ok(!s.searchNest&&!a.auto&&!a.inspecting)
  command(s,{type:'move',x:1234,y:987})
  step(s)
  assert.equal(a.auto,false)
  assert.equal(a.target?.x??a.outbound?.to.x,1234)
})
test('reloading before and after the commitment preserves the escort and one payment',()=>{
  const s=trial()
  s.brood.push({stage:'egg',progress:0},{stage:'egg',progress:0})
  const sister=lead(s)
  until(s,g=>g.searchNest.step==='return')
  const copy=JSON.parse(JSON.stringify(s))
  const before=s.sugar
  until(s,g=>g.searchNest.step==='escort')
  assert.ok(before-s.sugar>=8)
  assert.equal(sister.inspecting,'queen')
  assert.equal(s.ants.filter(a=>a.inspecting==='brood').length,2)
  const after=JSON.parse(JSON.stringify(s))
  const lay=s.lay
  for(let i=0;i<60;i++)step(s)
  assert.equal(s.lay,lay)
  for(const game of [s,copy,after]){
    game.foods[0].line=[{...game.home}]
    until(game,g=>!!g.relocated)
    assert.deepEqual(game.home,{x:1670,y:1010})
    assert.equal(game.relocated.at,s.relocated.at)
    assert.equal(game.sugar,s.sugar)
    assert.equal(game.brood.length,2)
    assert.ok(game.ants.every(a=>!a.inspecting))
    assert.ok(!game.foods[0].line)
    assert.ok(!shelters(game).some(p=>p.id===2))
  }
})
test('shaft, lack of local knowledge and incompatible species block the search',()=>{
  const s=structuredClone(base)
  assert.match(searchHTML(s,()=>''),/Temnothorax/)
  s.shaft={x:1510,y:1240}
  assert.match(searchOrder(s,'2',surface),/shaft/)
  delete s.shaft
  s.lineage.species='wood'
  assert.deepEqual(shelters(s),[])
  s.lineage.species='trail'
  for(const f of s.foods)f.seen=false
  assert.deepEqual(shelters(s),[])
})
