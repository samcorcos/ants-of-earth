import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step,worker} from '../src/sim.js'
import {prepareHabitat,tickHabitat} from '../src/ecology.js'
import {planRoute} from '../src/trail.js'
import {dist,point} from '../src/terrain.js'
import {stepWeb,webRisk} from '../src/webs.js'
import {webHint,webHTML} from '../src/mechanics/webs.view.js'
import {habitatView,mechanicHint} from '../src/mechanics/view.js'
import {createHash} from 'node:crypto'

function garden(){
  const s=createGame(42)
  prepareHabitat(s,'garden')
  s.foods[0].seen=true
  return s
}

function play(s,seconds,until){
  for(let i=0;i<seconds*30;i++){
    step(s)
    tickHabitat(s,1/30)
    if(until?.())break
  }
}

function busy(){
  const s=garden()
  Object.assign(s,{sugar:5,protein:1,rooms:2,capacity:10,reserve:32})
  worker(s)
  command(s,{type:'assign',id:0})
  command(s,{type:'auto'})
  play(s,90,()=>s.web)
  assert.equal(s.web.source,0)
  return s
}

test('registered web matches the original saved route, warning and lost load',()=>{
  const s=JSON.parse(JSON.stringify(busy()))
  const view=habitatView(s)
  assert.equal(view.hideFood(s.foods[3]),true)
  assert.deepEqual(view.hit(s,s.web),{type:'move',x:s.web.x,y:s.web.y})
  assert.match(view.routeWarning(s,[s.web]),/Crosses web/)
  assert.deepEqual(mechanicHint(s,s.ants[0],'hazard'),webHint(s))
  play(s,30)
  assert.equal(s.spider.lost,1)
  assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),
    '209dba4057fcfbf30e9f477c43a285097fb87658b54492239689fa815803fc38')
})

test('empty ground and one laden worker lingering on the line never attract a spider',()=>{
  const outside=createGame()
  const before=structuredClone(outside)
  stepWeb(outside)
  assert.deepEqual(outside,before)
  const s=garden()
  // Keep this stretch of ground empty on both sides.
  for(const a of s.ants)a.auto=false
  play(s,9)
  assert.equal(s.spider.traces.length,0)
  const a=s.ants[0]
  Object.assign(a,{x:1370,y:1140,load:'sugar',source:0,moving:true})
  for(let i=0;i<100;i++)stepWeb(s)
  assert.equal(s.spider.traces.length,1)
  assert.ok(!s.web)
  assert.equal(webHint(s),null)
  assert.equal(webHTML(s),'')
})

test('the web follows observed traffic on a hand-drawn detour, never the unused direct path',()=>{
  const s=garden(),f=s.foods[0]
  const bend={x:1380,y:960}
  command(s,{type:'trail',id:0,points:[bend]})
  command(s,{type:'assign',id:0})
  command(s,{type:'auto'})
  s.reserve=32
  worker(s)
  play(s,90,()=>s.web)
  assert.ok(s.web)
  assert.equal(webRisk(s,f.planned.path),true)
  assert.equal(webRisk(s,planRoute(s,f).path),false)
  assert.match(webHTML(s),/plan:0/)
  assert.match(webHint(s)[0],/Spider spinning/)
  assert.equal(s.web.visits,4)
  assert.equal(s.spider.lost,0)
})

test('on the same garden, paying for a bend or a guard keeps a real load that the direct line loses',()=>{
  const s=busy(),f=s.foods[0]
  const bent=structuredClone(s),patrol=structuredClone(s)
  assert.ok(webRisk(s,planRoute(s,f).path))
  command(bent,{type:'trail',id:0,points:[{x:1380,y:960}]})
  command(patrol,{type:'role',role:'guard',id:patrol.player})
  assert.equal(webRisk(s,bent.foods[0].planned.path),false)
  assert.ok(planRoute(s,f).seconds<planRoute(s,f,bent.foods[0].planned.points).seconds)
  for(const state of [s,bent,patrol])play(state,104-state.time)
  assert.equal(s.spider.lost,1)
  assert.equal(bent.spider.lost,0)
  assert.equal(bent.spider.abandoned,1)
  assert.equal(patrol.spider.lost,0)
  assert.equal(patrol.spider.cleared,1)
  assert.equal(bent.sugar,s.sugar+2)
  assert.equal(patrol.sugar,s.sugar+2)
})

test('an empty worker can clear the web personally, with her other work on hold',()=>{
  const s=busy()
  const a=worker(s)
  command(s,{type:'switch',id:a.id})
  command(s,{type:'move',...point(s.web)})
  play(s,12,()=>s.web?.clearing>=2)
  assert.ok(dist(a,s.web)<56)
  assert.match(webHint(s)[0],/Breaking silk/)
  const copy=JSON.parse(JSON.stringify(s))
  for(const world of [s,copy])play(world,5)
  assert.equal(s.web,null)
  assert.equal(s.spider.cleared,1)
  assert.equal(a.auto,false)
  assert.deepEqual(s,copy)
})

test('a carrier gets advance warning, loses the load on contact, and the same web cannot hit a pair twice',()=>{
  const s=busy()
  const w=s.web
  const [a,b]=s.ants.filter(a=>!a.rival)
  for(const ant of [a,b])Object.assign(ant,point(w),{load:'sugar',task:'home',job:'deposit',health:1})
  s.time=w.ready-.01
  stepWeb(s)
  assert.ok(a.load&&b.load)
  s.time=w.ready
  stepWeb(s)
  assert.equal(a.load,null)
  assert.equal(a.job,'enter')
  assert.equal(a.health,.85)
  assert.equal(b.load,'sugar')
  assert.equal(s.spider.lost,1)
  assert.match(webHint(s)[0],/resetting/)
  s.ecology.phase='Rain'
  stepWeb(s)
  assert.equal(s.web,null)
  assert.match(s.message,/Rain/)
})

test('only a click on the spider warns a carrier to go home before clearing silk',()=>{
  const s=busy(),view=habitatView(s)
  const target=view.hit(s,s.web)
  assert.match(view.loadedMove(s,target),/Deliver your load/)
  assert.equal(view.loadedMove(s,{type:'move',...s.rival}),'')
})
