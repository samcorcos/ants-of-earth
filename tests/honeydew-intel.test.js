import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame,step,worker} from '../src/sim.js'
import {prepareHabitat,ecologyOrder} from '../src/ecology.js'
import {createLineage} from '../src/lineage.js'
import {watchOrder,stake,watchPanel} from '../src/mesquite.js'
import {ecologyHTML} from '../src/expedition.js'
import {sampleTrails,recruitOrder,recruitSense,carriedReport} from '../src/recruit.js'
import {explain} from '../src/reasons.js'
import {point} from '../src/terrain.js'

// Controlled sightings at a plant and a gate. Both pantries already cover
// ordinary demand, so only the standing order can dispatch an extra carrier.
function yard(habitat,mode='gate'){
  const s=createGame(42)
  s.lineage=createLineage('guard')
  s.sugar=40
  s.protein=8
  prepareHabitat(s,habitat)
  if(habitat==='garden')ecologyOrder(s,'thin')
  else{
    stake({nodes:[{id:habitat,sim:s,owner:'us',defense:1}]})
    watchOrder(s,'harvest')
  }
  stem(s).seen=true
  worker(s).role='carrier'
  recruitOrder(s,mode)
  return s
}

const stem=s=>s.foods[s.mesquite?.id??3]
const witness=s=>s.ants[0]
const carrier=s=>s.ants.find(a=>a.role==='carrier')
function look(s,howMany,who=witness(s)){
  const f=stem(s)
  f.amount=howMany
  Object.assign(who,point(f))
  sampleTrails(s)
}
function back(s,who=witness(s)){
  Object.assign(who,point(s.home))
  s.tick+=600
  s.time+=20
  sampleTrails(s)
}
function setsOut(s,remote){
  const copy=JSON.parse(JSON.stringify(s))
  stem(copy).amount=remote
  const a=carrier(copy)
  step(copy)
  return a.task==='forage'&&a.source===stem(copy).id
}

for(const habitat of ['garden','desert']){
  test(habitat+' sends one extra collector on a rich report even if the stem changed',()=>{
    for(const mode of ['gate','discovery','old'])for(const count of [1,3,4,6]){
      const s=yard(habitat,mode)
      look(s,count)
      assert.equal(setsOut(s,5),false)
      back(s)
      const f=stem(s),report=s.recruit.reports[f.id]
      assert.equal(report.amount,mode==='gate'?(count>=4?3:1):count)
      if(mode==='gate')assert.equal(recruitSense(s,carrier(s)).get(f.id).amount,1)
      for(const other of [0,1,3,4,6])
        assert.equal(setsOut(s,other),count>=4,[mode,count,other].join(' '))
      const a=worker(s)
      a.role='carrier'
      step(s)
      assert.equal(s.ants.filter(b=>b.task==='forage'&&b.source===f.id).length,count>=4?1:0)
    }
  })
  test(habitat+' uses the latest local inspection and lets reports expire',()=>{
    const s=yard(habitat)
    look(s,5)
    back(s)
    const a=carrier(s)
    // The second worker is outside earshot and knows no rich site.
    Object.assign(a,{x:950,y:1510})
    assert.equal(setsOut(s,6),false)
    look(s,2,a)
    assert.equal(setsOut(s,3),false)
    assert.equal(setsOut(s,5),true)
    Object.assign(a,point(s.home))
    assert.equal(setsOut(s,6),false)
    s.tick=3600
    s.time=120
    assert.equal(setsOut(s,6),false)
  })
  test(habitat+' preserves the colony map and explicit personal orders',()=>{
    const s=yard(habitat,'classic')
    for(const count of [0,1,3,4,6])assert.equal(setsOut(s,count),count>=4)
    recruitOrder(s,'gate')
    look(s,1)
    back(s)
    command(s,{type:'food',id:stem(s).id})
    assert.equal(witness(s).task,'forage')
    assert.equal(witness(s).source,stem(s).id)
  })
  test(habitat+' keeps a coarse rich sighting after a change of strategy',()=>{
    const s=yard(habitat)
    look(s,4)
    back(s)
    recruitOrder(s,'old')
    assert.ok(setsOut(s,1))
    recruitOrder(s,'gate')
    assert.ok(setsOut(s,1))
    s.foods[0].seen=true
    command(s,{type:'assign',id:0})
    assert.equal(s.focus,0)
    assert.equal(setsOut(s,6),false)
  })
  test(habitat+' explains the gate report and focus override separately from visible stock',()=>{
    const s=yard(habitat),f=stem(s)
    const panel=()=>habitat==='garden'?ecologyHTML(s):watchPanel(s)
    assert.match(panel(),/No recent count at the gate/)
    look(s,4)
    assert.match(panel(),/No recent count at the gate/)
    back(s)
    f.amount=2
    assert.match(panel(),/4\+ drops seen 20s ago/)
    command(s,{type:'assign',id:f.id})
    assert.match(panel(),/Food focus pauses extra collecting/)
    command(s,{type:'assign',id:-1})
    look(s,2)
    back(s)
    f.amount=6
    assert.match(panel(),/Fewer than 4 drops seen 20s ago/)
    s.tick+=3600
    s.time+=120
    assert.match(panel(),/No recent count at the gate/)
  })
  test(habitat+' distinguishes unshared empty visits from the rich gate report',()=>{
    const s=yard(habitat),f=stem(s),a=witness(s),b=carrier(s)
    look(s,4)
    assert.match(carriedReport(s,a),/at least 4 drops/)
    back(s)
    look(s,0)
    assert.match(carriedReport(s,a),/gate still expects plenty/)
    assert.equal(carriedReport(s,b),undefined)
    assert.equal(s.recruit.reports[f.id].amount,3)
    step(s)
    assert.equal(b.source,f.id)
    assert.match(explain(s,b),/delay the search for new food/)
    back(s)
    assert.equal(s.recruit.reports[f.id].amount,0)
    assert.equal(carriedReport(s,a),undefined)
  })
}
test('site limits pause a standing order without erasing a report',()=>{
  const s=yard('garden'),d=yard('desert')
  for(const state of [s,d]){
    look(state,4)
    back(state)
  }
  d.sugar=60
  stem(s).alarm=60
  assert.match(watchPanel(d),/pauses at 60 sugar/)
  assert.match(ecologyHTML(s),/trail alarm pauses/)
  assert.ok(!setsOut(s,5)&&!setsOut(d,5))
})
