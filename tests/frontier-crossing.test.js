import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,createRegion,migrate,register,snapshot} from '../server/region.js'
import {deck,turn} from '../server/sunrise.js'
import {departure,landings} from '../src/frontier-flight.js'
import {willowFor,compareFord} from '../src/frontier-crossing.js'
import {firstLesson} from '../src/founding-plan.js'
import {parkSeed} from '../src/park.js'
import {loss} from '../src/return-path.js'

// Small records exercise missing and malformed saves. The browser run
// obtains these same examples by walking tests/sunrise-run.js.
function local(){
  const home={id:'home',sim:{history:{firsts:{store:{time:23}}}}}
  const one={worker:1,groundSeed:91,habitat:'creek',name:'Peach',cargo:'sugar',source:{x:2450,y:1550},
    start:2426,end:2466.7,fate:'Delivered',path:[{x:2450,y:1550},{x:2339,y:1380},{x:2339,y:895},{x:1290,y:1183.9},{x:1150,y:1200}]}
  const creek={id:'creek',sim:{sunrise:true,groundSeed:91},memories:[one]}
  return {time:2500,species:'trail',seed:parkSeed,nodes:[home,creek]}
}

test('a Willow return and a later loss stay local, even on a nursery flight',()=>{
  const w=local(),n=w.nodes[1]
  const f=departure(w),m=willowFor(f)
  assert.equal(m.lost,false)
  assert.deepEqual(m.path.slice(1,3),[deck[1],deck[0]])
  assert.deepEqual(m.path.at(-1),{x:474.2,y:167.6})
  const lesson=firstLesson(f,{...register(createRegion()),orderKey:'test'})
  assert.deepEqual(Object.keys(lesson).sort(),['actions','key','species','type'])
  n.memories.push({...n.memories[0],worker:2,start:2486,end:2495,fate:loss.flood,
    path:[{x:2450,y:1550},{x:2320,y:1520.7},{x:1990.9,y:1492.2}]})
  const again=departure(w)
  assert.deepEqual(again,f)
  assert.equal(willowFor(again).lost,true)
  assert.equal(willowFor(again).worker,2)
  assert.equal(willowFor(f).worker,1)
  assert.equal(willowFor(structuredClone(f)),undefined)
  assert.doesNotMatch(JSON.stringify([again,lesson]),/groundSeed|path|Worker|willow|Peach|2450/i)
})

test('wrong ground, an unverified source or an unreliable trace gives no comparison',()=>{
  for(const delta of [
    {habitat:'home'},{name:'Plum'},{fromCache:true},{groundSeed:90},{sampled:true},
    {fate:'Load lost'},{worker:'<img>'},{path:[]},{end:2501},{source:{x:2450,y:1551}},
    {path:[{x:2450,y:1550},{x:'2200',y:1590}]},{path:[{},{}]}
  ]){
    const w=local()
    Object.assign(w.nodes[1].memories[0],delta)
    assert.equal(willowFor(departure(w)),undefined)
  }
  const w=local()
  w.seed++
  assert.equal(willowFor(departure(w)),undefined)
  w.seed--
  w.nodes[1].sim.sunrise=false
  assert.equal(willowFor(departure(w)),undefined)
})

const go=(w,t)=>advance(w,t-w.tick)
function setup(){
  const w=createRegion(42)
  for(const to of [28,32]){
    const p=register(w)
    apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
    apply(w,p,{type:'found',to})
  }
  go(w,106)
  return w
}
function current(w){
  const p=w.players[w.nodes[27].owner-1],s=snapshot(w,p,2)
  const n=s.nodes.find(n=>n.id===28),f=s.grounds.find(f=>f.id===27),a=f.workers[1]
  return {s,n,f,a,hint:()=>compareFord(s,n,f,a)}
}
function move(w,to,{x,y}){
  apply(w,w.players[w.nodes[to-1].owner-1],{type:'forage',to,ground:27,action:'move',x,y})
}
test('watching the falling river opens a shortcut before low water, but waiting too long cedes the seed',()=>{
  const original=setup(),{f,hint}=current(original)
  const seed=f.crops[2]
  assert.equal(hint().wait,8)
  assert.match(hint().straight,/flood takes/)
  assert.match(hint().ledge,/13s round trip/)
  function race(t,bend){
    const w=migrate(structuredClone(original))
    if(t>115){go(w,115);move(w,32,seed)}
    go(w,t)
    assert.equal(current(w).hint().wait,t<114?114-t:undefined)
    move(w,28,bend?turn:seed)
    assert.equal(current(w).hint(),undefined)
    if(t<=115){go(w,115);move(w,32,seed)}
    if(bend){go(w,t+3);move(w,28,seed)}
    go(w,132)
    return [1,3].map(i=>w.grounds[27].workers[i].earned)
  }
  assert.deepEqual(race(113,false),[0,0])
  assert.deepEqual(race(114,false),[1,0])
  assert.deepEqual(race(114,true),[0,1])
  assert.deepEqual(race(116,false),[0,1])
})

test('any change to the proposed crew or order limits the forecast',()=>{
  const {s,n,f,hint}=current(setup()),seed=f.crops[2]
  const other={owner:n.owner+1}
  assert.equal(compareFord(s,n,f,other),undefined)
  assert.equal(compareFord(s,n,{...f,region:'Fair Oaks'}),undefined)
  assert.equal(compareFord(s,{...n,id:32},f),undefined)
  assert.equal(compareFord(s,{...n,guard:1},f),undefined)
  assert.equal(compareFord(s,n,f,{owner:n.owner,auto:true}).wait,undefined)
  seed.until=110
  assert.equal(hint(),undefined)
  delete seed.until
  seed.ready=119
  assert.equal(hint(),undefined)
  seed.ready=112
  assert.equal(hint().straight,'too early')
  assert.match(hint().ledge,/13s round trip/)
  seed.ready=0
  n.family={generation:1,bias:52,brood:{born:110}}
  assert.equal(hint().wait,undefined)
  delete n.family.brood
  assert.equal(hint().worker,2)
  assert.equal(hint().wait,7)
  const held=compareFord(s,n,f,{owner:n.owner,keptFor:1})
  assert.equal(held.worker,1)
  assert.equal(held.wait,8)
})

test('only returning Willow players get a local clue. Closed banks change the advice, never the offers',()=>{
  const w=createRegion(42)
  function join(to){
    const p=register(w)
    apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
    if(to)apply(w,p,{type:'found',to})
    return p
  }
  const p=join()
  const buttons=s=>[...s.matchAll(/\[([^\]]+)\]/g)].map(m=>m[1])
  function landing(region){
    const s=snapshot(w,p,region),show=willow=>landings(s,x=>x,key=>'['+key+']',null,willow)
    assert.doesNotMatch(show(false),/Willow Creek/)
    assert.deepEqual(buttons(show(true)),buttons(show(false)))
    return show(true)
  }
  assert.match(landing(0),/bend from your Willow Creek/)
  assert.match(landing(2),/At Ford, compare/)
  join(28)
  assert.doesNotMatch(landing(0),/Heron reaches/)
  assert.match(landing(2),/Heron reaches the seed without crossing/)
  join(32)
  assert.doesNotMatch(landing(2),/At Ford, compare|Heron reaches/)
})
