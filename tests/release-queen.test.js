import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site,order} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {queenHTML,queenOrder,successors,successionStep} from '../src/queens.js'
import {releaseAdvice} from '../src/caretaker.js'

function choice(species='trail',seed=42){
  const s=createGame(seed),w=campaign(s,species),n=site(w)
  for(let i=0;i<4;i++)worker(s)
  Object.assign(s,{sugar:16,protein:4,rooms:1,capacity:7})
  s.stats.fed=10
  w.showEverything=true
  const guest=site(w,'house')
  Object.assign(guest,{owner:'kin',sim:campaign(createGame(101),species).nodes[0].sim})
  guest.sim.habitat=guest.id
  return {w,s,n,advice:()=>releaseAdvice(w,n)}
}

test('warn before free stewardship replaces a ready queen and overrides the chosen policy',()=>{
  for(const species of ['trail','guard','seed','fungus']){
    const {w,s,n,advice}=choice(species)
    assert.match(advice(),/4 sugar and 2 protein/)
    assert.match(advice(),/Lineage/)
    assert.match(queenOrder(w,'frugal'),/low sugar/)
    const original=structuredClone(w)
    const note=advice()
    assert.match(note,/Valley foragers.*\+17%/)
    assert.match(note,/Canopy walkers.*-12%/)
    assert.deepEqual(w,original)
    assert.match(order(w,'steward','house'),/Following/)
    assert.doesNotMatch(advice(),/queen/)
    assert.deepEqual([s.sugar,s.protein],[16,4])
    successionStep(w,n,()=>{})
    assert.equal(s.lineage.successionLog[0].queen,'Valley foragers')
    assert.deepEqual([s.sugar,s.protein],[12,2])
    assert.equal(s.queenPlan,'frugal')
    assert.match(order(w,'steward','home'),/Following/)
    assert.doesNotMatch(advice(),/queen/)
    successionStep(w,n,()=>{})
    assert.equal(s.lineage.replacements,1)
    const other=site(original)
    successionStep(original,other,()=>{})
    assert.equal(other.sim.lineage.successionLog[0].queen,'Canopy walkers')
  }
})

test('record the succession on the same clock as the handoff, including minute rollovers',()=>{
  for(const [time,shown] of [[2201-1e-9,'36:41'],[2220-1e-9,'37:00'],[2220-1/30,'36:59']]){
    const {w,n}=choice()
    w.time=time
    queenOrder(w,'1')
    assert.ok(queenHTML(w,n).includes(shown+' · Model Gen 1 · Canopy walkers'))
  }
})

test('show only the changed decision when a replacement could really happen',()=>{
  for(const change of [
    ({s})=>{s.sugar--},({s})=>{s.protein--},({s})=>{s.stats.fed--},
    ({s})=>{s.replacedAt=1},({s})=>{s.over=true},({s})=>{s.climate={closed:true}},
    ({s})=>{s.ants=s.ants.filter(a=>a.rival||a.number<=3)},
    ({s})=>{s.queenPlan='local'},({n})=>{n.owner='kin'}
  ]){
    const state=choice()
    change(state)
    assert.equal(state.advice(),'')
  }
  const {w,s,advice}=choice()
  w.showEverything=false
  assert.match(advice(),/4 sugar and 2 protein/)
  assert.doesNotMatch(advice(),/Lineage|Valley foragers|Canopy walkers/)
  w.showEverything=true
  assert.match(queenOrder(w,'1'),/Canopy walkers/)
  assert.doesNotMatch(advice(),/queen/)
  assert.deepEqual([s.sugar,s.protein],[12,2])
})

test('use the same tie breaks and rounded size costs as the public queen list',()=>{
  let same=0,different=0
  for(let seed=1;seed<=20;seed++){
    const {w,s,n,advice}=choice('trail',seed)
    const options=successors(s)
    const best=key=>options.slice().sort((a,b)=>a[key]-b[key]||a.gap-b.gap)[0]
    const climate=best('upkeep'),frugal=best('expected')
    queenOrder(w,'frugal')
    const note=advice()
    if(climate===frugal){
      same++
      assert.equal(note,'')
    }else{
      different++
      for(const pick of [climate,frugal]){
        assert.ok(note.includes(pick.title))
        assert.ok(note.includes(Math.round(pick.expected)+'%'))
      }
    }
    order(w,'steward','house')
    successionStep(w,n,()=>{})
    assert.equal(s.lineage.successionLog[0].queen,climate.title)
  }
  assert.ok(same&&different)
})
