// Replay on v7 at cc192db. See tests/fixtures/saves/README.md.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {load,dump,version} from '../src/save.js'
import {step} from '../src/sim.js'
import {order,site,advance,blocked,launch} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {muster} from '../src/foray.js'

assert.equal(version,7)
const save=load(gunzipSync(readFileSync(new URL('fixtures/saves/summer-v6.json.gz',import.meta.url))))
const {s,realm:w}=save,a=site(w),n=site(w,'garden')
a.sim=s
function run(){
  step(s)
  recordHistory(s)
  advance(w,1/30)
}
console.log(s.time,s.sugar,order(w,'raid',n.id))
while(w.time<2000&&(w.trips.some(t=>t.kind==='raid'||t.kind==='return')||s.sugar<16||muster(a).power<n.defense))run()
console.log(s.time,s.sugar,n.defense,order(w,'raid',n.id))
assert.ok(w.trips.some(t=>t.kind==='raid'&&t.power>=n.defense))
delete a.sim
writeFileSync(process.argv[2],gzipSync(dump(save)))
a.sim=s
for(let i=0;i<1800;i++){
  const old=n.redNest
  run()
  if(old&&!n.redNest){
    console.log('vacant',s.time,s.sugar,old.tick,old.foods.map(f=>f.amount),blocked(w,n))
    assert.equal(blocked(w,n),'')
    console.log(launch(w,n.id,0))
  }
}
assert.equal(n.owner,'us')
console.log('settled',w.time,n.sim.time,n.sim.foods.map(f=>f.amount))
