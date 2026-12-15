// node tests/founding-run.js 42 [save-directory]
import {mature} from '../src/mature.js'
import {campaign,launch,visit,site,workers,advance,order} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {ecologyOrder} from '../src/ecology.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const seed=Number(process.argv[2]||42),dir=process.argv[3]
const start=campaign(mature(seed).s,'guard')
function save(w,name){
  if(!dir)return
  const realm=structuredClone(w),n=site(realm),s=n.sim
  delete n.sim
  writeFileSync(dir+'/'+name+'.json',JSON.stringify({s,realm,muted:true,scents:true}))
}
save(start,'before-flight')
for(const [index,plan] of [[2,'garden'],[3,'none'],[3,'default'],[3,'now'],[3,'garden'],[3,'auto']]){
  const w=structuredClone(start)
  const landing=site(w,'garden'),results={flight:index===2?'regular':'bud',plan}
  launch(w,'garden',index)
  assert(w.trips.length,'No founding party ready')
  results.travel=w.trips[0].duration
  results.home=workers(site(w).sim)
  let dug=false
  for(let tick=1;tick<=30*680;tick++){
    const active=site(w).sim
    step(active);recordHistory(active);advance(w,1/30)
    assert(!active.over)
    if(landing.owner!=='us')continue
    const s=landing.sim,t=Math.round(s.time)
    if(w.active!=='garden'){
      assert(visit(w,'garden'))
      ecologyOrder(s,'policy')
      assert.equal(landing.firstRoom,true)
      if(plan==='auto')order(w,'plan','garden')
      if(plan==='none'){
        order(w,'manualRoom','garden')
        assert.ok(!landing.firstRoom)
      }
    }
    if(s.ecology.success&&results.success==null){
      results.success=t
      if(index===3&&plan==='garden')save(w,'success')
    }
    if(!dug&&(plan==='now'||plan==='garden'&&s.ecology.success)){
      command(s,{type:'dig'})
      dug=true
    }
    if(s.rooms&&results.chamber==null){
      results.chamber=t
      if(dug)command(s,{type:'auto'})
    }
    if(s.brood.some(b=>b.stage==='egg'))results.egg??=t
    if(s.founding.local)results.firstAdult??=t
    if(tick===30*360){
      Object.assign(results,{lost:s.ecology.rose?.lost,sugar:s.sugar,workers:workers(s)})
      if(index===3)save(w,plan)
    }
  }
  const s=landing.sim
  if(plan==='none'){
    assert.equal(s.rooms,0,'Manual room opt-out must wait for the player')
    assert.equal(s.founding.eggs,0,'No space opens when the two founding brood emerge')
    assert.equal(s.founding.emerged,2)
  }
  if(plan==='default'||plan==='auto'){
    assert.ok(results.chamber>0&&results.egg>=results.chamber,plan+' should open a nursery before the first egg')
    assert.ok(s.founding.eggs>0)
    if(plan==='default')assert.equal(s.rooms,1,'Only the first room is automatic')
  }
  console.log(JSON.stringify({...results,final:workers(s),...s.founding}))
}
