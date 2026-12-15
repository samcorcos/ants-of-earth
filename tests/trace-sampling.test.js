import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {site} from '../src/campaign.js'
import {recordTrace} from '../src/tracememory.js'
import {load} from '../src/save.js'

test('a replacement carrier cannot hide a loss while two sisters pull a shared load',()=>{
  const {s,realm:w}=load(readFileSync(new URL('./fixtures/saves/pulling-v4.json',import.meta.url)))
  const n=site(w)
  n.sim=s
  const record=()=>{w.tick++;w.time+=1/30;recordTrace(w,n)}
  const carrier=(id)=>({...s.ants[0],id,number:id+1,rival:false,inside:false,grip:false,
    x:s.foods[0].x,y:s.foods[0].y,load:'sugar',source:0})
  s.ants.push(carrier(4001))
  record()
  const pair=s.traceRuns.team
  assert.ok(pair)
  s.ants.pop()
  s.ants.push(carrier(4002))
  record()
  assert.equal(n.memories.at(-1).fate,'Carrier lost')
  assert.equal(n.memories.at(-1).worker,4002)
  assert.equal(s.traceRuns.team,pair)
  assert.deepEqual(Object.keys(s.traceRuns),['4002','team'])
  // Restore between a second removal and the next recording pass.
  s.ants.pop()
  s.traceRuns=JSON.parse(JSON.stringify(s.traceRuns))
  record()
  assert.equal(n.memories.at(-1).worker,4003)
  assert.equal(n.memories.at(-1).fate,'Carrier lost')
  assert.deepEqual(Object.keys(s.traceRuns),['team'])
})
