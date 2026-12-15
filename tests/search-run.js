// node tests/search-run.js /tmp/shortfall-73.json [seconds] [creek|all] [classic|fan|return]
// Load the same snapshot for each counterfactual, with no subsequent orders.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {advance,site,ours} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {searchOrder} from '../src/search.js'

const [file,seconds='549',scope='creek',single]=process.argv.slice(2)
const save=readFileSync(file,'utf8')
const patterns=['classic','fan','return']
assert.ok(!single||patterns.includes(single))
assert.ok(Number(seconds)>0)
for(const mode of single?[single]:patterns){
  const {realm:w,s}=JSON.parse(save)
  site(w).sim=s
  const start=w.time
  const donor=site(w,'creek').sim,recipient=site(w,'desert').sim
  const owned=ours(w)
  const baseline=owned.map(n=>({...n.sim.stats}))
  const before=recipient.stats.lost,packed=donor.pledge?.sent??0
  const changed=scope==='all'?owned:[site(w,scope)]
  for(const n of changed)searchOrder(n.sim,mode)
  let dry,resumed,drySeconds=0,donorEmpty=0,recipientEmpty=0,min=donor.sugar
  while(w.time-start<Number(seconds)-1e-6&&ours(w).length){
    const current=site(w).sim
    step(current)
    advance(w,1/30)
    recordHistory(current)
    if(!donor.sugar)donorEmpty++
    if(!recipient.sugar)recipientEmpty++
    if(w.tick%30!==0)continue
    if(donor.pledge?.state==='dry'){dry??=Math.round(w.time);drySeconds++}
    if(dry&&donor.pledge?.state==='transit')resumed??=Math.round(w.time)
    min=Math.min(donor.sugar,min)
  }
  const delta=key=>owned.reduce((n,a,i)=>n+a.sim.stats[key]-baseline[i][key],0)
  console.log(JSON.stringify({mode,scope,seconds:Math.round(w.time-start),living:ours(w).length,
    donorEmpty:Math.round(donorEmpty/30),donorMin:min,recipientEmpty:Math.round(recipientEmpty/30),
    donorShipped:donor.pledge?donor.pledge.sent-packed:null,recipientLosses:recipient.stats.lost-before,
    dry,resumed,drySeconds,endState:donor.pledge?.state,recipientStock:recipient.sugar,deliveries:delta('delivered'),lost:delta('lost'),fed:delta('fed')}))
}
