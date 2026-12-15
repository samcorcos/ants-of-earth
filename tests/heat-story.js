// node tests/heat-story.js [--write] [--save /tmp/heat.json]
// Regenerate through regular commands. Only --write replaces the bundled story.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {parseArgs} from 'node:util'
import {build} from 'esbuild'
import {createGame,step,command} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {campaign,advance,site,order} from '../src/campaign.js'

const {values}=parseArgs({options:{write:{type:'boolean'},save:{type:'string'}}})
const file=new URL('../src/turns/heat.json.gz',import.meta.url)

function tick(s,w){
  step(s)
  recordHistory(s)
  advance(w,1/30)
}

function earn(){
  const s=createGame(42,'oak'),w=campaign(s)
  command(s,{type:'auto'})
  for(let second=0;second<1500;second++){
    const a=s.ants.find(a=>a.id===s.player)
    if(!a.auto&&a.task==='idle')command(s,{type:'auto'})
    if(second%10===0&&s.rooms<2&&s.stats.delivered&&s.sugar>=3&&!a.load&&['idle','scout','forage'].includes(a.task)){
      command(s,{type:'dig'})
    }
    for(let i=0;i<30;i++)tick(s,w)
  }
  assert.equal(w.active,'home')
  assert.ok(s.history.holding)
  assert.equal(s.sugar,7)
  assert.equal(s.ants.filter(a=>!a.rival).length,10)
  assert.deepEqual(s.foods.filter(f=>f.seen&&f.amount&&f.kind==='sugar').map(f=>[f.name,f.amount]),[['Plum',3],['Peach',29]])
  const raid=w.trips.find(t=>t.kind==='theft'&&t.to==='home')
  assert.equal(Math.round((1-raid.progress)*raid.duration),36)
  const nodes=w.nodes.map(n=>n.sim===s?{...n,sim:undefined}:n)
  return JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true})
}
const earned=earn()
if(values.save)writeFileSync(values.save,earned)
if(values.write)writeFileSync(file,gzipSync(earned,{level:9}))

// Load the same compressed bytes and outcome logic as the offline client.
const bundled=await build({entryPoints:['src/turns/heat.js'],bundle:true,write:false,format:'esm',target:'es2020',loader:{'.gz':'binary'}})
const {heat,heatResult}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'))
const stored=gunzipSync(heat.bytes).toString()

function replay(raw,key){
  const {s,realm:w}=JSON.parse(raw)
  site(w).sim=s
  const run={start:w.time}
  if(key==='guard')order(w,'defend','home')
  if(key==='plum')command(s,{type:'assign',id:8})
  if(key==='peach')command(s,{type:'assign',id:12})
  if(key==='personal')command(s,{type:'food',id:12})
  let result,elapsed,minimum=s.sugar
  for(let i=0;i<120*30;i++){
    tick(s,w)
    minimum=Math.min(minimum,s.sugar)
    if(!result){
      result=heatResult(run,w)
      if(result)elapsed=Math.round(w.time-run.start)
    }
  }
  assert.ok(result,key)
  assert.equal(s.history.won,['plum','personal'].includes(key),key)
  if(key==='peach')assert.match(result,/Red took 6 sugar/)
  if(key==='guard')assert.match(result,/guard post/)
  if(key==='auto')assert.match(result,/Sugar fell below 3/)
  if(s.history.won)assert.match(result,/slab cooled/)
  return {plan:key,elapsed,minimum,stockAt120:s.sugar,held:s.history.won,result}
}

const play=raw=>['auto','guard','peach','plum','personal'].map(key=>replay(raw,key))
const results=play(stored)
if(earned!==stored)assert.deepEqual(play(earned),results)
console.table(results)
