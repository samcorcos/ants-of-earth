// node tests/heat-story.js [--save /tmp/heat.json]
// Replay the same starting position under today's worker rules.
// To re-earn the original through commands see PLAYTESTS.md (2026-12-15).
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {parseArgs} from 'node:util'
import {build} from 'esbuild'
import {step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {advance,site,order} from '../src/campaign.js'
import {raidClock,timeLeft} from '../src/raids.js'

const {values}=parseArgs({options:{save:{type:'string'}}})

function tick(s,w){
  step(s)
  recordHistory(s)
  advance(w,1/30)
}

function checkStart(raw){
  // Commit 668b7a87a601c5685ddb6839bc06586182af5bc2 earned these bytes.
  assert.equal(createHash('sha256').update(raw).digest('hex'),
    '1c93e0e04075db0d26af93c4883d3452fd65048b9acc0b1909a6fbf3dc3e3f7f')
  const {s,realm:w}=JSON.parse(raw)
  assert.equal(Math.round(w.time),1500)
  assert.equal(w.active,'home')
  assert.ok(s.history.holding)
  assert.equal(s.sugar,7)
  assert.equal(s.ants.filter(a=>!a.rival).length,10)
  assert.deepEqual(s.foods.filter(f=>f.seen&&f.amount&&f.kind==='sugar').map(f=>[f.name,f.amount]),[['Plum',3],['Peach',29]])
  const raid=w.trips.find(t=>t.kind==='theft'&&t.to==='home')
  assert.equal(raidClock(s,raid),'Red in 16s')
  assert.equal(timeLeft(raid),36)
  assert.match(heat.story,/Red enters in 16s and can steal sugar at 36s/)
}

// Load the same compressed bytes and outcome logic as the offline client.
const bundled=await build({entryPoints:['src/turns/heat.js'],bundle:true,write:false,format:'esm',target:'es2020',loader:{'.gz':'binary'}})
const {heat,heatResult}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'))
const stored=gunzipSync(heat.bytes).toString()

checkStart(stored)
if(values.save)writeFileSync(values.save,stored)

function replay(raw,key){
  const {s,realm:w}=JSON.parse(raw)
  site(w).sim=s
  const run={start:w.time}
  if(key==='guard')order(w,'defend','home')
  if(key==='plum')command(s,{type:'assign',id:8})
  if(key==='peach')command(s,{type:'assign',id:12})
  if(key==='personal')command(s,{type:'food',id:12})
  let result,elapsed,entry,minimum=s.sugar
  for(let i=0;i<120*30;i++){
    tick(s,w)
    if(s.incursion)entry??=Math.round(w.time-run.start)
    minimum=Math.min(minimum,s.sugar)
    if(!result){
      result=heatResult(run,w)
      if(result)elapsed=Math.round(w.time-run.start)
    }
  }
  assert.ok(result,key)
  assert.equal(s.history.won,['auto','plum','personal'].includes(key),key)
  if(key==='peach')assert.match(result,/Red took 6 sugar/)
  if(key==='guard')assert.match(result,/guard post/)
  if(key==='auto'){
    assert.equal(entry,16)
    assert.ok(minimum>=3)
  }
  if(s.history.won)assert.match(result,/slab cooled/)
  return {plan:key,elapsed,minimum,stockAt120:s.sugar,held:s.history.won,result}
}

const play=raw=>['auto','guard','peach','plum','personal'].map(key=>replay(raw,key))
const results=play(stored)
console.table(results)
