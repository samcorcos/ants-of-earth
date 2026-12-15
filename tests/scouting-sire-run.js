import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {campaign,site,launch,advance,workers} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {chooseSire} from '../src/mate-choice.js'
import {dump} from '../src/save.js'
import {mature} from '../src/mature.js'
const initial=campaign(mature(42).s,'trail')
function save(w,file){
  if(!process.argv[2])return
  const realm=structuredClone(w),n=site(realm),s=n.sim
  delete n.sim
  writeFileSync(join(process.argv[2],file+'.json'),dump({s,realm,muted:true,scents:true}))
}
save(initial,'flight')
const results={}
for(const dest of ['house','garden']){
  const match=results[dest]={}
  for(const key of ['single','scout']){
    const w=structuredClone(initial)
    const home=site(w).sim,daughter=site(w,dest)
    if(key==='scout')chooseSire(home,key,2)
    launch(w,dest,dest==='house'?0:1)
    let protein
    const result=[]
    for(let t=0;t<645*30;t++){
      step(home)
      recordHistory(home)
      advance(w,1/30)
      const s=daughter.sim
      if(!s)continue
      assert.equal(s.lineage.search||'classic',key==='scout'?'fan':'classic')
      assert.equal(s.searchPolicy,undefined)
      if(s.stats.delivered&&s.protein&&s.stats.fed&&!protein)protein=Math.round(s.time*10)/10
      if([140*30,300*30,420*30,600*30].includes(s.tick)){
        const row={time:s.tick/30,workers:workers(s),sugar:s.sugar,protein:s.protein,loads:s.stats.delivered,fed:s.stats.fed,seen:s.foods.filter(f=>f.seen).length}
        result.push(row)
        save(w,dest+'-'+key+'-'+row.time)
      }
    }
    match[key]={protein,rows:result}
    console.log(dest,key,protein,JSON.stringify(result))
  }
}

// Hold climate, size and site constant. The first pantry meal comes earlier,
// but fewer patches are known. Even total deliveries can fall behind.
const {single,scout}=results.house
assert.ok(scout.protein<single.protein)
assert.ok(scout.rows[3].workers>single.rows[3].workers)
assert.ok(scout.rows[3].seen<single.rows[3].seen)
assert.ok(results.garden.scout.rows[1].loads<results.garden.single.rows[1].loads)
