// Compare 30 minutes of Auto and standing care while watching either nest.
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

function play(camera,delegate){
  let w=load(landing)
  if(delegate)order(w,'delegate','house')
  assert.ok(visit(w,camera==='house'?'house':'home'))
  for(let t=0;t<1800;t++){
    if(camera==='peek'&&t%60===0){
      visit(w,'house')
      visit(w,'home')
    }
    if([5,240,905].includes(t))w=load(save(w))
    run(w,1)
  }
  // Remote hunger alerts appear in the Atlas log instead of the active HUD.
  const {log,active,...world}=load(save(w))
  const s=site(w,'house').sim
  console.log({camera,delegate,workers:workers(s),rooms:s.rooms,deliveries:s.stats.delivered,heat:s.history.won})
  return world
}

for(const delegate of [false,true]){
  const remote=play('home',delegate)
  assert.deepEqual(play('house',delegate),remote)
  if(delegate)assert.deepEqual(play('peek',delegate),remote)
  const s=remote.nodes.find(n=>n.id==='house').sim
  assert.equal(s.rooms,delegate?2:0)
  assert.equal(s.history.won,delegate)
}
