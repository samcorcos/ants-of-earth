// node tests/grain-window-run.js [existing directory for the desktop case]
// Replay the same queen from an established start. Compare separate morning
// and evening forks. Neither the earlier convoy nor its costs cross forks.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {campaign,launch,site,visit,advance,order} from '../src/campaign.js'
import {mature} from '../src/mature.js'
import {command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {grainClock} from '../src/grain-window.js'
import {lineageOrder} from '../src/lineage.js'
import {dump} from '../src/save.js'

function tick(w){
  const s=site(w).sim
  step(s)
  recordHistory(s)
  advance(w,1/30)
}
function save(w,key){
  if(!process.argv[2])return
  const realm=structuredClone(w),n=site(realm),s=n.sim
  delete n.sim
  writeFileSync(join(process.argv[2],key+'.json'),dump({s,realm,muted:true,scents:true}))
}

function ship(w,mill){
  const s=site(w).sim,e=s.lineage.economy
  const clock=grainClock(s,s.ants[0])
  order(w,'supply','home')
  assert.ok(w.trips.some(t=>t.kind==='supply'&&t.to==='home'))
  if(mill)lineageOrder(s,'mill')
  lineageOrder(s,'reserve')
  command(s,{type:'assign',id:8})
  assert.equal(s.focus,8)
  const start=e.grain,initial=e.reserve,sent=s.stats.delivered
  for(let t=0;t<80*30;t++)tick(w)
  const result={clock,initial,fresh:e.grain-start,loads:s.stats.delivered-sent,
    reserve:e.reserve,sugar:s.sugar,protein:s.protein}
  lineageOrder(s,'shelf-3')
  result.shelf=!!e.tray
  return result
}

const start=campaign(mature(42).s,'seed')
save(start,'departure')
const results=[]
for(const mate of [0,1,2]){
  const w=structuredClone(start)
  launch(w,'garden',mate)
  const n=site(w,'garden')
  for(let i=0;i<40*30&&!n.sim;i++)tick(w)
  assert.ok(visit(w,'garden'))
  const s=n.sim
  const family=[]
  for(const age of [270,610]){
    while(s.tick<age*30&&!s.over)tick(w)
    assert.equal(s.tick,age*30)
    save(w,'garden-'+mate+'-'+age)
    const result=ship(structuredClone(w),true)
    const keep=ship(structuredClone(w),false)
    assert.ok(keep.shelf)
    assert.ok(keep.sugar<result.sugar)
    family.push(result)
    console.log(['Sun','Canopy','Valley'][mate],age,JSON.stringify({mill:result,keep}))
  }
  results.push(family)
}
const [sun,canopy,valley]=results
assert.ok(sun[0].shelf&&!canopy[0].shelf&&canopy[1].shelf&&!sun[1].shelf)
assert.ok(sun[0].fresh>valley[0].fresh&&canopy[1].fresh>valley[1].fresh)
