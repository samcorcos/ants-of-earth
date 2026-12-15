// node tests/crop-run.js [optional path for the playable pre-choice save]
// Compare four choices after a real Willow Creek launch on seed 42.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {mature} from './mature.js'
import {run} from './wood-path-run.js'
import {campaign,site,launch,visit,order,workers} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {lineageOrder} from '../src/lineage.js'
import {ecologyOrder} from '../src/ecology.js'

// Use the shared post-heat fixture, then choose the wood ant campaign.
const world=campaign(mature(42).s,'guard')
assert.match(launch(world,'house',0),/Queen in flight/)
run(world,52)
assert.ok(visit(world,'house'))
const house=site(world).sim
order(world,'plan','house')
const jam=house.foods[0]
command(house,{type:'move',x:jam.x,y:jam.y})
run(world,10)
command(house,{type:'food',id:0})
run(world,21)
command(house,{type:'auto'})
const waitUntil=age=>run(world,age-house.ecology.age)
waitUntil(600)
ecologyOrder(house,'policy')
command(house,{type:'assign',id:0})
waitUntil(660)
for(let i=0;i<3;i++)order(world,'defend','house')
// Red now needs a funded colony before it can send a second queen.
// Cover the entrances and preserve the workers for this unoccupied border.
assert.equal(site(world,'creek').owner,'wild')
waitUntil(710)
order(world,'plan','house')
waitUntil(750)
assert.equal(workers(house),7)
assert.ok(house.brood.some(b=>b.stage==='egg'))
lineageOrder(house,'mate-strong')
assert.match(launch(world,'creek',0),/Queen in flight/)
lineageOrder(house,'mate-many')
assert.equal(house.protein,0)
assert.equal(house.sugar,45)
if(process.argv[2]){
  const nodes=world.nodes.map(n=>n.id===world.active?{...n,sim:undefined}:n)
  writeFileSync(process.argv[2],JSON.stringify({s:house,realm:{...world,nodes},muted:true,scents:true}))
}
function compare(choice){
  const w=structuredClone(world),s=site(w).sim
  if(choice==='crop')lineageOrder(s,'wood-crop')
  if(choice==='risk')ecologyOrder(s,'policy')
  command(s,{type:'assign',id:choice==='balance'?-1:0})
  const initial=s.stats.fed
  const result={choice}
  for(let i=1;i<=150;i++){
    run(w,1)
    if(s.larvae)result.hatch??=i
    if(s.protein)result.protein??=i
    if(s.stats.fed>initial)result.fed??=i
  }
  assert.equal(site(w,'creek').owner,'us')
  return {...result,sugar:s.sugar,pauses:s.crop?.contacts||0}
}
const rows=['balance','hide','crop','risk'].map(compare)
console.table(rows)
const [balance,hide,crop,risk]=rows
assert.ok(crop.pauses>0&&crop.protein<crop.hatch)
assert.ok(crop.fed<hide.fed&&crop.fed<risk.fed)
assert.ok(balance.sugar<crop.sugar&&crop.sugar<hide.sugar)
