// node tests/red-region-run.js [--save /tmp/occupied.json]
// Earn an Oak Hollow colony and leave nearby sites open to Red.
// Run this same script on the comparison revision for matched timings.
import {writeFileSync} from 'node:fs'
import {mature} from '../src/mature.js'
import {campaign,site,advance,order} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'

const world=campaign(mature().s)
const file=process.argv.indexOf('--save')
for(const action of ['wait','early','late']){
  const w=structuredClone(world),s=site(w).sim,start=w.time
  const garden=site(w,'garden')
  const clock=performance.now()
  for(let t=0;t<=1200&&!s.over;t++){
    if(action==='early'&&t===150||action==='late'&&t===685)order(w,'raid','garden')
    if(action==='wait'&&t===240&&file!==-1){
      const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
      writeFileSync(process.argv[file+1],JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true}))
    }
    if(t===1200)break
    for(let i=0;i<30;i++){
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
  }
  const events=w.log.filter(e=>/settled|raiding|Red took|Red held|Red withdrew|scattered Red/i.test(e.text))
  const log=events.map(e=>Math.round(e.time-start)+'s '+e.text).join('\n')
  console.log(action,Math.round(w.time-start)+'s in '+Math.round(performance.now()-clock)+'ms',
    'home sugar',s.sugar,'garden',garden.owner,'defense',garden.defense,
    'Red workers',garden.redNest?.ants.length,'Red loads',garden.redNest?.rival.stats.delivered)
  console.log(log)
}
