import test from 'node:test'
import assert from 'node:assert/strict'
import {command} from '../src/sim.js'
import {rivalNote,watchingScout} from '../src/rival.js'
import {play} from './shoreline-run.js'
import {site} from '../src/campaign.js'
import {granary} from '../src/lineage.js'
import view from '../src/mechanics/park.view.js'
import {compareGrain} from '../src/park-grain.js'
import {patchPlan} from '../src/patch-routes.js'
import {planRoute} from '../src/trail.js'
import {goalText} from '../src/unlocks.js'
import {start,restore,follow,priceBanks} from './park-grain-run.js'

const games={}
const earned=name=>games[name]??=start(name)
const fresh=()=>site(restore(earned('morning'))).sim

test('the same worker earns the six-seed shelf via different marks as her gathering hours change',()=>{
  for(const [name,route,miss,sugar,left] of [
    ['morning','Direct','late',12,[7,5]],['evening','South rim','early',10,[5,6]]
  ]){
    const save=earned(name),direct=follow(save,false),rim=follow(save,true)
    assert.equal(direct.mine[0].at,rim.mine[0].at)
    assert.ok(direct.mine[1].at+6<rim.mine[1].at)
    assert.deepEqual([direct.reserve,rim.reserve],left)
    for(const choice of [direct,rim]){
      assert.equal(choice.sugar,sugar)
      assert.ok(choice.hint.includes(route+' could bring a seed'))
      assert.equal(choice.goal[2],'orders')
      assert.equal(choice.goal[1],goalText(choice.goal[1]))
      assert.ok(choice.goal[1].includes('Worker 1'))
      assert.ok(choice.tip.includes(choice.goal[0]))
      assert.match(choice.detail,/Worker 1 · load 2 stored/)
      assert.ok(choice.tip.includes(choice.reserve>=6?'could add a seed':'too '+miss))
      assert.equal(choice.batch,choice.reserve>=6?'Seeds moved to the damp shelf':'Not enough dry seeds')
    }
  }
})

test('the other bank ties and copying the evening rim at the canal costs a third deposit',()=>{
  for(const [name,seeds,sugar] of [
    ['south',[6,6],[10,10]],['canal',[6,5],[12,10]],['lean',[1,1],[13,11]]
  ]){
    const save=earned(name),direct=follow(save,false),rim=follow(save,true)
    assert.deepEqual([direct.reserve,rim.reserve],seeds)
    assert.deepEqual([direct.sugar,rim.sugar],sugar)
    if(name!=='south')assert.deepEqual([direct.mine.length,rim.mine.length],[3,2])
    for(const r of [direct,rim]){
      assert.equal(r.goal,undefined)
      assert.doesNotMatch(r.hint+r.tip,/seed/)
    }
  }
})

test('one fruit with more workers may be taken before a second trip',()=>{
  const save=earned('last')
  for(const rim of [false,true]){
    const r=follow(save,rim)
    assert.equal(r.mine.length,1)
    assert.ok(r.log.some(d=>d.worker===6))
    assert.match(r.detail,/if fruit remains/)
    assert.match(r.hint,/One portion/)
    assert.match(r.tip,/A sister may get there first/)
    assert.equal(r.goal,undefined)
  }
})

test('forecast respects the selected worker, observed risk, storage, queued work and inherited hours',()=>{
  const s=fresh(),a=s.ants[0],f=s.foods[0],p=patchPlan(s,s.player)
  assert.ok(p.next.grain)
  assert.equal(patchPlan(s,1).next,undefined)
  assert.equal(compareGrain(s,a,41,47,p.label),undefined)
  assert.equal(compareGrain(s,a,41,49,false),undefined)
  const custom=planRoute(s,f,[{x:1180,y:1350},{x:1480,y:1350}])
  assert.match(view.forecast(s,f,custom,false,false).tip,/too late|near the cutoff/)
  const rival={rival:true,visible:false,inside:false,x:1350,y:1200}
  s.ants.push(rival)
  assert.deepEqual(patchPlan(s,s.player).next,p.next)
  rival.visible=true
  assert.equal(patchPlan(s,s.player).next.grain,undefined)
  for(const change of [
    x=>x.lineage.species='trail',x=>x.ants[0].career.inherited={climate:.5},
    x=>x.lineage.economy.reserve=granary(x),
    x=>Object.assign(x.lineage.economy,{reserve:granary(x)-6,tray:{n:6}}),
    x=>x.ants[0].haul.feedOnce=true,x=>x.ants[0].haul.digOnce=true,
    x=>x.ants[0].auto=false,x=>x.rooms=0,x=>x.sugar=2,
    x=>x.foods[0].alarm=x.time+5,x=>x.foods[0].seen=false,
    x=>x.foods[0].amount=0,x=>x.foods[0].x+=100
  ]){
    const x=fresh()
    change(x)
    assert.equal(patchPlan(x,x.player)?.next?.grain,undefined,String(change))
    assert.equal(view.goal(x,x.ants[0]),undefined,String(change))
  }
})

test('a recommendation and an existing trail can disagree and either can be absent',()=>{
  const w=restore(earned('evening'))
  play(w,5)
  const s=site(w).sim,a=s.ants[0],f=s.foods[0],p=patchPlan(s,a.id)
  const status=()=>patchPlan(s,a.id).next
  assert.equal(status().grain.direct,false)
  assert.match(status().hint,/South rim could bring a seed. Direct marked/)
  assert.match(view.warning(s,a,true),/Hazel Ave · River N · Sun/)
  for(const [points,label] of [
    [p.bridge.waypoints,'South rim marked.'],[[{x:1200,y:1270}],'Custom trail marked.'],
    [null,'No trail marked.']
  ]){
    command(s,{type:'trail',id:f.id,points})
    assert.equal(status().grain.direct,false)
    assert.ok(status().hint.endsWith(label))
  }
  command(s,{type:'trail',id:f.id,points:p.bridge.waypoints})
  s.lineage.economy.reserve=granary(s)
  assert.equal(status().grain,undefined)
  assert.ok(status().hint.endsWith('South rim marked.'))
  assert.equal(patchPlan(fresh(),a.id).next.grain.direct,true)
})

test('opposing a visible scout takes priority and can change who earns the last seed',()=>{
  const save=earned('evening'),w=restore(save),s=site(w).sim,a=s.ants[0],f=s.foods[0]
  for(let second=0;second<=4;second++){
    assert.ok(watchingScout(s,f))
    assert.match(rivalNote(s),/Call help/)
    assert.equal(view.goal(s,a),undefined)
    const p=patchPlan(s,a.id)
    assert.equal(p.next.grain,undefined)
    assert.match(p.next.hint,/Red is watching/)
    assert.match(view.forecast(s,f,p.direct,false,false).detail,/Rival nearby/)
    play(w,1)
  }
  assert.equal(watchingScout(s,f),false)
  assert.match(view.goal(s,a)[1],/South rim/)
  const uncalled=follow(save,false)
  assert.deepEqual([uncalled.reserve,uncalled.fed,uncalled.protein],[5,4,0])
  assert.ok(uncalled.later>692&&uncalled.later<693)
  for(const call of [1,3]){
    const direct=follow(save,false,5,call),rim=follow(save,true,5,call)
    assert.deepEqual([direct.reserve,rim.reserve,direct.fed,direct.protein],[6,7,3,1])
    assert.equal(direct.log.at(-1).worker,2)
    assert.equal(direct.mine[1].at,uncalled.mine[1].at)
    assert.equal(direct.mine[1].grain,5)
  }
})

test('only changing the mapped pace can put the same direct return on the other side of cooling',()=>{
  const banks=priceBanks()
  assert.deepEqual(banks.map(x=>Math.round(x.second)),[654,659,660,660])
  for(const [i,name] of ['evening','south'].entries()){
    const {mine}=follow(earned(name),false)
    assert.ok(Math.abs(mine[0].at-banks[i].first)<.04)
    assert.ok(Math.abs(mine[1].at-banks[i].second)<.04)
  }
})
