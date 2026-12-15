// Compare delegated management to ordinary Auto at a real landing.
import {readFileSync,writeFileSync} from 'node:fs'
import {advance,order,site,workers} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'

for(const file of process.argv.slice(2)){
  const {realm:w,s}=JSON.parse(readFileSync(file))
  site(w).sim=s
  for(const delegate of [true,false]){
    const b=structuredClone(w)
    const n=site(b,'creek'),s=n.sim
    if(delegate)console.log(order(b,'delegate','creek'))
    let hungry=0,flight=null
    for(let t=0;t<2400;t++){
      for(let i=0;i<30;i++){
        const a=site(b).sim
        step(a);recordHistory(a);advance(b,1/30)
      }
      if(!s.sugar)hungry++
      if(!flight&&workers(s)>=6&&s.sugar>=16&&s.protein>=3&&b.achieved.creek)flight=t+1
      if((t+1)%600===0)console.log(JSON.stringify({file,delegate,t:t+1,flight,workers:workers(s),sugar:s.sugar,protein:s.protein,loads:s.stats.delivered,losses:s.stats.lost,hungry}))
    }
  }
}
