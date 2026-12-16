import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {advance,site,order,launch,blocked} from '../src/campaign.js'
import {expeditionHTML} from '../src/expedition.js'
import {recordHistory} from '../src/history.js'
import {step} from '../src/sim.js'

function heat(){
  const {s,realm:w}=JSON.parse(gunzipSync(readFileSync(new URL('../src/turns/heat.json.gz',import.meta.url))))
  site(w).sim=s
  return w
}
function play(w,seconds){
  const s=site(w).sim
  for(let i=0;i<seconds*30;i++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
const atlas=w=>expeditionHTML(w,'garden','',['',''])
const warning=/Flying now risks the heat watch\. Keep 3 sugar until cooling\./

test('An open site and an affordable queen arrive at different times in Three plums',()=>{
  const w=heat(),s=site(w).sim,rose=site(w,'garden')
  play(w,56)
  order(w,'defend','home')
  order(w,'defend','home')
  assert.match(order(w,'raid','garden','hold'),/strength 4/)
  play(w,23)
  assert.equal(rose.owner,'wild')
  assert.match(blocked(w,rose),/Gather 10 sugar/)
  assert.doesNotMatch(atlas(w),warning)
  play(w,29)
  assert.equal(s.sugar,10)
  assert.match(atlas(w),/After departure · 0 sugar/)
  assert.match(atlas(w),warning)
  const wait=structuredClone(w)
  launch(w,rose.id,0)
  assert.doesNotMatch(atlas(w),warning)
  play(w,1/30)
  assert.match(s.history.firsts.setback.text,/below three sugar/)
  play(wait,10)
  assert.ok(site(wait).sim.history.won)
  assert.match(atlas(wait),/Low reserve after this flight/)
  assert.doesNotMatch(atlas(wait),warning)
  launch(wait,rose.id,0)
  assert.equal(site(wait).sim.sugar,1)
})

test('Only a launch below three during an active watch replaces the regular reserve warning',()=>{
  const w=heat(),home=site(w),s=home.sim
  site(w,'garden').owner='wild'
  s.sugar=13
  assert.doesNotMatch(atlas(w),warning)
  assert.match(atlas(w),/Low reserve after this flight/)
  s.sugar=12
  assert.match(atlas(w),warning)
  w.trips.push({kind:'red',from:'house',to:'garden',duration:36,progress:0})
  assert.match(atlas(w),/Launch in under 1s to arrive first/)
  assert.match(atlas(w),warning)
  home.ready=w.time+1
  assert.match(atlas(w),/Next queen in 1s/)
  assert.doesNotMatch(atlas(w),warning)
  home.ready=0
  s.history.holding=false
  assert.doesNotMatch(atlas(w),warning)
})
