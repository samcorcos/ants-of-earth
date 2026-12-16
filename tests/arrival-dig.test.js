import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site} from '../src/campaign.js'
import {command,createGame} from '../src/sim.js'
import {clutchHint} from '../src/founding.js'
import {goalText} from '../src/unlocks.js'

function crowded(){
  const s=site(campaign(createGame(42))).sim,a=s.ants[0]
  Object.assign(s,{habitat:'garden',rooms:1,capacity:7,incoming:3,time:61.6,
    firstClutch:{protein:true,fed:true,sugar:false},ecology:{age:61}})
  s.stats.fed=1
  Object.assign(a,{inside:true,task:'idle',auto:false})
  s.foods[0].seen=true
  return {s,a,hint:()=>goalText(clutchHint(s,a)[1])}
}

test('with one bed left, a single worker can collect sugar and dig on the same trip',()=>{
  const {s,a,hint}=crowded()
  assert.match(hint(),/Room for 1 egg. Fetch fruit for upkeep. K while carrying queues a dig, 1 sugar/)
  assert.ok(hint().length<120)
  Object.assign(a,{inside:false,task:'home',job:'deposit',load:'sugar'})
  assert.match(hint(),/K now queues a dig after unloading/)
  command(s,{type:'dig',queue:true})
  assert.equal(a.afterDrop.type,'dig')
  assert.match(hint(),/Chamber underway, After delivery/)
  assert.equal(s.sugar,4)
})

test('no new shortcut when full, too late, out of sugar, off duty or without a known fruit',()=>{
  for(const [change,expected] of [
    [s=>s.incoming=4,/No egg space.*Dig for more space/],
    [s=>s.time=111,/Too late/],
    [s=>s.sugar=0,/Bring sugar/],
    [s=>s.sugar=1,/last sugar/],
    [s=>s.foods[0].amount=0,/Dig for more space/],
    [s=>s.foods[0].seen=false,/Dig for more space/],
    [s=>s.firstClutch.sugar=true,/Dig for more space/],
    [s=>s.ants[0].auto=true,/Dig for more space/],
    [s=>s.ants[0].haul={source:0},/Dig for more space/],
  ]){
    const {s,hint}=crowded()
    change(s)
    assert.match(hint(),expected)
    assert.doesNotMatch(hint(),/K while carrying/)
  }
})
