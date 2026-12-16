// Synthetic pavement colony, one ordinary pickup and deposit per sister.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command, createGame, step, worker} from '../src/sim.js'
import {createLineage, traits} from '../src/lineage.js'
import {meshPace,redirectMarkedReturn} from '../src/trail-path.js'
import {startRoad,roadHint} from '../src/living-road.js'
import {dist} from '../src/terrain.js'
import {dump, load} from '../src/save.js'

function returnTrip(route, redirect, changePlan=false){
  let s=createGame(42)
  s.lineage=createLineage('trail')
  s.foods[0].seen=true
  s.sugar=25
  startRoad({start:0,attempt:1},[{sim:s}])
  const marker={x:1220,y:850}
  command(s,{type:'trail',id:0,points:[marker]})
  for(const number of [1,2]){
    if(number===2) command(s,{type:'switch',id:worker(s).id})
    command(s,{type:'repeat',id:0})
    const ant=()=>s.ants.find(a=>a.id===s.player)
    let nearest=Infinity
    const until=predicate=>{
      for(let t=0;t<30*70&&!predicate();t++){
        step(s)
        traits(s,1/30)
        if(ant().load)nearest=Math.min(nearest,dist(ant(),marker))
      }
      assert.ok(predicate(),ant().reason)
    }
    until(()=>!!ant().load)
    assert.ok(ant().path.some(p=>dist(p,marker)<1),'the queued return has the bend')
    if(changePlan&&number===2) command(s,{type:'trail',id:0,points:[]})
    if(number===2&&route?.door){
      until(()=>dist(ant(),s.home)<=route.door)
      assert.equal(ant().inside,false)
      assert.equal(ant().path.length,1)
      command(s,{type:'home'})
      assert.equal(ant().tripRecord.marked,true)
    }
    if(number===redirect){
      const proof=ant().tripRecord
      const mesh={...s,pathId:'mesh',pathStarted:5,pathEarned:true,trailPractice:{started:5,fast:s.time+60}}
      assert.equal(meshPace(mesh,ant()),1.25)
      assert.match(roadHint(s,ant()),/shortcut/)
      command(s,route)
      assert.equal(proof.marked,false)
      assert.match(roadHint(s,ant()),/Off the marked trail/)
      if(route.type==='retreat'){
        until(()=>ant().task==='idle')
        command(s,{type:'home'})
      }
      assert.equal(meshPace(mesh,ant()),1)
    }
    s=load(dump({s})).s
    until(()=>ant().career.delivered===1)
    if(number===1) command(s,{type:"releaseHaul",id:ant().id})
    assert.equal(s.lineage.economy.runs,number-(redirect!=null&&redirect<=number?1:0))
    assert.equal(s.stats.delivered,number,'pantry and carrier still receive the real load')
    if(number===redirect) assert.ok(nearest>150,'the worker skipped the marked bend')
    else assert.ok(nearest<1,'the worker took the marked bend')
  }
  return s.road.shared
}

test('a follower that takes the same marked bend still shares it after a reload',()=>{
  assert.match(returnTrip(),/#1 then #2/)
})

test('Home on the last few steps to the same entrance still shares the trail',()=>{
  for(const door of [40,15,3])assert.match(returnTrip({door}),/#1 then #2/)
})

test('editing the next plan leaves a real in-flight marked return eligible',()=>{
  assert.match(returnTrip(null,null,true),/#1 then #2/)
})

for(const [description,order] of [['H',{type:'home'}],['a new bend',{type:'bend',x:1460,y:1280}],['Retreat and Home',{type:'retreat'}]]){
  for(const [number,who] of [[1,'teacher'],[2,'follower']]){
    test('Living Road cannot count a '+who+' who skips the marked return using '+description,()=>{
      assert.equal(returnTrip(order,number),undefined)
    })
  }
}


test('the same remaining walk keeps its credit through a straight stop or a duplicate point',()=>{
  const at=x=>({x,y:10})
  const a={...at(5),task:'home',path:[at(5),at(12),at(20),{x:20,y:30}],tripRecord:{marked:true}}
  redirectMarkedReturn(a,[at(20),{x:20,y:30}])
  assert.equal(a.tripRecord.marked,true)
  redirectMarkedReturn(a,[at(20),at(12),at(20),{x:20,y:30}])
  assert.equal(a.tripRecord.marked,false,'a reversal is real travel')
})
