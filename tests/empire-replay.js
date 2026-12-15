// node tests/empire-replay.js results/73-pledge.json 4770 /tmp/peak-73.json
// Append --until-revisit to stop at the first remembered prey trip.
// Write an ordinary playable save at an absolute campaign second. This is
// the Atlas clock. A daughter's local clock can show a much smaller number.
// See research/empire.md for the seed 73 setup, build and observed timeline.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {advance,site} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'

const [input,time,output,stop]=process.argv.slice(2)
assert.ok(input&&time&&output,'Provide input save, campaign second and output path')
assert.ok(!stop||stop==='--until-revisit','Unknown replay stop')
const data=JSON.parse(readFileSync(input))
const w=data.realm,end=Number(time)*30
assert.ok(Number.isSafeInteger(end)&&end>=w.tick,'Choose a future campaign second')
site(w).sim=data.s
while(w.tick<end){
  const s=site(w).sim
  assert.ok(s&&!s.over,'Campaign ended before the requested checkpoint')
  step(s,1/30)
  recordHistory(s)
  advance(w,1/30)
  if(stop&&site(w).sim.hunt?.last)break
}
data.s=site(w).sim
if(stop)assert.ok(data.s.hunt?.last,'No remembered prey trip before cutoff')
delete site(w).sim
writeFileSync(output,JSON.stringify(data),{flag:'wx'})
console.log('Saved',output,'seed',w.seed,'at',w.tick/30,'active',w.active)
