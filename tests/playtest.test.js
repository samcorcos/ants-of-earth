import test from 'node:test'
import assert from 'node:assert/strict'
import {timeline} from './replay.js'
import {study,studyControl} from '../src/playtest.js'

test('opt-in session ignores private input, records pauses separately and requires a fresh departure',t=>{
  let ms=0,store
  t.mock.method(performance,'now',()=>ms)
  globalThis.localStorage={getItem:()=>store,setItem:(_,value)=>store=value,removeItem:()=>store=null}
  t.after(()=>{delete globalThis.localStorage})
  const a={id:0,number:1,x:0,y:0,task:'drive'}
  const s={seed:42,stats:{delivered:0,lost:0},tick:0,ants:[a],player:0,home:{x:0,y:0},foods:[{x:300,y:0}]}
  assert.equal(study,null)
  studyControl('toggle',s)
  study.key(s,'MyPrivateText')
  study.click(s,'inspect:MyPrivateText')
  study.frame(s,false)
  ms=10000
  study.frame(s,true)
  ms=45000
  study.frame(s,false)
  s.stats.lost++
  s.sighting={}
  a.y=250
  study.watch(s)
  const b={id:3,number:2,auto:true,task:'forage'}
  s.ants.push(b)
  study.watch(s)
  study.panel(s,'inspect',b)
  ms=65000
  study.frame(s,false)
  assert.ok(!store.includes('"idle"'))
  a.y=0
  study.watch(s)
  a.y=200
  study.watch(s)
  ms=105000
  study.frame(s,false)
  studyControl('toggle',s)
  assert.equal(study,null)
  assert.ok(!store.includes('MyPrivateText'))
  const log=JSON.parse(store).events
  for(const kind of ['pause','idle','death','rival','attention','solo'])assert.equal(log.filter(e=>e.kind===kind).length,1)
  assert.equal(log.find(e=>e.kind==='pause').seconds,35)
  assert.deepEqual(log.filter(e=>e.kind==='offLine').map(e=>e.afterSolo),[false,true])
  studyControl('clear',s)
  assert.equal(store,null)
})

test('timeline separates wall time, simulation ticks, nest visits and actual restarts',()=>{
  const events=['start','offLine','solo','offLine','restore','visit','restart','delivery']
    .map((kind,i)=>({kind,tick:120*i,wall:i,seed:42,afterSolo:i>2}))
  const report=timeline({version:1,events})
  assert.match(report,/Off line 0:01 after solo departure \(0:04 game time\)/)
  assert.match(report,/Restored save/)
  assert.match(report,/Nest change/)
  assert.match(report,/Attempt 2/)
  assert.match(report,/0:07 \| 0:28 \| First delivery/)
  assert.doesNotMatch(report,/Attempt 3/)
  assert.throws(()=>timeline({version:2,events}))
})
