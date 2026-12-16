import test from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame} from '../src/sim.js'
import {prepareHabitat} from '../src/ecology.js'
import {dump,load} from '../src/save.js'
import {point} from '../src/terrain.js'
import {planRoute} from '../src/trail.js'
import {stepWeb,visibleWeb,webRisk} from '../src/webs.js'
import {webHint,webHTML} from '../src/mechanics/webs.view.js'

// Isolate four actual laden passages from the food at the far end.
// Repeated frames of a single laden trip must still count just once.
function passages(red,amount,elapsed=4){
  const s=createGame(42)
  prepareHabitat(s,'garden')
  const a=s.ants.find(a=>!!a.rival===red)
  const gate=red?s.rival:s.home
  const f=s.foods[red?6:0]
  f.seen=!red
  if(amount==null)Object.defineProperty(f,'amount',{get(){assert.fail('Read remote stock')}})
  else f.amount=amount
  Object.assign(a,{x:gate.x+190,y:gate.y,moving:true,source:f.id,inside:false})
  if(red)for(const b of s.ants)if(!b.rival)b.inside=true
  for(let i=0;i<4;i++){
    s.time=i*elapsed
    a.load='sugar'
    for(let j=0;j<3;j++)stepWeb(s)
    if(i<3)assert.ok(!s.web)
    a.load=null
    stepWeb(s)
  }
  return s
}
for(const red of [false,true]){
  test((red?'Red':'our')+' last passing load attracts silk independently of stock at the source',()=>{
    const full=passages(red,6),bare=passages(red,0),hidden=passages(red,null)
    assert.equal(full.web?.visits,4)
    assert.deepEqual(bare.web,full.web)
    assert.deepEqual(hidden.web,full.web)
    assert.deepEqual(bare.events,full.events)
    if(red){
      assert.equal(visibleWeb(hidden),undefined)
      assert.equal(webHint(hidden),null)
      assert.equal(webHTML(hidden),'')
      assert.ok(!hidden.events.some(e=>/Spider|silk/.test(e.text)))
    }
    assert.ok(!passages(red,0,30).web)
  })
}
test('the original route can vanish from Orders while the last load still needs a bend',()=>{
  const s=createGame(3571893427,'oak',31598)
  prepareHabitat(s,'garden')
  const a=s.ants[0],f=s.foods[0]
  f.seen=true
  Object.assign(a,point(f),{source:f.id,load:'sugar',task:'home',job:'deposit',
    target:point(s.home),path:planRoute(s,f).path.slice().reverse().slice(1)})
  s.web={x:1380.32,y:1156.16,source:f.id,born:0,ready:16,losses:0,clearing:0}
  f.amount=0
  assert.ok(webRisk(s,[a,...a.path]))
  assert.match(webHint(s)[1],/Worker 01.*right-click a bend/)
  assert.match(webHTML(s),/Follow Worker 01/)
  assert.doesNotMatch(webHTML(s),/plan:0"/)
  f.seen=false
  assert.doesNotMatch(webHTML(s),/Peach|Follow Worker/i)
  f.seen=true
  command(s,{type:'bend',x:1240,y:1020})
  assert.ok(!webRisk(s,[a,...a.path]))
  assert.doesNotMatch(webHTML(s),/Follow Worker/)
})

test('changing bends or resuming a carried drop cannot turn one walk into a crowd',()=>{
  let s=createGame(42)
  prepareHabitat(s,'garden')
  const f=s.foods[3]
  f.seen=true
  f.amount=0
  Object.assign(s.ants[0],{x:s.home.x-190,y:s.home.y,load:'sugar',source:f.id,
    task:'home',job:'deposit',target:point(s.home)})
  for(let i=0;i<9;i++){
    command(s,{type:'bend',x:s.home.x-120,y:s.home.y+(i%2?15:-15)})
    s.time+=.2
    s.tick+=6
    s.ants[0].moving=true
    stepWeb(s)
    assert.equal(s.spider.traces.length,1)
    assert.equal(s.spider.built,0)
    s=load(dump({s})).s
  }
})
