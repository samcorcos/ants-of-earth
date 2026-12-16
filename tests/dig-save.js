// Run with the last v10 engine. Write once so later runs cannot overwrite the sample.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createGame,command} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {initHistory} from '../src/history.js'
import {version} from '../src/save.js'
import {tick,pack} from './relay-yard.js'
assert.equal(version,10)
const s=createGame(42),w=campaign(s),a=s.ants[0],f=s.foods[s.border.food]
initHistory(s)
for(let i=0;i<150;i++)tick(w)
command(s,{type:'move',x:f.x,y:f.y,scentId:f.id,repeat:true})
for(let i=0;i<90;i++)tick(w)
console.log(s.time,a.task,a.scentId,a.haul,f.seen,f.id)
assert.equal(a.scentId,f.id)
assert.equal(f.seen,false)
assert.equal(a.haul.source,f.id)
writeFileSync(process.argv[2],gzipSync(pack(w),{level:9}),{flag:'wx'})
