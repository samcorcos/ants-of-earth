// node tests/mate-choice-run.js [existing folder for desktop checkpoints]
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {campaign,launch,visit,site,advance} from '../src/campaign.js'
import {mature} from '../src/mature.js'
import {command,step} from '../src/sim.js'
import {ecologyOrder} from '../src/ecology.js'
import {recordHistory} from '../src/history.js'
import {chooseSire,preview} from '../src/mate-choice.js'
import {soloCarrier} from '../src/haul.js'

function save(w,name){
  if(!process.argv[2])return
  const realm=structuredClone(w),n=site(realm),s=n.sim
  delete n.sim
  writeFileSync(join(process.argv[2],name+'.json'),JSON.stringify({s,realm,muted:true,scents:true}))
}
function run(w){
  const s=site(w).sim
  step(s)
  recordHistory(s)
  advance(w,1/30)
}

const start=campaign(mature(42).s,'trail')
save(start,'parent')
for(const choice of ['single','light','strong']){
  const w=structuredClone(start),parent=site(w).sim
  const odds=preview(parent,choice)
  if(choice!=='single')chooseSire(parent,choice,2)
  launch(w,'garden',1)
  const n=site(w,'garden')
  let dug=false
  for(let i=0;i<290*30;i++){
    run(w)
    if(n.owner!=='us')continue
    const s=n.sim
    if(w.active!=='garden'){visit(w,'garden');ecologyOrder(s,'policy')}
    if(!s.rooms&&s.ecology.success&&!dug){dug=true;command(s,{type:'dig'})}
    if(dug&&s.rooms){dug=false;command(s,{type:'auto'})}
  }
  const crew=n.sim.ants.filter(a=>!a.rival)
  console.log(choice,odds,crew.map(a=>[a.number,a.career.frame.size,a.career.solo||0]))
  if(choice!=='strong')continue
  save(w,'rose')
  for(const plan of ['balance','beetle','sweet','solo','split']){
    const fork=structuredClone(w),s=site(fork).sim
    const beetle=s.foods[2],dew=s.foods[3]
    const carrier=soloCarrier(s,beetle)
    assert.equal(carrier?.number,2)
    if(plan==='beetle')command(s,{type:'assign',id:beetle.id})
    if(['solo','split'].includes(plan))command(s,{type:'repeat',id:beetle.id,helper:carrier.id})
    if(['sweet','split'].includes(plan))command(s,{type:'assign',id:dew.id})
    let success
    const before=carrier.career.solo
    for(let i=1;i<=160*30;i++){
      run(fork)
      if(s.ecology.success)success??=Math.ceil(i/30)
    }
    console.log(plan,{success,sugar:s.sugar,protein:s.protein,solo:carrier.career.solo-before})
  }
}
