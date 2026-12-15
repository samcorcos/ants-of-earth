// Generate an ordinary Crossing save at a visible approach. Repeat the same
// loss, then vary only the timing and size of the second attempt.
import {earned,run} from './contact.js'
import {site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {groupOrder} from '../src/groups.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

const w=earned('crossing',69,728),home=site(w),s=home.sim
const actor=s.ants.find(a=>!a.rival&&a.number===3)
command(s,{type:'switch',id:actor.id})
run(w,14)
assert.ok(s.foods[6].seen)
command(s,{type:'food',id:6})
run(w,7.4)
assert.ok(s.ants.some(a=>a.rival&&a.visible))
if(process.argv[2]){
  const nodes=w.nodes.map(n=>n===home?{...n,sim:undefined}:n)
  writeFileSync(process.argv[2],JSON.stringify({s,realm:{...w,nodes},muted:true,scents:true}))
}
const results=[]
for(const wait of [3,57]){
  for(const size of [0,1,2]){
    const realm=structuredClone(w),yard=site(realm).sim,worker=yard.ants.find(a=>a.id===yard.player)
    run(realm,wait)
    assert.equal(yard.clash.ours,1)
    assert.equal(yard.clash.theirs,1)
    const before=worker.career.delivered,first=yard.clash
    if(size){
      groupOrder(yard,'size-'+size)
      groupOrder(yard,'retry')
      assert.equal(yard.group.members.length,size)
    }else command(yard,{type:'food',id:6})
    for(let i=0;i<30*50&&worker.career.delivered===before;i++)run(realm,1/30)
    const changed=yard.clash!==first
    results.push({wait,size,delivered:worker.career.delivered-before,elapsed:Math.round(yard.time-s.time),
      nextLoss:changed?yard.clash.ours+' vs '+yard.clash.theirs:'none',loads:yard.stats.delivered-s.stats.delivered})
  }
}
console.table(results)
assert.deepEqual(results.map(r=>r.delivered),[1,1,1,0,0,1])
