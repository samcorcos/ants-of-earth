import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createGame,step,command,worker} from '../src/sim.js'
import {preyFall} from '../src/windfall.js'
import {carriedReport,recruitOrder,recruitSense} from '../src/recruit.js'
import {hatchHint,hatchOrders,huntOrder,huntHTML} from '../src/prey.js'
import {point,dist} from '../src/terrain.js'
import {dump,load} from '../src/save.js'
import {notesHTML,noteCount} from '../src/fieldnotes.js'
import windfall from '../src/mechanics/windfall.view.js'

const wait=(s,condition)=>{
  for(let i=0;i<1800&&!condition();i++)step(s)
  assert.ok(condition(),'Expected the worker to finish this leg')
}
const id=15
const cache=new Map()

// Mechanism control. Place a late colony at its usual entrance with
// Peach #11 as the only ripe host. The prey pulse chooses Moth #16.
// A worker must inspect it and actually walk her report home.
function orchard(mode='gate'){
  if(cache.has(mode))return structuredClone(cache.get(mode))
  const s=createGame(5),a=s.ants[0],f=s.foods[id],t=6600
  Object.assign(s,{time:t,tick:t*30,larvae:0,pupae:0,brood:[],sugar:32,protein:2})
  Object.assign(s.rival,{sugar:32,protein:12})
  for(const b of s.ants)b.career.born=t
  for(const f of s.foods)f.amount=0
  s.foods[10].amount=8
  preyFall(s)
  assert.equal(f.amount,2)
  assert.equal(f.clutch.host,10)
  recruitOrder(s,mode)
  command(s,{type:'move',...point(f)})
  wait(s,()=>s.recruit.memory[a.id]?.[id])
  command(s,{type:'retreat'})
  wait(s,()=>s.recruit.reports[id])
  assert.ok(dist(a,f)>800)
  assert.equal(s.recruit.reports[id].amount,mode==='gate'?1:2)
  assert.equal(s.recruit.reports[id].restUntil,undefined)
  cache.set(mode,structuredClone(s))
  return s
}

function carrier(s){
  const b=worker(s)
  command(s,{type:'role',role:'carrier',id:b.id})
  return b
}

for(const mode of ['gate','old','discovery']){
  test(mode+' dispatch cannot read a distant insect count or a lost clutch',()=>{
    const start=orchard(mode)
    let prior
    for(const change of ['none','last','no clutch']){
      const s=structuredClone(start),f=s.foods[id],b=carrier(s)
      if(change!=='none')f.amount=1
      if(change==='no clutch')delete f.clutch
      const heard=recruitSense(s,b).get(id)
      step(s)
      assert.equal(b.task,'forage')
      assert.equal(b.source,id)
      const decision={heard,path:b.path.map(point),reason:b.reason}
      assert.deepEqual(decision,prior??decision)
      prior=decision
      wait(s,()=>b.task==='home')
      assert.equal(b.load,change==='last'?null:'protein')
      assert.equal(f.amount,change==='no clutch'?0:1)
    }
  })
}

function returning(){
  const s=orchard(),f=s.foods[id],b=carrier(s)
  f.amount=1
  wait(s,()=>b.task==='home'&&dist(b,f)>220)
  assert.match(b.reason,/Leaving the last Moth/)
  assert.match(carriedReport(s,b),/Moth #16.*report a possible hatch/)
  assert.equal(carriedReport(s,s.ants[0]),undefined)
  assert.equal(s.recruit.memory[b.id][id].restUntil,f.clutch.at)
  assert.equal(s.recruit.reports[id].restUntil,undefined)
  assert.doesNotMatch(huntHTML(s),/One insect reported/)
  return s
}

const inbox=(s,a)=>hatchOrders(s,a,(key,label)=>'<button data-act="'+key+'">'+label+'</button>')

test('a reserve warning travels in an empty worker and survives a reload or policy change',()=>{
  const start=returning()
  for(const s of [start,load(dump({s:start})).s]){
    wait(s,()=>s.recruit.reports[id].restUntil)
    const f=s.foods[id]
    assert.equal(s.stats.delivered,0)
    assert.equal(s.recruit.reports[id].restUntil,f.clutch.at)
    const message=huntHTML(s)
    assert.match(message,/One insect reported at #16/)
    // A second loss, a hatch elsewhere and the state of the host are
    // unknown at this entrance. They cannot revoke the delivered news.
    f.amount=0
    delete f.clutch
    s.foods[10].amount=0
    assert.equal(huntHTML(s),message)
    for(const mode of ['old','gate','discovery','gate']){
      recruitOrder(s,mode)
      const probe=structuredClone(s),b=carrier(probe)
      step(probe)
      assert.notEqual(b.source,id)
      assert.match(huntHTML(s),/One insect reported/)
    }
    s.time=s.recruit.reports[id].time+120
    // The count fades before the projected hatch. The dated reminder
    // does not suppress a tester or promise that any insect survived.
    assert.match(huntHTML(s),/Possible hatch in/)
    const b=carrier(s)
    step(s)
    assert.equal(b.source,id)
    s.time=s.recruit.reports[id].restUntil
    assert.match(huntHTML(s),/A hatch may be due/)
    s.time+=45
    assert.doesNotMatch(huntHTML(s),/One insect reported/)
  }
})

test('only a discovered, closer entrance can qualify the hatch reminder',()=>{
  const s=returning(),f=s.foods[id]
  wait(s,()=>s.recruit.reports[id].restUntil)
  const before=huntHTML(s),notice=inbox(s,s.ants[0])
  assert.doesNotMatch(before,/entrance is closer/)
  Object.assign(s.rival,{x:f.x+200,y:f.y,sugar:0,protein:0})
  assert.equal(huntHTML(s),before)
  assert.equal(inbox(s,s.ants[0]),notice)
  s.rival.seen=true
  assert.match(huntHTML(s),/entrance is closer/)
  assert.match(inbox(s,s.ants[0]),/entrance is closer/)
  s.shaft={x:f.x+120,y:f.y}
  assert.equal(huntHTML(s),before)
  assert.equal(inbox(s,s.ants[0]),notice)
})

test('simultaneous claims on two moths leave one breeder and never grant a second load',()=>{
  const s=orchard('old'),b=carrier(s),c=carrier(s)
  step(s)
  assert.equal(b.source,id)
  assert.equal(c.source,id)
  wait(s,()=>b.task==='home'&&c.task==='home')
  assert.equal([b,c].filter(a=>a.load).length,1)
  assert.equal(s.foods[id].amount,1)
})

test('workers spare a moth only on a free, well provisioned trip',()=>{
  const start=returning()
  wait(start,()=>start.recruit.reports[id].restUntil)
  const witness=start.ants.find(a=>a.number===2&&!a.rival)
  command(start,{type:'role',role:'nurse',id:witness.id})
  for(const choice of ['direct','repeat','focus','urgent','pack','harvest']){
    const s=structuredClone(start),f=s.foods[id],a=s.ants[0]
    if(choice==='repeat')command(s,{type:'repeat',id})
    if(choice==='direct')command(s,{type:'food',id})
    if(choice==='focus')command(s,{type:'assign',id})
    if(choice==='urgent')s.protein=1
    if(choice==='pack')s.pledge={state:'packing',source:id,needed:3,packed:0,kind:'protein'}
    if(choice==='harvest')huntOrder(s,'harvest')
    const b=['direct','repeat'].includes(choice)?a:carrier(s)
    wait(s,()=>b.load)
    assert.equal(b.source,id,choice)
    assert.equal(b.load,'protein',choice)
    assert.equal(f.amount,0,choice)
  }
  const s=orchard()
  recruitOrder(s,'classic')
  s.foods[id].amount=1
  const b=carrier(s)
  step(s)
  assert.notEqual(b.source,id)
})

test('a deadline must describe one observed insect within a single breeding interval',()=>{
  const s=returning(),a=s.ants.find(v=>v.number===2&&!v.rival)
  const note=s.recruit.memory[a.id][id]
  for(const restUntil of ['6810',-10,note.time,999999]){
    note.restUntil=restUntil
    assert.throws(()=>load(dump({s})),/Incomplete colony/)
  }
  delete note.restUntil
  s.recruit.reports[10]={amount:1,time:s.time,restUntil:6810}
  assert.throws(()=>load(dump({s})),/Incomplete colony/)
})

test('v6 moth witnesses retain both a rough report and the private exact observation',()=>{
  const raw=gunzipSync(readFileSync(new URL('fixtures/saves/moth-report-v6.json.gz',import.meta.url)))
  const d=JSON.parse(raw)
  assert.equal(d.version,6)
  const before=d.s.recruit
  assert.equal(before.reports[1].worker,1)
  assert.equal(before.reports[1].amount,1)
  assert.ok(before.memory[0][1].amount>1)
  const migrated=load(raw)
  assert.deepEqual(migrated.s.recruit,before)
  before.reports[1].restUntil=80
  before.memory[0][1].restUntil=80
  assert.deepEqual(load(JSON.stringify(d)).s.recruit,migrated.s.recruit)
  for(let i=0;i<1800;i++)step(migrated.s)
  assert.deepEqual(load(dump(migrated)).s.recruit,migrated.s.recruit)
})

function offered(){
  const s=returning()
  wait(s,()=>s.recruit.reports[id].restUntil)
  command(s,{type:'auto'})
  return s
}
const orderKey=(s,a)=>inbox(s,a).match(/data-act="(checkPrey:[^"]+)"/)?.[1]
const inspect=(s,a)=>inbox(s,a).match(/data-act="(inspectFruit:[^"]+)"/)?.[1]

test('the same dated report offers one inspection after a hidden loss or a hatch',()=>{
  const start=offered()
  const hint=hatchHint(start,start.ants[0]),html=inbox(start,start.ants[0])
  assert.equal(hint[2],'orders')
  assert.match(html,/Check once/)
  const key=orderKey(start,start.ants[0])
  let path
  for(const left of [1,0,3]){
    const s=structuredClone(start),a=s.ants[0],f=s.foods[id]
    f.amount=left
    if(left!==1)delete f.clutch
    assert.deepEqual(hatchHint(s,a),hint)
    assert.equal(inbox(s,a),html)
    const others=structuredClone(s.ants.slice(1))
    command(s,{type:'checkPrey',key})
    assert.deepEqual(s.ants.slice(1),others)
    assert.equal(a.auto,false)
    assert.equal(a.task,'forage')
    assert.equal(a.source,id)
    assert.deepEqual(a.path,path??a.path)
    path=a.path.map(point)
    wait(s,()=>a.task!=='forage')
    assert.ok(dist(a,f)<5)
    assert.equal(a.load,left?'protein':null)
    assert.equal(f.amount,Math.max(0,left-1))
    if(!left)assert.equal(s.message,'This patch is empty')
  }
  const a=start.ants[0]
  start.foods[id].amount=0
  command(start,{type:'food',id})
  assert.equal(start.message,'No food available here')
  assert.notEqual(a.task,'forage')
})

test('a stale order never replaces an unrelated obligation or another selected worker',()=>{
  const start=offered(),key=orderKey(start,start.ants[0])
  for(const change of ['load','repeat','alarm','recover','selection','expiry','report','brood',
      'inner','outer','party','escort','packing','cooldown']){
    const s=structuredClone(start),a=s.ants[0]
    if(change==='load')a.load='sugar'
    if(change==='repeat')a.haul={source:10,loads:1}
    if(change==='alarm')s.foods[id].alarm=s.time+30
    if(change==='recover')a.health=.65
    if(change==='selection')s.player=s.ants.find(b=>!b.rival&&b!==a).id
    if(change==='expiry')s.time=s.recruit.reports[id].restUntil+45
    if(change==='report')s.recruit.reports[id].time+=1
    if(change==='brood')a.task='feed'
    if(change==='inner'||change==='outer')s.satellite={[change]:a.id}
    if(change==='party')s.group={members:[{id:a.id}]}
    if(change==='escort')s.group={mode:'follow',lead:a.id,members:[],retry:{id:3}}
    if(change==='packing')s.pledge={state:'packing',emigrant:a.id}
    if(change==='cooldown')a.cooldown=s.time+2
    const before=structuredClone(s.ants)
    command(s,{type:'checkPrey',key})
    assert.deepEqual(s.ants,before,change)
    if(change==='escort')assert.deepEqual(s.group.retry,{id:3})
    if(change!=='report')assert.equal(hatchHint(s,a),undefined,change)
  }
})

test('the one-trip order stays personal through a later alarm and allows Retreat',()=>{
  const start=offered(),key=orderKey(start,start.ants[0])
  for(const retreat of [false,true]){
    const s=structuredClone(start),a=s.ants[0]
    command(s,{type:'checkPrey',key})
    for(let i=0;i<45;i++)step(s)
    s.foods[id].alarm=s.time+30
    if(retreat)command(s,{type:'retreat'})
    const {s:restored}=load(dump({s})),b=restored.ants[0]
    assert.equal(b.auto,false)
    if(retreat){
      assert.equal(b.task,'flee')
      wait(restored,()=>b.task==='idle')
      assert.equal(restored.foods[id].amount,1)
    }else{
      wait(restored,()=>b.load)
      assert.equal(restored.foods[id].amount,0)
    }
  }
})

test('keep urgent tasks ahead of a report and resurface the estimate near its due time',()=>{
  const s=offered(),a=s.ants[0]
  s.protein=6
  assert.match(inbox(s,a),/Auto has enough protein/)
  s.sugar=1
  assert.equal(hatchHint(s,a),undefined)
  s.sugar=32
  s.incursion={}
  assert.equal(hatchHint(s,a),undefined)
  delete s.incursion
  s.focus=s.foods.find(f=>f.kind==='sugar'&&dist(f,s.foods[id])>800).id
  assert.equal(hatchHint(s,a),undefined)
  s.focus=-1
  s.time=s.recruit.reports[id].time+60
  assert.equal(hatchHint(s,a),undefined)
  assert.match(inbox(s,a),/Check once/)
  s.time=s.recruit.reports[id].restUntil-10
  assert.match(hatchHint(s,a)[0],/0:10/)
})

// Geometry controls. Keep the climber's route to the real Peach, moving
// the reported insect far enough away that she cannot inspect both at once.
function twoFruits(){
  const s=offered(),peach=s.foods[10],moth=s.foods[id]
  for(const f of s.foods)if(f.kind==='sugar')f.seen=false
  peach.seen=true
  Object.assign(moth,{x:peach.x+540,y:peach.y})
  Object.assign(s.foods[3],{x:moth.x-310,y:moth.y,seen:true,amount:8})
  return s
}

test('map distance flags candidates without reading the actual host, a new fall or a hidden depletion',()=>{
  const s=twoFruits(),a=s.ants[0],peach=s.foods[10],plum=s.foods[3],moth=s.foods[id]
  const both=inbox(s,a)
  assert.match(both,/Possible host · Plum #4 or #11/)
  assert.match(both,/Inspect #4/)
  // A closer plum can have arrived later. A fruit that was never
  // discovered must not be named just because it is the true host.
  assert.equal(moth.clutch.host,peach.id)
  plum.fell=s.time
  plum.amount=0
  peach.amount=0
  assert.equal(inbox(s,a),both)
  moth.clutch.host=plum.id
  assert.equal(inbox(s,a),both)
  moth.clutch.host=peach.id
  peach.seen=false
  assert.match(inbox(s,a),/Possible host · Plum #4\./)
  assert.doesNotMatch(inbox(s,a),/#11/)
  plum.x=moth.x-800
  assert.equal(inspect(s,a),undefined)
  plum.x=moth.x-799
  assert.match(inbox(s,a),/Inspect #4/)
  delete moth.clutch
  assert.match(inbox(s,a),/Inspect #4/)
})

test('a rush selects that plausible fruit and never recalls another worker to count it',()=>{
  const start=twoFruits()
  const a=start.ants[0],plum=start.foods[3]
  const old=inspect(start,a)
  command(start,{type:'assign',id:10})
  assert.match(hatchHint(start,a)[0],/Possible host · Peach #11/)
  assert.match(inbox(start,a),/Inspect #11/)
  const key=inspect(start,a)
  for(const change of ['order','alarm','worker','load','hold','expired']){
    const s=structuredClone(start),b=s.ants[0]
    if(change==='alarm')s.foods[10].alarm=s.time+60
    if(change==='worker')s.player=s.ants.find(v=>!v.rival&&v!==b).id
    if(change==='load')b.load='sugar'
    if(change==='hold')b.haul={source:plum.id,loads:0}
    if(change==='expired')s.time=s.recruit.reports[id].restUntil
    const before=structuredClone(s.ants)
    command(s,{type:'checkPrey',key:change==='order'?old:key})
    assert.deepEqual(s.ants,before,change)
    assert.equal(s.focus,10)
  }
})

test('walk to the possible host without a pickup and count only from the fruit',()=>{
  const start=twoFruits()
  start.foods[3].seen=false
  for(const b of start.ants)if(b!==start.ants[0])b.auto=false
  const report=inbox(start,start.ants[0])
  let original
  for(const stock of [8,1,0]){
    const s=structuredClone(start),a=s.ants[0],peach=s.foods[10]
    peach.amount=stock
    assert.equal(inbox(s,a),report)
    const others=structuredClone(s.ants.slice(1))
    command(s,{type:'checkPrey',key:inspect(s,a)})
    assert.deepEqual(s.ants.slice(1),others)
    assert.equal(a.auto,false)
    assert.equal(a.task,'move')
    assert.deepEqual(a.path,original??a.path)
    original=a.path.map(point)
    assert.ok(dist(a,peach)>180)
    assert.doesNotMatch(inbox(s,a),/left here/)
    wait(s,()=>a.task==='idle')
    assert.ok(dist(a,peach)<5)
    assert.equal(a.load,null)
    assert.equal(peach.amount,stock)
    assert.match(hatchHint(s,a)[0],new RegExp('Peach #11 · '+stock+' left'))
    assert.match(inbox(s,a),new RegExp(stock+' left here'))
  }
})

test('the supplemental field note explains the model without giving away the real host',()=>{
  const s=twoFruits(),n=noteCount(s),before=notesHTML(s)
  assert.match(before,/What drew the moths/)
  assert.match(before,/timer and exact counts are game rules/)
  delete s.foods[id].clutch
  s.foods[10].amount=0
  assert.equal(notesHTML(s),before)
  delete s.hunt
  assert.equal(noteCount(s),n)
  assert.doesNotMatch(notesHTML(s),/What drew the moths/)
})

test('a live incoming raid takes priority while the hatch would draw the defenders away',()=>{
  const s=twoFruits(),a=s.ants[0]
  const home={id:'home',owner:'us',defense:0,sim:s},away={id:'house',owner:'red'}
  const w={active:'home',nodes:[home,away],trips:[]}
  const hint=()=>windfall.hint(s,a,w)
  const normal=hatchHint(s,a)
  assert.deepEqual(hint(),normal)
  w.trips.push({kind:'theft',field:true,duration:45,progress:0,from:'house',to:'home'})
  assert.equal(hint()[0],'Raid · Red in 25s')
  assert.equal(hint()[2],'groupPanel')
  home.defense=1
  assert.deepEqual(hint(),normal)
  s.shaft={x:100,y:100}
  assert.equal(hint()[2],'groupPanel')
  away.owner='wild'
  assert.deepEqual(hint(),normal)
  away.owner='red'
  s.incursion={}
  assert.equal(hint(),undefined)
})
