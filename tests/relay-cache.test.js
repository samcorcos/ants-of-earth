import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site} from '../src/campaign.js'
import {dump,load} from '../src/save.js'
import {readiness,relocate,settle} from '../src/migration.js'
import {inboundSugar} from '../src/cargo.js'
import {sugarStatus} from '../src/economy.js'
import {sugarHTML} from '../src/sugar.js'
import {reservePause} from '../src/reasons.js'
import {webHint} from '../src/mechanics/webs.view.js'
import {createGame,worker,step,command,canBend} from '../src/sim.js'
import {dist,point} from '../src/terrain.js'
import {relayOffer,satelliteOrder,satelliteHTML} from '../src/satellite.js'
import {helpResponder,freeForager,freeTender,onRelay} from '../src/staffing.js'
import {colonyHTML} from '../src/roles.js'

function yard(){
  const s=createGame(42),realm=campaign(s)
  s.ants=s.ants.filter(a=>!a.rival)
  s.sugar=18
  const a=s.ants[0],b=worker(s),c=worker(s)
  const f=s.foods[3]
  Object.assign(f,{seen:true,taught:true,amount:20,x:470,y:1160})
  const mark=(...points)=>command(s,{type:'trail',id:f.id,points})
  const open=()=>satelliteOrder(s,'3-at-1')
  const until=(test,limit=80)=>{
    for(let i=0;i<limit*30&&!test();i++)step(s)
    assert.ok(test())
  }
  return {s,a,b,c,f,realm,mark,open,until}
}

test('a marked turn splits the walked path into two paid legs. A new plan cannot move it',()=>{
  const {s,f,realm,mark,open,until}=yard()
  mark({x:820,y:970},{x:740,y:1050})
  const before=structuredClone(s)
  const offer=relayOffer(s,f)
  assert.deepEqual(s,before)
  assert.deepEqual(offer.sites.map(row=>row.mark),[0,1,2])
  const chosen=offer.sites[1]
  assert.deepEqual(chosen.cache,f.planned.points[0])
  assert.ok(chosen.pick>0&&chosen.haul>0)
  assert.match(open(),/picks fruit/)
  const r=s.satellite
  assert.equal(offer.picker.id,r.outer)
  assert.equal(offer.porter.id,r.inner)
  assert.deepEqual(r.innerPath.concat(r.outerPath.slice(1)),f.planned.path)
  assert.deepEqual(r.innerPath.at(-1),r.cache)
  assert.deepEqual(r.outerPath[0],r.cache)
  assert.deepEqual(r.cache,chosen.cache)
  mark({x:900,y:1370})
  assert.notDeepEqual(r.cache,f.planned.points[0])
  const old=structuredClone(r)
  delete site(realm).sim
  const restored=load(dump({s,realm})).s
  assert.deepEqual(restored.satellite,old)
  const {picker,porter}=offer
  const start=s.stats.delivered
  until(()=>r.loads.length>0||r.passed)
  assert.equal(s.stats.delivered,start)
  assert.ok(dist(picker,r.cache)<2)
  until(()=>r.passed===1)
  assert.equal(porter.load,'sugar')
  assert.equal(s.stats.delivered,start)
  until(()=>porter.career.delivered===1)
  assert.equal(s.stats.delivered,start+1)
  const elapsed=s.tick-restored.tick
  for(let i=0;i<elapsed;i++)step(restored)
  assert.deepEqual(restored.satellite,r)
  assert.equal(restored.sugar,s.sugar)
})

test('forecast prices the slower circuit, including the pantry only for the porter',()=>{
  const {s,f,mark}=yard()
  mark({x:1040,y:1200},{x:580,y:1160})
  const [usual,close,far]=relayOffer(s,f).sites
  assert.ok(close.pick>usual.pick&&close.haul<usual.haul)
  assert.ok(far.pick<usual.pick&&far.haul>usual.haul)
  assert.ok(close.haul>5)
  assert.ok(Math.max(usual.pick,usual.haul)<Math.max(far.pick,far.haul))
})

test('a removed, unknown or endpoint mark never commandeers a worker or falls back to Auto',()=>{
  const {s,f,mark,open}=yard()
  for(const word of ['3-at-0','3-at-1','3-at-9','3-at-1-extra','3-at-NaN']){
    const old=structuredClone(s.ants)
    satelliteOrder(s,word)
    assert.deepEqual(s.ants,old)
    assert.ok(!s.satellite)
  }
  mark(point(s.home))
  open()
  assert.ok(!s.satellite)
  mark(point(f))
  open()
  assert.ok(!s.satellite)
})

test('a cache warning requires local witnesses. Neither the crew nor a hidden rival changes',()=>{
  const {s,f,mark}=yard()
  mark({x:923,y:1042})
  const red=worker(s,true)
  const cache=relayOffer(s,f).sites[1].cache
  const text=()=>satelliteHTML(s,(id,label)=>'['+id+']'+label)
  Object.assign(red,{...cache,visible:false})
  const hidden=text()
  assert.match(hidden,/satellite:3-at-1/)
  assert.doesNotMatch(hidden,/Red at cache/)
  red.visible=true
  assert.match(text(),/Red at cache/)
  red.x=cache.x+40
  assert.match(text(),/Red near cache/)
  red.x=cache.x+110
  assert.doesNotMatch(text(),/Red near cache/)
  red.x=cache.x+97
  Object.defineProperty(red,'target',{get(){assert.fail('unobserved destination')}})
  assert.match(text(),/Red near cache/)
  red.visible=false
  assert.equal(text(),hidden)
  assert.ok(!s.satellite)
})

test('the picker and porter are real staffing costs even while empty or waiting',()=>{
  const {s,a,b,c,mark,open,until}=yard()
  mark({x:871,y:944})
  open()
  const r=s.satellite
  assert.ok(r)
  assert.equal(helpResponder(s,a),undefined)
  for(const x of [b,c]){
    assert.equal(freeTender(s,x),false)
    assert.equal(freeForager(s,x),false)
    assert.equal(onRelay(s,x),true)
  }
  const roster=colonyHTML(s,()=>'',html=>html)
  assert.match(roster,/0 can nurse/)
  assert.match(roster,/Relay picker/)
  assert.match(roster,/Relay porter/)
  step(s)
  const crew=structuredClone([b,c])
  command(s,{type:'help'})
  assert.deepEqual([b,c],crew)
  command(s,{type:'assign',id:-1})
  assert.deepEqual([b,c],crew)
  until(()=>r.passed>0)
  satelliteOrder(s,'stop')
  until(()=>!s.satellite)
  assert.equal(onRelay(s,b),false)
  assert.equal(onRelay(s,c),false)
})

test('the last pickup stays on the board after the former picker leaves',()=>{
  const {s,mark,open}=yard()
  mark({x:871,y:944})
  open()
  const r=s.satellite
  const board=()=>satelliteHTML(s,(key,label)=>label)
  assert.match(board(),/picks ·/)
  r.loads.push({})
  satelliteOrder(s,'stop')
  assert.doesNotMatch(board(),/picks ·|Watch picker/)
  s.ants=s.ants.filter(a=>a.id!==r.outer)
  step(s)
  assert.match(board(),/Finishing.*1\/2 cached.*Watch porter/)
})

test('after Stop only the picker’s old load is reserved, even on another trip to the same fruit',()=>{
  const {s:start,mark,open,until}=yard()
  mark({x:520,y:1180})
  open()
  const first=start.satellite,outer=start.ants.find(a=>a.id===first.outer)
  // Keep the porter walking while the picker brings a second load.
  start.ants.find(a=>a.id===first.inner).x=3100
  until(()=>first.loads.length===1&&outer.load)
  satelliteOrder(start,'stop')
  const {s}=load(dump({s:start})),r=s.satellite,f=s.foods[r.source]
  const a=s.ants.find(b=>b.id===r.outer)
  const wait=test=>{
    for(let i=0;i<30*30&&!test();i++)step(s)
    assert.ok(test())
  }
  command(s,{type:'follow',id:a.id})
  const repeat={type:'repeat',id:f.id},bend={type:'bend',x:600,y:1260}
  const held=a.path
  // The first crew member already delivered one cache load. Her
  // next load is bound for the same stack, never the pantry.
  assert.equal(inboundSugar(s),'')
  assert.match(sugarStatus(s),/No worker/)
  assert.ok(onRelay(s,a))
  assert.equal(canBend(s,a),false)
  command(s,repeat)
  command(s,{type:'move',...point(f),scentId:f.id,queue:true})
  command(s,bend)
  assert.ok(!a.afterDrop&&!a.haul&&a.load)
  assert.equal(a.path,held)
  s.web={...r.cache,source:f.id,ready:0,ends:s.time+30}
  assert.match(webHint(s)[1],/last trip/)
  delete s.web
  wait(()=>!a.load)
  assert.equal(a.career.relayed,2)
  assert.ok(!onRelay(s,a))
  // A resident can compare with a newcomer only on ordinary fruit runs.
  const from={id:'garden',name:'Garden',owner:'us',sim:createGame(43)}
  campaign(from.sim)
  worker(from.sim)
  worker(from.sim)
  const to={id:'home',name:'Oak',owner:'us',sim:s}
  s.rooms=1
  s.capacity=7
  assert.equal(readiness(from,to,1),'')
  settle(from,to,{...relocate(from,to,1),duration:40})
  const newcomer=s.ants.find(b=>b.origin==='Garden')
  command(s,{type:'role',id:newcomer.id,role:'nurse'})
  command(s,repeat)
  assert.equal(a.haul?.source,f.id)
  wait(()=>a.load)
  assert.equal(s.satellite,r)
  assert.deepEqual(a.target,point(s.home))
  assert.ok(canBend(s,a))
  assert.match(inboundSugar(s),/carries sugar/)
  assert.match(sugarStatus(s),/is carrying sugar/)
  const low={...s,sugar:0}
  assert.match(sugarHTML(low),/Bring the sugar load home/)
  assert.match(reservePause(low,{auto:true,task:'idle',reason:'Supplies inbound'}).why,/bringing sugar home/)
  s.web={...r.cache,source:f.id,ready:0,ends:s.time+30}
  assert.match(webHint(s)[1],/right-click a bend/)
  delete s.web
  command(s,bend)
  const path=a.path
  assert.ok(path.some(p=>dist(p,bend)<1))
  command(s,{type:'dig'})
  assert.equal(a.path,path)
  assert.equal(a.afterDrop?.type,'dig')
  wait(()=>a.career.delivered)
  assert.equal(a.career.delivered,1)
  assert.equal(a.fruitRun?.sugar,2)
  assert.equal(f.amount+r.loads.length+s.stats.delivered,20)
})
