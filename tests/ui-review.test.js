import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign} from '../src/campaign.js'
import {mature} from './mature.js'
import {ordersHTML} from '../src/orders.js'
import {openingHTML} from '../src/opening.js'
import {trafficHTML} from '../src/traffic.js'

const fixture=mature().s
campaign(fixture)

test('a lone sugar source surfaces after any focus without changing patch numbers',()=>{
  const s=structuredClone(fixture)
  const fruit=s.foods.findLast(f=>f.kind==='sugar')
  for(const f of s.foods){
    f.seen=f===fruit||f.kind==='protein'
    f.amount=3
  }
  const patches=structuredClone(s.foods)
  const rows=()=>Array.from(ordersHTML(s,()=>'').matchAll(/data-site="(\d+)"/g),m=>Number(m[1]))
  s.focus=-1
  assert.equal(rows()[0],fruit.id)
  assert.match(ordersHTML(s,()=>''),/Only known sugar/)
  const prey=s.foods.findLast(f=>f.kind==='protein')
  s.focus=prey.id
  assert.deepEqual(rows().slice(0,2),[prey.id,fruit.id])
  assert.deepEqual(s.foods,patches)
  s.foods.find(f=>f!==fruit&&f.kind==='sugar').seen=true
  assert.doesNotMatch(ordersHTML(s,()=>''),/Only known sugar/)
})

test('mature Orders keeps old reports accessible while foregrounding active work',()=>{
  const s=structuredClone(fixture)
  assert.match(openingHTML(s),/<details><summary>Assign a two-minute shift/)
  s.opening={number:2,role:'scout',start:s.time,active:true,finds:1}
  assert.doesNotMatch(openingHTML(s),/<details>/)
  Object.assign(s.opening,{active:false,ended:s.time,sugarBefore:s.sugar,reason:'Shift complete',fed:2})
  assert.doesNotMatch(openingHTML(s),/<details>/)
  s.time+=46
  assert.match(openingHTML(s),/<details><summary>Last shift report.*Shift complete/)
  s.queue={last:s.time,peak:3,delay:.5,active:0,cause:'Narrow trail'}
  assert.match(trafficHTML(s),/<details><summary>Traffic cleared.*Narrow trail/)
  s.queue.active=1
  assert.doesNotMatch(trafficHTML(s),/<details>/)
  assert.match(trafficHTML(s),/yielding now/)
})

import {createGame} from '../src/sim.js'
import {prepareHabitat} from '../src/ecology.js'
import {atlasView,goalText,habitatGoal,initLessons,unlocks} from '../src/unlocks.js'

test('field instructions fit the card and leave the counters to Habitat orders',()=>{
  for(const id of ['garden','house','creek','desert','forest','coast']){
    const s=createGame(42)
    prepareHabitat(s,id)
    for(const age of [0,60,95,105,120])for(const watch of [false,true]){
      Object.assign(s.ecology,{age,secured:watch,policy:watch,rose:{fresh:watch}})
      const body=habitatGoal(s)
      assert.ok(body.length>0&&body.length<=140,body)
      assert.ok(body.split('·').length<=2,body)
      assert.equal(goalText(body),body)
    }
  }
  const long='Carry this load back before the rain. '+('5 aphids · 0 eaten · 1/6 drops. '.repeat(6))
  assert.ok(goalText(long).length<=140)
  assert.ok(!goalText(long).includes('·'))
})

test('a daughter needs a chamber to open logistics, summer gates shared play even with the shortcut',()=>{
  const s=createGame(42),w=campaign(s)
  initLessons(s,w)
  const view=()=>unlocks(s,w)
  assert.equal(view().atlas,false)
  w.unlocked=true
  assert.deepEqual(atlasView(w,view()).nodes.map(n=>n.id),['home','garden','house'])
  const garden=w.nodes.find(n=>n.id==='garden')
  garden.sim=createGame(33)
  garden.owner='us'
  assert.equal(view().network,false)
  garden.sim.rooms=1
  assert.equal(view().network,true)
  assert.equal(atlasView(w,view()).nodes.length,7)
  w.showEverything=true
  assert.equal(view().summer,true)
  assert.equal(view().frontier,false)
  const matureWorld=campaign(structuredClone(fixture))
  assert.equal(unlocks(matureWorld.nodes[0].sim,matureWorld).frontier,true)
  assert.equal(unlocks(matureWorld.nodes[0].sim,matureWorld).all,true)
})

import {searchHTML} from '../src/search.js'
import {recruitHTML} from '../src/recruit.js'
import {standingOrders} from '../src/orders.js'

test('every scouting and recruitment mode names a consequence before selection',()=>{
  for(const [html,mode,n] of [[searchHTML(fixture),'search',5],[recruitHTML(fixture),'recruit',4]]){
    const options=Array.from(html.matchAll(new RegExp('<button data-act="'+mode+':([^"]+)"[^>]*>[^<]+<span class="detail">([^<]+)</span></button>','g')))
    assert.equal(options.length,n)
    const outcomes=options.map(([,id,choice])=>{
      assert.ok(choice.length>=20&&choice.length<75,id+' '+choice)
      return choice
    })
    assert.equal(new Set(outcomes).size,n)
  }
})

test('standing orders only offer a relay with two free haulers',()=>{
  const s=structuredClone(fixture)
  Object.assign(s.foods[0],{seen:true,taught:true,amount:5})
  const workers=s.ants.filter(a=>a.id!==s.player&&!a.rival)
  for(const a of workers)Object.assign(a,{auto:false,task:'idle',role:'general',load:null,health:1})
  const panel=()=>standingOrders(s,()=>'',searchHTML(s))
  assert.doesNotMatch(panel(),/Fruit relay/)
  workers[0].auto=true
  assert.doesNotMatch(panel(),/Fruit relay/)
  workers[1].auto=true
  assert.match(panel(),/Fruit relay/)
})

test('before a focus, the colony command names the alarm risk and lost work',()=>{
  const s=structuredClone(fixture)
  s.focus=-1
  const before=ordersHTML(s,(key,label)=>'<button data-act="'+key+'">'+label+'</button>')
  assert.match(before,/data-act="focus:\d+">Send colony<span>Ignores alarms/)
  assert.match(before,/Spare workers stop scouting and escorting\. Specialists keep their roles\./)
  assert.match(before,/Auto target 36 sugar/)
  s.reserve=32
  assert.match(ordersHTML(s,()=>''),/Fixed target 32 sugar/)
})
import {reserveControls} from '../src/expedition.js'
test('each reserve change describes its cost relative to the active order',()=>{
  const sim=structuredClone(fixture)
  const view=()=>reserveControls({id:'home',sim})
  assert.match(view(),/Auto target 36 sugar.*Fix at 32 sugar · Less buffer/)
  sim.reserve=32
  assert.match(view(),/Fix at 12 sugar · Less buffer.*Resume Auto \(36\) · More trips/)
  sim.reserve=12
  assert.match(view(),/Fix at 32 sugar · More trips now, less fruit later/)
  sim.ants=sim.ants.filter(a=>!a.rival).slice(0,6)
  assert.match(view(),/Resume Auto \(22\) · More trips/)
  sim.reserve=32
  assert.match(view(),/Resume Auto \(22\) · Less buffer/)
})

import {nurseryReadout} from '../src/early-nursery.js'
import park from '../src/mechanics/park.view.js'

test('the clocks beneath the instruction do not restore a list of counters',()=>{
  const s=createGame(42)
  campaign(s)
  const clocks=nurseryReadout(s,()=>'03:00')
  assert.match(clocks,/Pupa 02.*03:00.*Larva 03.*Needs protein/)
  assert.equal(goalText('Move ·soon· before dusk.'),'Move, soon, before dusk.')
  for(const time of [0,60]){
    const forecast=park.warning({time},{x:1350,y:1240},true)
    assert.match(forecast,/in \d+s\. Edit in Orders/)
    assert.ok((clocks+forecast).split('·').length<=2)
  }
})

import {nestClick,nestTargets} from '../src/nest.js'
import {covered} from '../src/clearance.js'

test('compact view keeps the entrance and nursery reachable beside active cards',()=>{
  const s=createGame(42)
  campaign(s)
  s.rooms=1
  // Rectangles from a 1024 × 768 browser at 125% and 150% scale.
  for(const [w,h,rects] of [
    [819,614,[[6,68,358,159],[14,220,218,420]]],
    [683,512,[[6,68,300,153],[498,56,676,168]]],
    [683,512,[[6,68,184,199],[448,56,676,179],[171,342,512,412]]],
    [640,420,[[6,55,172,186],[453,56,633,262]]]
  ]){
    const areas=rects.map(([left,top,right,bottom])=>({left,top,right,bottom}))
    const labels=nestTargets(s,w,h,areas)
    for(const p of labels){
      assert.equal(covered(p.x,p.y,56,18,areas),false,w+' '+p.title)
      assert.equal(nestClick(s,p.x,p.y,w,h,areas)?.type,p.labelAction||p.type,w+' '+p.title)
    }
  }
})
