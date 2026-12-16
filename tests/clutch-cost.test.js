import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {clutchHint,layClutch} from '../src/founding.js'
import {goalText} from '../src/unlocks.js'

function firstRoom(){
  const s=site(campaign(createGame(42))).sim,a=s.ants[0]
  Object.assign(s,{time:61.56,rooms:1,capacity:7,sugar:4,energy:72,habitat:'garden',ecology:{age:61},
    founding:{eggs:0},firstClutch:{fed:true,protein:true,sugar:false}})
  s.stats.fed=1
  s.lineage.generation=1
  s.lineage.genes.climate=.55
  s.foods[0].seen=true
  Object.assign(a,{auto:false,inside:true,task:'idle'})
  a.career.frame={size:0}
  const hint=()=>goalText(clutchHint(s,a)[1])
  return {s,a,hint}
}

test('a first-room budget tracks real upkeep, including inherited traits, size and weather',()=>{
  const {s,a,hint}=firstRoom()
  const before=structuredClone(s)
  assert.match(hint(),/2 sugar by laying.*Another dig risks egg 2.*before rain \(44s\)/)
  assert.deepEqual(s,before)
  a.career.inherited={generation:1,climate:-.5}
  assert.match(hint(),/1 sugar by laying.*covers a dig and egg 2/)
  a.career.frame.size=1
  assert.match(hint(),/2 sugar by laying.*risks egg 2/)
  a.career.frame.size=0
  s.climate={extra:14}
  assert.match(hint(),/2 sugar by laying.*risks egg 2/)
  s.sugar--
  assert.match(hint(),/Bring sugar now for a second egg/)
  s.climate.extra=0
  assert.match(hint(),/1 sugar by laying.*risks egg 2/)
  worker(s)
  assert.doesNotMatch(hint(),/upkeep takes|risks egg 2/)
})

test('no first-room forecast on Auto, in the middle of a job or with a seed reserve',()=>{
  for(const change of [
    ({a})=>a.auto=true, ({a})=>a.task='tunnel', ({a})=>a.inside=false,
    ({s})=>s.incoming=1, ({s})=>s.buildTo=2, ({s})=>s.rooms=0,
    ({s})=>s.lineage.species='seed', ({s})=>s.firstClutch.sugar=true,
    ({s})=>s.firstClutch.fed=false
  ]){
    const state=firstRoom()
    change(state)
    assert.doesNotMatch(state.hint(),/upkeep takes|risks egg 2/)
  }
  const {s,hint}=firstRoom()
  s.foods[0].seen=false
  assert.doesNotMatch(hint(),/before rain/)
  s.foods[0].seen=true
  s.foods[0].amount=0
  assert.doesNotMatch(hint(),/before rain/)
  s.foods[0].amount=1
  s.ecology.age=72
  assert.match(hint(),/before rain \(33s\)/)
  s.ecology.age=105
  assert.doesNotMatch(hint(),/before rain/)
})

test('one egg after a meal can mean scarce food or no space. Later sugar cannot tell us which',()=>{
  for(const [sugar,space] of [[1,3],[8,0]]){
    const {s,hint}=firstRoom()
    s.sugar=sugar
    assert.equal(layClutch(s,space),1)
    s.sugar=9
    s.time+=9
    assert.match(hint(),/Meal delivered. Egg 2 also needs a free space and 2 sugar at laying/)
    assert.doesNotMatch(hint(),/third|egg 3|upkeep/i)
  }
  const {s,hint}=firstRoom()
  s.firstClutch.sugar=true
  assert.equal(layClutch(s,1),2)
  assert.match(hint(),/Sugar delivered. Egg 3 also needs a free space and 3 sugar at laying/)
})
