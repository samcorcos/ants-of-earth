import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,worker,command} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {lockedHint} from '../src/unlocks.js'
import {inspectorHTML,colonyHTML} from '../src/roles.js'
import {rivalSense,rivalSnagged} from '../src/rival.js'
import {visibleWeb,redLoss,webRisk,stepWeb} from '../src/webs.js'
import web,{webHint,webHTML} from '../src/mechanics/webs.view.js'

const copy=s=>JSON.parse(JSON.stringify(s))
function play(s,seconds,until){
  for(let i=0;i<seconds*30;i++){
    step(s)
    tickHabitat(s)
    if(until?.(s))return
  }
}
function scout(seed=2,pressure=false){
  const s=createGame(seed)
  prepareHabitat(s,'garden')
  if(pressure){
    // Isolate the crowded return line of an established Red nest.
    // No assigned jobs, food placement, encounters or silk are scripted.
    for(let i=2;i<7;i++)worker(s,true)
    s.climate={level:1}
    Object.assign(s.rival,{sugar:8,protein:6})
  }
  const f=s.foods[6]
  command(s,{type:'move',x:f.x-120,y:f.y+70})
  if(pressure)play(s,34)
  else play(s,105,s=>s.web)
  assert.equal(s.web.source,f.id)
  assert.ok(s.web.visits>=4)
  assert.ok(f.seen&&visibleWeb(s))
  assert.equal(s.stats.delivered,0)
  return s
}
function strike(s){
  play(s,40,s=>s.web?.losses)
  assert.equal(s.web.losses,1)
  assert.equal(s.spider.lost,0,'the home colony did not lose a load')
}

test('a real Red carrier must bring her warning home, then the colony can recover',()=>{
  const s=scout()
  strike(s)
  assert.match(webHint(s)[1],/Red lost/)
  const a=s.ants.find(a=>a.rival&&a.reports[6]?.avoid>s.time)
  assert.ok(a.visible&&!a.inside&&!a.load&&a.health<1)
  const until=a.reports[6].avoid
  assert.equal(until,s.time+35)
  assert.equal(a.reports[6].defeat,undefined)
  assert.equal(s.rival.intel.board[6].avoid,undefined)
  const restored=copy(s)
  for(const state of [s,restored]){
    play(state,5)
    const messenger=state.ants.find(b=>b.id===a.id)
    assert.equal(state.rival.intel.board[6].avoid,until)
    assert.equal(rivalSense(state,messenger).has(6),false)
    play(state,70)
    assert.ok(!state.web)
    assert.ok(state.foods[6].amount<10,'Red harvested the patch again')
  }
  assert.deepEqual(copy(s),copy(restored))
})

test('a delayed warning changes a forager crossing, even at identical food counts',()=>{
  const s=scout()
  strike(s)
  const silent=copy(s)
  // Ablate only the report. Both carriers have already lost the same load.
  const a=silent.ants.find(a=>a.rival&&a.reports[6]?.avoid>silent.time)
  delete a.reports[6].avoid
  for(const state of [s,silent]){
    play(state,10)
    assert.equal(state.foods[6].amount,10)
    command(state,{type:'food',id:6})
    play(state,55)
  }
  assert.equal(s.stats.delivered,1)
  assert.equal(silent.stats.delivered,0)
  assert.equal(silent.ants[0].career.escapes,1)
})

test('take the gap or wait for silk, depending on visible traffic along the same approach',()=>{
  for(const seed of [63,64]){
    const rush=scout(seed,true),wait=copy(rush)
    assert.equal(rush.tick,34*30)
    assert.equal(rush.foods[6].amount,8)
    assert.match(webHint(rush)[1],seed===64?/way is open/:/2 Red workers moving/)
    if(seed===63)assert.ok(web.below(rush,rush.foods[6]))
    const attempt=state=>{
      command(state,{type:'food',id:6})
      play(state,150-state.time)
      return state.stats.delivered
    }
    strike(wait)
    assert.equal(wait.foods[6].amount,seed===64?1:2)
    assert.deepEqual([attempt(rush),attempt(wait)],seed===64?[1,0]:[0,1])
    assert.equal((seed===64?wait:rush).ants[0].career.escapes,1)
  }
})

test('the pressure clue follows visible motion and never reads the orders of a Red worker',()=>{
  const s=scout(63,true),hint=webHint(s)
  for(const a of s.ants.filter(a=>a.rival)){
    a.target=s.home
    a.task='scout'
    a.source=3
  }
  assert.deepEqual(webHint(s),hint)
  for(const a of s.ants.filter(a=>a.rival))a.visible=false
  assert.doesNotMatch(webHint(s)[1],/Red/)
})

test('Red traffic keeps attracting silk after the scout leaves, with no distant announcement',()=>{
  const s=createGame(2)
  prepareHabitat(s,'garden')
  const f=s.foods[6]
  command(s,{type:'move',x:f.x-120,y:f.y+70})
  play(s,50)
  assert.ok(f.seen&&!s.web)
  command(s,{type:'move',...s.home})
  play(s,50,s=>s.web)
  assert.equal(s.web.source,6)
  assert.ok(!visibleWeb(s))
  assert.ok(!s.events.some(e=>e.text.includes('Spider spinning')))
  strike(s)
  assert.ok(!s.events.some(e=>e.text===redLoss))
})

test('leaving the area hides the silk, its reset and news of the Red loss',()=>{
  const s=scout()
  command(s,{type:'move',...s.home})
  strike(s)
  assert.ok(s.ants.some(a=>a.rival&&a.reports[6]?.avoid>s.time))
  assert.ok(!visibleWeb(s))
  assert.equal(webHint(s),null)
  assert.equal(webHTML(s),'')
  assert.equal(web.hit(s,s.web),undefined)
  assert.equal(web.loadedMove(s),'')
  assert.equal(webRisk(s,[s.web]),false)
  assert.ok(!s.events.some(e=>e.text===redLoss))
})

test('an unseen silk loss cannot refresh remote food counts, shorten avoidance or brief visitors',()=>{
  const s=createGame(42),a=s.ants[1]
  a.source=6
  s.time=120
  const original={amount:3,at:10,avoid:200,defeat:80}
  a.reports={6:original}
  rivalSnagged(s,a)
  assert.deepEqual(a.reports[6],original)
  a.visiting=true
  s.time=250
  rivalSnagged(s,a)
  assert.deepEqual(a.reports[6],original)
})

test('a map discovery cannot change traffic, the web, a snag or the returning warning',()=>{
  const s=createGame(2)
  prepareHabitat(s,'garden')
  const mapped=copy(s)
  mapped.foods[6].seen=true
  for(const state of [s,mapped]){
    // Leave the first worker at home. No contact, no witnessed alarm.
    play(state,105,s=>s.web)
    assert.equal(state.tick,77*30)
    assert.equal(state.web.source,6)
    assert.equal(visibleWeb(state),undefined)
    strike(state)
    assert.equal(state.tick,93.4*30)
    play(state,10)
    assert.ok(state.rival.intel.board[6].avoid>state.time)
    assert.equal(state.rival.stats.delivered,11)
    assert.ok(!state.events.some(e=>/Spider|silk/.test(e.text)))
  }
  assert.ok(!s.foods[6].seen)
  mapped.foods[6].seen=false
  assert.deepEqual(copy(s),copy(mapped))
})

test('an earlier undiscovered moth route can draw the only spider away from the peach',()=>{
  const s=createGame(12)
  prepareHabitat(s,'garden')
  const f=s.foods[6]
  command(s,{type:'move',x:f.x-120,y:f.y+70})
  play(s,105,s=>s.web)
  assert.equal(s.web.source,7)
  assert.ok(f.seen&&!s.foods[7].seen)
  assert.ok(!visibleWeb(s))
  play(s,65)
  assert.ok(!s.web)
  assert.equal(s.spider.built,1)
  assert.equal(s.spider.abandoned,1)
  assert.ok(!s.events.some(e=>/spider|silk/i.test(e.text)))
})

test('a worker can see silk before she identifies its source',()=>{
  const s=createGame(2)
  prepareHabitat(s,'garden')
  const f=s.foods[6]
  command(s,{type:'move',x:f.x-280,y:f.y-30})
  play(s,105,s=>s.web)
  assert.equal(visibleWeb(s).source,6)
  assert.ok(!f.seen)
  assert.match(s.message,/Spider spinning across a busy trail/)
  assert.doesNotMatch(s.message,/Peach/i)
  assert.doesNotMatch(webHTML(s),/Peach|plan:6/i)
  const before=[webHTML(s),webHint(s)]
  Object.assign(f,{name:'Mystery',amount:0})
  s.web.visits=12
  assert.deepEqual([webHTML(s),webHint(s)],before)
})

test('a hidden loss makes no difference to Orders access, route warnings or worker advice',()=>{
  const s=createGame(2)
  prepareHabitat(s,'garden')
  play(s,105,s=>s.web?.losses)
  assert.equal(s.web.losses,1)
  const path=[s.web,s.foods[6]],w={nodes:[],trips:[]}
  const label=(...parts)=>parts.join(' ')
  const read=()=>[
    lockedHint(s,w,'orders',s.ants[0]),
    web.routeWarning(s,path),web.loadedMove(s),
    inspectorHTML(s,s.ants[0],label),colonyHTML(s,label,label)
  ]
  const observed=read()
  assert.match(observed[0],/Dig a chamber/)
  assert.equal(observed[1],'')
  assert.equal(observed[2],'')
  s.web=null
  assert.deepEqual(read(),observed)
})

test('a carrier on the edge of sight does not identify a hidden hazard',()=>{
  const s=createGame(2)
  prepareHabitat(s,'garden')
  const a=s.ants[1]
  Object.assign(a,{x:s.home.x+310,y:s.home.y,load:'sugar',source:6,visible:true})
  s.web={x:s.home.x+345,y:s.home.y,ready:0,last:0,ends:86,losses:0}
  stepWeb(s)
  assert.ok(!a.load&&a.visible)
  assert.ok(!visibleWeb(s))
  assert.ok(!s.events.some(e=>e.text===redLoss))
})
