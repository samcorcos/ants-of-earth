import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,command,worker} from '../src/sim.js'
import {prepareHabitat,ecologyOrder} from '../src/ecology.js'
import {createLineage} from '../src/lineage.js'
import {watchOrder,stake} from '../src/mesquite.js'
import {sampleTrails,recruitOrder,carriedReport} from '../src/recruit.js'
import {dist,point} from '../src/terrain.js'

// The scout saw this stem recently and already brought the first report.
// Is the new count worth coming back for? Leave her next leg to the AI.
function revisit(habitat,prior,now,extra=true){
  const s=createGame(42)
  s.lineage=createLineage('guard')
  s.sugar=40
  s.protein=8
  prepareHabitat(s,habitat)
  if(habitat==='garden'){
    if(extra)ecologyOrder(s,'thin')
  }else{
    stake({nodes:[{id:habitat,sim:s,owner:'us',defense:1}]})
    if(extra)watchOrder(s,'harvest')
  }
  recruitOrder(s,'gate')
  const f=s.foods[s.mesquite?.id??3],a=s.ants[0]
  f.seen=true
  Object.assign(a,{role:'scout',auto:true,task:'idle',inside:false,wait:0},point(f))
  f.amount=prior
  sampleTrails(s)
  s.time=20
  s.tick=600
  Object.assign(a,point(s.home))
  sampleTrails(s)
  assert.equal(s.recruit.reports[f.id].amount,prior>=4?3:1)
  s.time=40
  s.tick=1200
  Object.assign(a,point(f))
  f.amount=now
  sampleTrails(s)
  return {s,f,a}
}

for(const habitat of ['garden','desert']){
  test(habitat+' scout brings a changed harvest signal back before gate recruits use it',()=>{
    for(const [old,now] of [[3,4],[4,3]]){
      const {s,f,a}=revisit(habitat,old,now)
      assert.match(carriedReport(s,a),now>=4?/at least 4/:/fewer than 4/)
      step(s)
      assert.match(a.reason,/Returning to recruit/)
      assert.equal(s.recruit.reports[f.id].amount,old>=4?3:1)
      const manual=structuredClone(s)
      command(manual,{type:'move',x:f.x+30,y:f.y+20})
      assert.doesNotMatch(manual.ants[0].reason,/Returning to recruit/)
      for(let i=0;i<30*30&&s.recruit.reports[f.id].time===0;i++)step(s)
      assert.ok(dist(s.home,a)<100)
      assert.equal(s.recruit.reports[f.id].amount,now>=4?3:1)
      const other=worker(s)
      other.role='carrier'
      step(s)
      assert.equal(other.task==='forage'&&other.source===f.id,now>=4)
    }
  })
  test(habitat+' scout ignores in-band changes or a disabled harvest order',()=>{
    for(const [old,now,extra] of [[1,3,true],[4,6,true],[3,4,false],[4,3,false]]){
      const {s,f,a}=revisit(habitat,old,now,extra)
      assert.ok(!s.recruit.memory[a.id][f.id].send)
      step(s)
      assert.doesNotMatch(a.reason,/Returning to recruit/)
    }
  })
}
