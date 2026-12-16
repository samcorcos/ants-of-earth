// Replay the earned summer and give the active worker a repeat run.
// Output one local yard for the two-profile test. No server state involved.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {load,dump} from '../src/save.js'
import {advance,site} from '../src/campaign.js'
import {step,command} from '../src/sim.js'
import {departure} from '../src/frontier-flight.js'

const fixture=new URL('fixtures/saves/summer-v6.json.gz',import.meta.url)
const save=load(gunzipSync(readFileSync(fixture)))
const {s,realm}=save
site(realm).sim=s
const a=s.ants.find(a=>a.id===s.player)
assert.equal(departure(realm).habit,undefined)
command(s,{type:'repeat',id:4})
for(let i=0;i<3600&&a.haul&&a.haul.loads<2;i++){
  step(s)
  advance(realm,1/30)
}
assert.equal(a.haul?.loads,2)
assert.equal(departure(realm).habit,'repeat')
delete site(realm).sim
console.log(dump(save))
