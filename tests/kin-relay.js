// Start from an earned Sierra Grove save with one empty chamber at Willow Creek.
// node tests/kin-relay.js /tmp/send-73-before.json /tmp/guide-73
import {readFileSync,writeFileSync} from 'node:fs'
import {order,advance,site} from '../src/campaign.js'
import {available} from '../src/migration.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {supplyRoute} from '../src/supply.js'
import {host} from '../src/kin-relay.js'

const [path,prefix]=process.argv.slice(2)
const input=JSON.parse(readFileSync(path))
const w=input.realm
site(w).sim=input.s
const save=(world,suffix)=>writeFileSync(prefix+suffix+'.json',JSON.stringify({
  ...input,s:site(world).sim,realm:{...world,nodes:world.nodes.map(n=>n.id===world.active?{...n,sim:undefined}:n)}
}))
function run(world,seconds){
  for(let i=0;i<seconds*30;i++){
    const s=site(world).sim
    step(s);advance(world,1/30);recordHistory(s)
  }
}
for(const pick of [null,...available(site(w).sim)]){
  const branch=structuredClone(w),from=site(branch),middle=site(branch,'creek'),to=site(branch,'desert')
  const tag=pick?.number||0
  if(pick)console.log(order(branch,'chooseMigrant','creek',pick.id))
  run(branch,41)
  save(branch,'-'+tag+'-settled')
  order(branch,'split','creek')
  console.log(tag,host(middle,from)?.number,supplyRoute(branch,'forest','desert'))
  let closed,fallen,empty=0,lost=to.sim.stats.lost,sent=0
  if(!from.aid||from.aid!==to.id)order(branch,'aid',to.id)
  for(let i=1;i<=5000;i++){
    run(branch,1)
    if(to.owner!=='us'||to.sim.over){fallen=i;break}
    if(!to.sim.sugar)empty++
    if(!closed&&!host(middle,from))closed=i
    if(branch.trips.some(t=>t.kind==='supply'&&t.to===to.id&&t.from===from.id&&branch.time-t.start<.1)){
      sent++
      if(sent===1)save(branch,'-'+tag+'-sent')
    }
  }
  save(branch,'-'+tag+'-end')
  console.log({tag,sent,closed,fallen,empty,lost:to.sim.stats.lost-lost,pantry:to.sim.sugar,generation:middle.sim.lineage.generation})
}
