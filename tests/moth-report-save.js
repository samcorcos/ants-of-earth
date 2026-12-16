// Copy into version 6 at d9113bf. See tests/fixtures/saves/README.md.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {load,dump,version} from '../src/save.js'
import {step,command} from '../src/sim.js'
import {recruitOrder} from '../src/recruit.js'
import {advance,site} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'

assert.equal(version,6)
const save=load(readFileSync(new URL('fixtures/saves/fresh.json',import.meta.url),'utf8'))
const {s,realm}=save
site(realm).sim=s
recruitOrder(s,'gate')
command(s,{type:'move',x:740,y:920,scentId:1})
while(!s.recruit.reports[1]&&s.tick<1500){
  step(s)
  recordHistory(s)
  advance(realm,1/30)
}
assert.equal(s.recruit.reports[1].worker,1)
assert.equal(s.ants[0].load,'protein')
delete site(realm).sim
console.log(s.tick,s.recruit.reports[1],s.recruit.memory[0][1])
writeFileSync(process.argv[2],gzipSync(dump(save)))
