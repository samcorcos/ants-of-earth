// Run this helper and relay-yard.js with the v9 simulation to earn a
// pre-migration relay. Contains no edited state or personal data.
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {site} from '../src/campaign.js'
import {satelliteOrder} from '../src/satellite.js'
import {version} from '../src/save.js'
import {opening,pack,restore,tick} from './relay-yard.js'
import assert from 'node:assert/strict'

assert.ok(process.argv[2],'Pass a new output path')
assert.equal(version,9,'Use the pre-migration simulation at d168b03')
const world=restore(opening(840))
const s=site(world).sim
assert.match(satelliteOrder(s,17),/picks fruit/)
for(let t=0;t<90*30&&s.satellite&&!s.satellite.loads.length;t++)tick(world)
const r=s.satellite
assert.equal(r?.loads.length,1)
assert.equal(r.stolen,0)
console.log(world.tick,s.time,r.source,r.outer,r.inner,r.passed,r.stolen)
writeFileSync(process.argv[2],gzipSync(pack(world),{level:9}),{flag:'wx'})
