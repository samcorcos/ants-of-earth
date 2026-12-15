// node tests/adaptive-run.js saved-campaign.json [site=creek] [seconds=600] [recruit=classic]
// Visit, select two standing orders, then let an independent branch run.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advance,site,order,visit} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {searchOrder} from '../src/search.js'
import {recruitOrder} from '../src/recruit.js'

const [file,id='creek',duration='600',recruit='classic']=process.argv.slice(2)
const save=readFileSync(file,'utf8')
assert.ok(['classic','old','discovery'].includes(recruit))
assert.ok(Number.isInteger(+duration)&&+duration>0)
for(const mode of ['classic','fan','return','adapt']){
  const {s,realm:w}=JSON.parse(save)
  site(w).sim=s
  const n=site(w,id),kin=n.sim,back=w.active===id?(id==='home'?'garden':'home'):w.active
  assert.ok(visit(w,id))
  searchOrder(kin,mode)
  recruitOrder(kin,recruit)
  assert.ok(visit(w,back))
  order(w,'split',id)
  assert.equal(n.owner,'kin')
  const initial={...kin.stats}
  let empty=0,firstDry,refill,reports=0
  for(let t=0;t<duration*30&&!kin.over;t++){
    const current=site(w).sim,book=kin.harvestReports
    step(current)
    recordHistory(current)
    advance(w,1/30)
    if(kin.harvestReports!==book)reports++
    if(!kin.sugar){
      firstDry??=Math.floor(t/30)
      empty++
    }else if(firstDry!=null)refill??=Math.floor(t/30)
  }
  const delta=k=>kin.stats[k]-initial[k]
  console.log(JSON.stringify({id,mode,recruit,reports,firstDry,refill,empty:Math.round(empty/30),
    delivered:delta('delivered'),fed:delta('fed'),lost:delta('lost'),sugar:kin.sugar,alive:!kin.over}))
}
