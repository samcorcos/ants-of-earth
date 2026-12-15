import {test} from 'node:test'
import assert from 'node:assert/strict'
import {trailDelivery,stepPath,meshPace,rushAvailable} from '../src/trail-path.js'
import {choosePath} from '../src/paths.js'

function yard(){
  return {time:0,seed:42,sugar:10,ants:[{id:0,number:1},{id:1,number:2}],lineage:{species:'trail'},
    foods:[{id:0,name:'Peach'},{id:1,name:'Plum'}]}
}
function start(id){
  const w={species:'trail',time:0,nodes:['Oak','Rose'].map(name=>({name,owner:'us',sim:yard()}))}
  choosePath(w,id)
  return [w,...w.nodes.map(n=>n.sim)]
}
function send(s,index=0,source=0,extra={}){
  const a=s.ants[index]
  if(a.haul?.source!==source)a.haul={source}
  trailDelivery(s,{started:s.pathStarted,source,marked:true,repeat:true,placed:0,...extra},a)
}
test('trunk requires the same order and worker twice at two living nests',()=>{
  const [w,a,b]=start('trunk')
  send(a)
  send(a,1)
  send(a,0,0,{marked:false})
  send(a,0,0,{placed:2})
  assert.ok(!a.trailPractice.story)
  send(a,0,0,{placed:2})
  assert.ok(a.trailPractice.story)
  assert.ok(!rushAvailable(a))
  send(b)
  send(b)
  b.over=true
  stepPath(w,w.path)
  assert.equal(w.path.completed,undefined)
  b.over=false
  stepPath(w,w.path)
  assert.equal(w.path.completed,0)
  a.pathEarned=true
  assert.ok(rushAvailable(a))
  a.sugar=7
  assert.ok(!rushAvailable(a))
  a.sugar=8
  a.time=90
  assert.ok(!rushAvailable(a))
})

test('switching while paused invalidates partial training and in-flight trips',()=>{
  const [w,a]=start('trunk')
  const started=a.pathStarted
  send(a)
  choosePath(w,'leave')
  choosePath(w,'mesh')
  choosePath(w,'trunk')
  send(a,0,0,{started})
  send(a)
  assert.ok(!a.trailPractice.story)
  send(a)
  assert.ok(a.trailPractice.story)
})

test('mesh requires two workers on different routes within a minute and pays only for fresh boosts',()=>{
  const [,a]=start('mesh')
  send(a)
  send(a,0,1)
  send(a,1,1)
  assert.ok(!a.trailPractice.story)
  a.time=61
  send(a)
  assert.ok(!a.trailPractice.story)
  a.time=121
  send(a,1,1)
  assert.ok(a.trailPractice.story)
  assert.equal(a.sugar,10)
  a.pathEarned=true
  const carrier={load:'sugar',tripRecord:{marked:true}}
  send(a)
  send(a,1,1)
  assert.equal(meshPace(a,carrier),1.25)
  assert.equal(meshPace(a,{...carrier,rival:true}),1)
  assert.equal(meshPace(a,{...carrier,load:null}),1)
  send(a)
  send(a,1,1)
  assert.equal(a.sugar,9)
  a.time+=45
  a.sugar=6
  send(a)
  send(a,1,1)
  assert.equal(meshPace(a,carrier),1)
  assert.equal(a.sugar,6)
})
