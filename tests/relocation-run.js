// node tests/relocation-run.js [earned JSON file] [seconds]
import {mature} from './mature.js'
import {advance,campaign,site} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {surface,step} from '../src/sim.js'
import {searchOrder} from '../src/resettle.js'
import {readFileSync} from 'node:fs'
const {s,realm:w}=process.argv[2]&&process.argv[2]!=='-'?JSON.parse(readFileSync(process.argv[2])):mature()
const world=w||campaign(s)
site(world).sim=s
for(let id=-1;id<4;id++){
 const d=structuredClone(world),a=site(d,'home').sim,base=a.time,initial=a.stats.delivered
 const note=id>=0?searchOrder(a,String(id),surface):'Stay'
 let empty=0,min=a.sugar
 for(let t=0;t<30*Number(process.argv[3]||1200)&&!a.over;t++){
   const active=site(d).sim
   step(active)
   recordHistory(active)
   advance(d,1/30)
   if(!a.sugar)empty++
   min=Math.min(min,a.sugar)
 }
 console.log({id,note,at:Math.round(a.relocated?.at-base),result:a.lastSearch?.message,empty:Math.round(empty/30),min,sugar:a.sugar,protein:a.protein,lost:a.stats.lost,delivery:a.stats.delivered-initial})
}
