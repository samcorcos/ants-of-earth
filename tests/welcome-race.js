// Decision experiment. Identical seed, parent, daughter, digging and scouting.
// Once the chamber opens, vary only how many workers migrate and when.
// Run node tests/welcome-race.js. Outputs are estimates from this one layout.
import {run,daughter} from './welcome.js'
import {site,workers,blocked,launch} from '../src/campaign.js'
import {inviteSisters} from '../src/welcome.js'
import {muster} from '../src/foray.js'
import {command} from '../src/sim.js'

const initial=daughter()
command(site(initial).sim,{type:'dig'})
run(initial,40)
for(const [amount,followup] of [[0],[1],[3],[3,45],[3,120]]){
  const w=structuredClone(initial)
  const receiver=site(w),source=site(w,'home'),creek=site(w,'creek')
  const result={amount,followup}
  if(amount)result.sent=inviteSisters(w,amount)
  command(receiver.sim,{type:'auto'})
  for(let t=0;t<600;t++){
    if(t===followup)result.second=inviteSisters(w,1)
    if(t===(followup??0))result.leftAtParent=workers(source.sim)
    if(!muster(receiver).reason)result.raidReady??=t
    if(result.flight===undefined&&!blocked(w,creek)){
      result.flight=t
      launch(w,'creek',0)
    }
    run(w,1)
    if(!result.settled && creek.owner!=='wild')result.settled={t:t+1,by:creek.owner}
  }
  result.parentDeliveries=source.sim.stats.delivered-site(initial,'home').sim.stats.delivered
  result.daughterDeliveries=receiver.sim.stats.delivered
  console.log(JSON.stringify(result))
}
