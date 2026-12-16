import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {advance,site,visit,order,workers} from '../src/campaign.js'
import {initHistory,recordHistory} from '../src/history.js'
import {step} from '../src/sim.js'
import {initLessons} from '../src/unlocks.js'
import {roseResult} from '../src/turns/rose.js'

function rose(){
  const {s,realm:w}=JSON.parse(gunzipSync(readFileSync(new URL('../src/turns/rose.json.gz',import.meta.url))))
  w.showEverything=true
  site(w).sim=s
  initHistory(s)
  initLessons(s,w)
  const n=site(w,'garden')
  const run={seed:s.seed,localStart:s.time,meals:s.stats.fed,start:w.time}
  function tick(){
    const here=site(w).sim
    step(here)
    recordHistory(here)
    advance(w,1/30)
    return roseResult(run,n,w.time-run.start)
  }
  return {s,w,n,run,tick}
}
test('the two sisters are still alive after one tick of independence and a return to their branch',()=>{
  const {w,n,run,tick}=rose()
  assert.equal(w.tick,2414700)
  assert.ok(visit(w,'home'))
  order(w,'split','garden')
  assert.equal(tick(),undefined)
  assert.equal(n.owner,'kin')
  assert.equal(workers(n.sim),2)
  assert.equal(n.sim.brood.length,5)
  assert.match(roseResult(run,n,360),/^Independent Rose Garden · 2 adults.*No new sister yet/)
  order(w,'steward','garden')
  assert.equal(tick(),undefined)
  assert.equal(n.owner,'us')
  assert.equal(w.active,'garden')
  assert.match(roseResult(run,n,360),/^Rose Garden · 2 adults/)
})
test('a migrant cannot count as local emergence, a recorded birth survives the event rolling off, and a later loss gets its own ending',()=>{
  const {n,s,run}=rose()
  s.issued++
  assert.match(roseResult(run,n,360),/No new sister yet/)
  s.events.push({kind:'birth',time:run.localStart+240,number:111})
  assert.equal(roseResult(run,n,255),undefined)
  s.events=[]
  assert.match(roseResult(run,n,360),/Worker 111 emerged/)
  assert.match(roseResult(run,{...n,owner:'wild'},300),/Worker 111 emerged.*fell afterward/)
  assert.match(roseResult(run,{},310),/fell afterward/)
})
test('empty ground and a replacement colony cannot rescue the first branch',()=>{
  const {run,n}=rose()
  assert.match(roseResult(run,{owner:'wild'},12),/fell before/)
  assert.match(roseResult(run,{...n,sim:{...n.sim,seed:n.sim.seed+1}},24),/fell before/)
})
