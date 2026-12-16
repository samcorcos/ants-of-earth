// Start on a v11 tree, e.g. 87aaaec. This uses ordinary campaign commands.
// node tests/relay-watch-start.js tests/fixtures/saves/relay-watch-v11.json.gz
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {gunzipSync,gzipSync} from 'node:zlib'
import {command} from '../src/sim.js'
import {site,visit} from '../src/campaign.js'
import {satelliteOrder} from '../src/satellite.js'
import {restore,tick,pack} from './relay-yard.js'

export function woodTrail(){
  const raw=gunzipSync(readFileSync(new URL('../src/turns/crop.json.gz',import.meta.url)))
  const w=restore(raw)
  assert.ok(visit(w,'home'))
  const s=site(w).sim
  const worker=n=>s.ants.find(a=>!a.rival&&a.number===n)
  command(s,{type:'repeat',id:8})
  command(s,{type:'role',id:worker(4).id,role:'guard'})
  command(s,{type:'follow',id:worker(8).id})
  command(s,{type:'trail',id:8,points:[{x:1510,y:2060},{x:1708,y:2082}]})
  assert.match(satelliteOrder(s,'8-at-1'),/#07 picks fruit · #05 hauls/)
  return w
}
export function waitingFruit(){
  const w=woodTrail(),s=site(w).sim,r=s.satellite
  for(let i=0;i<60*30&&s.satellite&&!(r.passed&&r.loads.length);i++)tick(w)
  assert.ok(s.satellite&&r.passed&&r.loads.length)
  return pack(w)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const raw=waitingFruit()
  const save=JSON.parse(raw),s=save.s,r=s.satellite
  assert.equal(save.version,11)
  assert.ok(!('guard' in r))
  const guard=s.ants.find(a=>!a.rival&&a.role==='guard')
  console.log(JSON.stringify({version:save.version,time:s.time,selector:s.player,guard:guard.id,
    number:guard.number,auto:guard.auto,duty:guard.task,passed:r.passed,cached:r.loads.length}))
  writeFileSync(process.argv[2],gzipSync(raw,{level:9}))
}
