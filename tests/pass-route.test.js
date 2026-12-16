import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {command,step} from '../src/sim.js'
import {advance,site} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {load,dump} from '../src/save.js'
import {chooseTrip,firstTripHTML} from '../src/first-trip.js'
import {handoffMessage} from '../src/handoff.js'

const earned=gunzipSync(readFileSync(new URL('fixtures/saves/first-trip-v6.json.gz',import.meta.url))).toString()
function open(raw=earned){
  const d=load(raw),w=d.realm,s=site(w).sim=d.s
  return {w,s,a:s.ants[0],f:s.foods[0]}
}
function play({s,w},seconds){
  while(w.tick<seconds*30){
    step(s,1/30)
    advance(w,1/30)
    recordHistory(s)
  }
  return s.ants.find(a=>!a.rival&&a.number===2)
}
function save({s,w}){
  delete site(w).sim
  return dump({s,realm:w})
}
test('she inherits a route after a reload, never the earlier receipts or cargo',()=>{
  const start=open()
  assert.match(firstTripHTML(start.s),/Repeat Peach #1 · 5 left/)
  assert.match(firstTripHTML(start.s),/Find protein for the hungry larva/)
  assert.doesNotMatch(firstTripHTML(start.s),/so she can nurse/)
  assert.match(chooseTrip(start.s,0,true),/take the peach run/)
  const game=open(save(start)),{s,a,f}=game
  const before=f.amount,first=play(game,181)
  assert.equal(s.player,a.id)
  assert.equal(a.haul,undefined)
  assert.equal(s.lastHaul.worker,1)
  assert.equal(s.lastHaul.reason,'Passed to Worker 02')
  assert.deepEqual(first.haul,{source:0,loads:0})
  assert.match(handoffMessage(s,first,{}),/repeating the peach run/)
  assert.ok(f.amount<=before)
  const reload=open(save(game))
  command(reload.s,{type:'dig',queue:true})
  const b=play(reload,226)
  assert.equal(reload.s.rooms,1)
  assert.equal(reload.a.career.dug,1)
  assert.ok(b.career.delivered>=2)
  assert.equal(b.career.firstTrip.patch,'peach')
  assert.equal(b.career.firstTrip.manual,false)
  assert.ok(reload.s.lastHaul?.reason==='Patch empty'||b.haul?.source===0)
})

test('a single trip or an alarm keeps the mother trail from transferring',()=>{
  for(const choice of ['once','alarm','free']){
    const state=open(),{s,f}=state
    chooseTrip(s,0,true)
    if(choice==='once')chooseTrip(s,0)
    if(choice==='free')chooseTrip(s,-1)
    if(choice==='alarm')f.alarm=240
    const b=play(state,181)
    assert.equal(b.haul,undefined)
    assert.notEqual(s.lastHaul?.reason,'Passed to Worker 02')
    if(choice==='once')assert.equal(b.source,0)
    if(choice==='alarm')assert.equal(s.firstTrip.blocked,'alarmed')
    if(choice==='free')assert.equal(s.firstTrip,undefined)
  }
})
test('a route lesson never cancels a later chamber order',()=>{
  const state=open(),{s,a}=state
  chooseTrip(s,0,true)
  command(s,{type:'dig',queue:true})
  const b=play(state,197)
  assert.equal(b.haul?.source,0)
  assert.equal(a.career.dug,1)
  assert.equal(s.rooms,1)
})
test('a single remaining portion or an untried route cannot be promised on Repeat',()=>{
  for(const key of ['last','fresh']){
    const {s,a,f}=open()
    if(key==='last')f.amount=1
    else a.haul.loads=0
    assert.doesNotMatch(firstTripHTML(s),/Repeat Peach/)
    chooseTrip(s,0,true)
    assert.deepEqual(s.firstTrip,{source:0,name:'Peach'})
  }
  const old=JSON.parse(earned)
  old.s.firstTrip.repeat=true
  assert.equal(load(JSON.stringify(old)).s.firstTrip.repeat,undefined)
  const invalid=load(earned)
  invalid.s.firstTrip.repeat='yes'
  assert.throws(()=>load(dump(invalid)),/Incomplete colony save/)
})
