import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {createLineage,lineageOrder,traits} from '../src/lineage.js'
import {fungalMeals,helping} from '../src/tips.js'
import {nurseryHTML} from '../src/brood.js'

function nest(){
  const s=createGame(42)
  s.lineage=createLineage('fungus')
  s.habitat='home'
  s.protein=20
  return s
}
function run(s,seconds){
  for(let i=0;i<seconds*30;i++){step(s);traits(s,1/30)}
}
test('founder servings supplement real deposits and the last serving leaves the cultivar alive',()=>{
  const s=nest()
  assert.equal(fungalMeals(s),4)
  command(s,{type:'feed'})
  run(s,20)
  assert.equal(s.stats.fed,1)
  assert.equal(s.protein,19)
  assert.equal(fungalMeals(s),3)
  assert.equal(fungalMeals(JSON.parse(JSON.stringify(s))),3)
})
test('abundant prey cannot feed a leafcutter larva without its fungal food',()=>{
  const s=nest()
  s.lineage.economy.tips=0
  command(s,{type:'feed'})
  assert.match(s.message,/fungal/)
  assert.doesNotMatch(nurseryHTML(s,(a,b)=>a+b),/data-act="feed"/)
  run(s,20)
  assert.equal(s.stats.fed,0)
  assert.equal(s.protein,20)
})
test('a spare general physically visits the nursery, grows food and resumes other work',()=>{
  const s=nest(),e=s.lineage.economy
  e.tips=0
  e.garden=2
  command(s,{type:'auto'})
  run(s,10)
  assert.ok(helping(s.ants[0]))
  assert.equal(s.stats.fed,0)
  assert.ok(e.progress>0&&e.progress<.2)
  run(s,70)
  assert.equal(s.stats.fed,1)
  assert.equal(s.ants[0].role,'general')
  run(s,80)
  assert.ok(fungalMeals(s)>=2)
  assert.ok(!helping(s.ants[0]))
})
test('adult and brood crops replenish different amounts, including in deep beds',()=>{
  for(const [option,amount] of [['energy',1],['brood',2]]){
    const s=nest(),e=s.lineage.economy
    e.garden=4
    e.tips=0
    Object.assign(s.ants[0],{auto:true,role:'nurse',inside:true})
    lineageOrder(s,option)
    lineageOrder(s,'bed-start')
    for(let i=0;i<24*30;i++)traits(s,1/30)
    assert.equal(fungalMeals(s),amount)
  }
})
