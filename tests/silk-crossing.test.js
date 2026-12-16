import {test} from 'node:test'
import assert from 'node:assert/strict'
import {command,createGame} from '../src/sim.js'
import {prepareHabitat} from '../src/ecology.js'
import {planRoute} from '../src/trail.js'
import {point} from '../src/terrain.js'
import {webRisk} from '../src/webs.js'
import {ordersHTML} from '../src/orders.js'
import {webHint,webHTML} from '../src/mechanics/webs.view.js'

// Isolate the terrain and web position from tests/rose-spillover.js.
// These fixtures test labels. The full replay makes the actual silk.
function crossing(){
  const s=createGame(3571893427,'oak',31598)
  prepareHabitat(s,'garden')
  for(const i of [0,17])s.foods[i].seen=true
  s.web={x:1380.32,y:1156.16,source:17,born:0,ready:16,losses:0,clearing:0}
  return s
}
const marker={x:1240,y:1020}
const read=s=>[webHint(s),webHTML(s)]

test('Orders offers each known intersecting route, and removes only the one the player has diverted',()=>{
  const s=crossing()
  const before=JSON.stringify(s),html=webHTML(s)
  assert.match(html,/Several routes cross/)
  assert.equal(webHint(s)[2],'orders')
  assert.match(html,/plan:0">Reroute Peach #1</)
  assert.match(html,/plan:17">Reroute Plum #18</)
  assert.equal(JSON.stringify(s),before)
  command(s,{type:'trail',id:0,points:[marker]})
  assert.equal(webRisk(s,s.foods[0].planned.path),false)
  const one=webHTML(s)
  assert.doesNotMatch(one,/plan:0"|Several routes/)
  assert.match(one,/plan:17"/)
  command(s,{type:'trail',id:17,points:[marker]})
  assert.doesNotMatch(webHTML(s),/Reroute/)
  command(s,{type:'trail',id:0,points:null})
  assert.match(webHTML(s),/plan:0"/)
})

test('a new mark leaves a carrier on the old line until the player bends her actual return',()=>{
  const s=crossing(),a=s.ants[0],f=s.foods[0]
  Object.assign(a,point(f),{source:0,load:'sugar',task:'home',job:'deposit',
    target:point(s.home),path:planRoute(s,f).path.slice().reverse().slice(1)})
  command(s,{type:'trail',id:0,points:[marker]})
  assert.match(webHint(s)[1],/Worker 01 is returning with peach/)
  assert.equal(webHint(s)[2],'orders')
  assert.match(webHTML(s),/watch:0">Follow Worker 01/)
  s.satellite={outer:a.id}
  assert.doesNotMatch(webHTML(s),/Follow Worker/)
  delete s.satellite
  assert.doesNotMatch(webHTML(s),/plan:0"/)
  command(s,{type:'bend',...marker})
  assert.equal(webRisk(s,[a,...a.path]),false)
  assert.doesNotMatch(webHint(s)[1],/Worker 01/)
  assert.doesNotMatch(webHTML(s),/Follow Worker/)
})

test('unseen patches, visitors, rival itineraries and invisible webs do not reveal a crossing',()=>{
  const s=crossing(),f=s.foods[0],red=s.ants.find(a=>a.rival)
  f.seen=false
  const before=read(s)
  assert.doesNotMatch(before.join(' '),/Peach|plan:0"/i)
  Object.assign(red,point(f),{source:0,load:'sugar',task:'home',path:[point(s.web)]})
  Object.assign(f,{name:'Mystery',amount:0,planned:{points:[marker]}})
  s.web.visits=20
  assert.deepEqual(read(s),before)
  s.ants.push({...red,rival:false,visiting:true})
  for(const field of ['task','source','path','load','target'])
    Object.defineProperty(red,field,{get(){assert.fail('Hidden Red '+field)}})
  Object.defineProperty(f,'amount',{get(){assert.fail('Unseen food count')}})
  assert.deepEqual(read(s),before)
  s.ants[0].inside=true
  s.ants.at(-1).inside=true
  assert.deepEqual(read(s),[null,''])
})

test('the short Orders cue follows the displayed plan and disappears when the web leaves view',()=>{
  const s=crossing()
  const details=id=>ordersHTML(s,(key,label)=>label).split('data-site="'+id+'"')[1]?.split('</span></span>')[0]||''
  assert.match(details(0),/s · Crosses web/)
  assert.match(details(17),/s · Crosses web/)
  command(s,{type:'trail',id:0,points:[marker]})
  assert.doesNotMatch(details(0),/Crosses web/)
  assert.match(details(17),/Crosses web/)
  s.ants[0].inside=true
  assert.doesNotMatch(details(17),/Crosses web/)
  s.ants[0].inside=false
  s.foods[17].seen=false
  assert.equal(details(17),'')
})

test('an outward trip gets an earlier warning, only while its planner still crosses',()=>{
  const s=crossing(),a=s.ants[0]
  Object.assign(a,{task:'forage',source:0,auto:true})
  assert.match(webHint(s)[1],/Worker 01 is heading for peach/)
  assert.match(webHTML(s),/watch:0">Follow Worker 01/)
  command(s,{type:'trail',id:0,points:[marker]})
  assert.doesNotMatch(webHint(s)[1],/heading for peach/)
  assert.doesNotMatch(webHTML(s),/Follow Worker/)
  command(s,{type:'trail',id:0,points:null})
  s.foods[0].seen=false
  assert.doesNotMatch(webHint(s)[1],/peach/)
})
