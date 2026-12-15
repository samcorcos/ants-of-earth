// Continue the 16 or 20 minute tournament save to 30 minutes. Each order
// here uses a worker the player can currently see in Field party.
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {advance,site} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {groupOrder} from '../src/groups.js'
import {queenEscort} from '../src/exodus.js'
import {recordHistory} from '../src/history.js'

const {positionals:[file],values}=parseArgs({
  options:{sighting:{type:'string'},watch:{type:'boolean'}},allowPositionals:true
})
const snapshot=readFileSync(file,'utf8')
for(const count of values.watch?[0]:[0,2,4]){
  const {s,realm:w}=JSON.parse(snapshot)
  site(w).sim=s
  const r=s.rival
  let sighting,issued,empty=0
  while(w.tick<1800*30&&!s.over){
    const guide=queenEscort(s)
    if(guide&&!sighting){
      sighting=Math.round(s.time)
      if(values.sighting&&!count){
        const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
        writeFileSync(values.sighting,JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true}))
      }
      if(count){
        groupOrder(s,'size-'+count)
        issued=groupOrder(s,'intercept-'+guide.id)
      }
    }
    for(let i=0;i<30;i++){
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
    if(!s.sugar)empty++
  }
  console.log(JSON.stringify({seed:s.seed,count,sighting,issued,settled:r.moved?.at,repelled:r.deferred?.at,
    diversions:r.diversions,deliveries:[s.stats.delivered,r.stats.delivered],sugar:[s.sugar,r.sugar],
    losses:[s.stats.lost,r.stats.lost],empty,heat:s.history.won}))
}
