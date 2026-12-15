import {visit,site} from '../src/campaign.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {command,step} from '../src/sim.js'
import {load,dump} from '../src/save.js'
import {dist} from '../src/terrain.js'
import {pullHTML} from '../src/drag.js'

const snapshot=readFileSync(new URL('./fixtures/saves/beetle.json',import.meta.url),'utf8')
function yard(){return load(snapshot).s}
function wait(s,ready,seconds=60){
  for(let i=0;i<seconds*30&&!ready();i++)step(s)
  assert.ok(ready(),s.message)
}
function reload(s){
  const data=load(snapshot)
  data.s=s
  return load(dump(data)).s
}
const send=(s,key='2')=>command(s,{type:'drag',key})
const crew=s=>s.ants.filter(a=>a.grip)

test('two grips meet before a single piece leaves, reload keeps both and all three portions count once',()=>{
  let s=yard()
  const start=s.foods[2].amount,loads=s.stats.delivered
  send(s)
  assert.equal(s.drag.step,'meet')
  assert.equal(s.foods[2].amount,start)
  s=reload(s)
  wait(s,()=>s.drag?.step==='pull')
  assert.equal(s.foods[2].amount,start-3)
  for(let i=0;i<90;i++){
    step(s)
    const [a,b]=crew(s)
    assert.ok(Math.abs(dist(a,b)-58)<.01)
    assert.ok(Math.abs((a.x+b.x)/2-s.drag.x)<.01)
    assert.equal(a.load,null)
  }
  s=reload(s)
  wait(s,()=>s.drag?.step==='cut')
  assert.equal(s.stats.delivered,loads)
  s=reload(s)
  wait(s,()=>s.scrap)
  assert.equal(crew(s).length,0)
  s=reload(s)
  wait(s,()=>s.stats.delivered>=loads+3)
  assert.equal(s.foods[2].amount,start-3)
  assert.ok(!s.drag&&!s.fragment&&!s.scrap)
})

test('a paused recall releases both without losing food or forcing a trip outside',()=>{
  const s=yard(),start=s.foods[2].amount
  send(s)
  send(s,'cancel')
  assert.ok(!s.drag&&!s.fragment)
  assert.equal(crew(s).length,0)
  assert.ok(pullHTML(s,key=>key).includes('drag:cut-2'))
  send(s,'cut-2')
  wait(s,()=>s.foods[2].amount<start)
  assert.equal(s.foods[2].amount,start-2)
  assert.ok(!s.drag)
})

test('a stranded piece can be recovered after a reload without taking a second piece',()=>{
  let s=yard()
  send(s)
  wait(s,()=>s.drag?.step==='pull')
  const left=s.foods[2].amount
  send(s,'cancel')
  s=reload(s)
  assert.ok(s.fragment&&!s.drag)
  send(s,'rescue')
  assert.ok(s.drag?.recover)
  s=reload(s)
  wait(s,()=>s.scrap)
  assert.equal(s.foods[2].amount,left)
  assert.ok(!s.fragment)
})

test('an abandoned piece expires after 45 seconds, never on the source patch',()=>{
  const s=yard()
  send(s)
  wait(s,()=>s.drag?.step==='pull')
  const left=s.foods[2].amount
  command(s,{type:'switch',id:s.drag.ids[0]})
  assert.ok(s.fragment)
  const until=s.fragment.until
  wait(s,()=>!s.fragment)
  assert.ok(s.time>=until)
  send(s,'rescue')
  assert.ok(!s.drag&&s.foods[2].amount<=left)
})

test('leaving for a daughter while watching the pair does not release either grip',()=>{
  const {s,realm:w}=load(snapshot)
  site(w).sim=s
  const other=site(w,'garden')
  other.owner='us'
  other.sim=yard()
  send(s)
  command(s,{type:'follow',id:s.drag.ids[0]})
  wait(s,()=>s.drag?.step==='pull')
  assert.ok(visit(w,'garden'))
  wait(s,()=>s.scrap)
  assert.ok(!s.fragment)
})

test('partial team, broken source and malformed gate notes cannot become active saves',()=>{
  const s=yard()
  send(s)
  wait(s,()=>s.drag?.step==='pull')
  function invalid(change){
    const copy=structuredClone(s)
    change(copy)
    assert.throws(()=>reload(copy),/Incomplete colony save/)
  }
  invalid(copy=>delete crew(copy)[0].grip)
  invalid(copy=>{delete copy.drag;for(const a of crew(copy))delete a.grip})
  invalid(copy=>copy.drag.ids[0]='missing')
  invalid(copy=>delete copy.foods[copy.drag.source].amount)
  invalid(copy=>copy.foods[copy.drag.source].id='unknown')
  wait(s,()=>s.scrap)
  invalid(copy=>copy.lastDrag='note')
  invalid(copy=>copy.scrap.worker=-1)
})

test('a worker lost at the end of a tick leaves a recoverable interrupted pull',()=>{
  let s=yard()
  send(s)
  wait(s,()=>s.drag?.step==='pull')
  const lost=crew(s).find(a=>a.id===s.player)
  lost.career.life=1
  wait(s,()=>!s.ants.includes(lost),2)
  assert.equal(s.drag.step,'pull')
  assert.equal(crew(s).length,1)
  const left=s.foods[2].amount
  s=reload(s)
  step(s)
  assert.ok(!s.drag&&s.fragment)
  assert.equal(crew(s).length,0)
  assert.equal(s.foods[2].amount,left)
})
