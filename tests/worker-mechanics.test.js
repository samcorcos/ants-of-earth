import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createGame,command,step,worker} from '../src/sim.js'
import {createLineage,lineageOrder,traits} from '../src/lineage.js'

// Matched commands run against the direct worker wiring before registering
// species hooks. Preserve exact RNG, task order, routes and partial progress.
function play(species){
  let s=createGame(42)
  s.lineage=createLineage(species,42)
  s.habitat='home'
  s.sugar=20
  s.protein=5
  s.rooms=1
  s.foods[0].taught=s.foods[0].seen=true
  const second=worker(s)
  if(species==='guard'){
    command(s,{type:'role',id:second.id,role:'guard'})
    lineageOrder(s,'wood-0')
    assert.ok(s.wood)
  }
  if(species==='seed'){
    s.lineage.economy.reserve=12
    lineageOrder(s,'shelf-6')
    lineageOrder(s,'grain-pace')
    assert.ok(s.pulse?.enabled&&s.lineage.economy.tray)
  }
  if(species==='fungus')command(s,{type:'feed'})
  else command(s,{type:'repeat',id:0})
  const hash=createHash('sha256')
  for(let tick=0;tick<2700;tick++){
    if(tick===720)command(s,{type:'repeat',id:0})
    step(s)
    traits(s,1/30)
    if(tick%300===299)hash.update(JSON.stringify(s))
    if(tick===1460)s=JSON.parse(JSON.stringify(s))
  }
  return hash.digest('hex')
}
test('worker decisions reproduce the direct-wiring commands before and after reloading',()=>{
  for(const [name,digest] of Object.entries({
    trail:'90157b640dd457f95675621a5b097b7893f0cd8501d4de3804377961955c7f55',
    guard:'2783aecd626c7c7df94e21c5e16cb6b34a8ee9e9c3b053fae9fe174500185fbf',
    seed:'a53b198447139fcd40a74080c2fd617578d8b4005a609c22f407db201458a98a',
    fungus:'a775378c56cb2b18112df59caf54b54ef31fd4f1004660b9659f0f63b00edfa1'
  }))assert.equal(play(name),digest,name)
})
