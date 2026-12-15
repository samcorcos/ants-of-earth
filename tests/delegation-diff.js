// Compare 30 minutes with no chamber order, a starter chamber or standing
// care. Watching either nest must produce the same life in both colonies.
// node tests/delegation-diff.js [--fixture /tmp/landing.json]
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {campaign,visit,advance,order,site,launch,workers} from '../src/campaign.js'
import {mature} from '../src/mature.js'
import {command,step} from '../src/sim.js'
import {initHistory,recordHistory} from '../src/history.js'

function run(w,seconds){
  for(let i=0;i<seconds*30;i++){
    const s=site(w).sim
    step(s,1/30)
    recordHistory(s)
    advance(w,1/30)
  }
}
function save(w){
  const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
  return JSON.stringify({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true,pendingFood:null})
}
function load(data){
  const {s,realm:w}=JSON.parse(data)
  site(w).sim=s
  initHistory(s)
  return w
}

const initial=campaign(mature().s,'trail')
command(site(initial).sim,{type:'auto'})
launch(initial,'house',0)
run(initial,37)
assert.equal(site(initial,'house').owner,'us')
order(initial,'supply','house')
assert.ok(initial.trips.some(t=>t.kind==='supply'))
const landing=save(initial)
if(process.argv[2]==='--fixture'){
  writeFileSync(process.argv[3],landing)
  process.exit(0)
}

function play(camera,policy){
  let w=load(landing)
  assert.equal(site(w,'house').firstRoom,true)
  if(policy==='manual')order(w,'manualRoom','house')
  if(policy==='standing')order(w,'delegate','house')
  assert.equal(!!site(w,'house').firstRoom,policy==='starter')
  assert.equal(site(w,'house').delegated==='standing',policy==='standing')
  assert.ok(visit(w,camera==='house'?'house':'home'))
  let empty=0,deliveredBeforeLastFive=0
  for(let t=0;t<1800;t++){
    if(camera==='peek'&&t%60===0){
      visit(w,'house')
      visit(w,'home')
    }
    if([5,240,905].includes(t))w=load(save(w))
    if(t===1500)deliveredBeforeLastFive=site(w,'house').sim.stats.delivered
    run(w,1)
    if(!site(w,'house').sim.sugar)empty++
  }
  // Remote hunger alerts appear in the Atlas log instead of the active HUD.
  const {log,active,...world}=load(save(w))
  const s=site(w,'house').sim
  const lastFive=s.stats.delivered-deliveredBeforeLastFive
  console.log({camera,policy,workers:workers(s),rooms:s.rooms,deliveries:s.stats.delivered,lastFive,empty,heat:s.history.won})
  assert.equal(s.over,false)
  assert.ok(lastFive>0,'No loads reached Pantry Lane in the last five minutes')
  return world
}

for(const [policy,rooms] of Object.entries({manual:0,starter:1,standing:2})){
  const remote=play('home',policy)
  assert.deepEqual(play('house',policy),remote)
  if(policy==='standing')assert.deepEqual(play('peek',policy),remote)
  const s=remote.nodes.find(n=>n.id==='house').sim
  assert.equal(s.rooms,rooms)
  assert.equal(s.history.won,policy==='standing')
}
