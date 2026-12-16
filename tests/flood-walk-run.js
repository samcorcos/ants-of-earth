// Continue the first ledge delivery in tests/sunrise-run.js. Let the queen
// and her second worker operate as usual while the first stays by the pantry.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {command} from '../src/sim.js'
import {site,workers} from '../src/campaign.js'
import {replayList} from '../src/tracememory.js'
import {retrace} from '../src/old-trail.js'
import {dump,load} from '../src/save.js'
import {play} from './shoreline-run.js'

const path=process.argv[2]
const {s,realm:w}=load(readFileSync(join(path,'shelter-2.json'),'utf8'))
const n=site(w)
n.sim=s
const first=replayList(n)[0]
assert.equal(first.fate,'Delivered')
command(s,{type:'trail',id:12,points:null})
function gather(world,direct){
  const w=structuredClone(world),n=site(w),s=n.sim
  const record=replayList(n)[0],draft=retrace(n,record),now=w.time
  const forecast=direct?draft.water.cut:draft.water.old
  assert.equal(draft.water.worker,1)
  command(s,{type:'trail',id:draft.id,points:direct?[]:draft.points})
  command(s,{type:'food',id:draft.id})
  let empty=0,finish
  play(w,85,()=>{
    if(!s.sugar)empty++
    finish??=n.memories.find(r=>r.worker===record.worker&&r.end>now)
    return false
  })
  if(!finish){
    // A clash before pickup leaves no loaded journey. Keep the original
    // departure as an adverse case, including the real pantry shortage.
    const c=s.clash
    assert.ok(c&&c.id===s.player&&!c.load&&c.ours===c.theirs)
    return {elapsed:+(c.time-site(world).sim.time).toFixed(1),
      fate:'Tie before pickup',sugar:s.sugar,empty:Math.round(empty/30)}
  }
  const elapsed=finish.end-now
  assert.equal(finish.fate,forecast.risk?'Sunrise flood · load lost':'Delivered')
  assert.ok(Math.abs(elapsed-(forecast.risk?.in??forecast.seconds))<1.1)
  return {elapsed:+elapsed.toFixed(1),fate:finish.fate,sugar:s.sugar,empty:Math.round(empty/30)}
}
for(const age of [199,200,235]){
  assert.ok(play(w,150,()=>s.ecology.age===age))
  assert.equal(workers(s),2)
  assert.equal(first,replayList(n)[0])
  const save=dump({s,realm:{...w,nodes:w.nodes.map(q=>q===n?{...n,sim:undefined}:q)},muted:true,scents:true})
  writeFileSync(join(path,'river-'+age+'.json'),save)
  console.log('Willow age',age,retrace(n,first).note)
  if(process.argv.includes('--saves-only'))continue
  const old=gather(w,false),cut=gather(w,true)
  console.log({old,cut})
  if(age<235)assert.equal(cut.fate,'Delivered')
  if(age===200){
    assert.equal(old.fate,'Tie before pickup')
    assert.equal(old.elapsed,11.4)
    assert.equal(old.sugar,0)
    assert.equal(cut.empty,0)
  }else if(age===199){
    assert.equal(old.fate,'Delivered')
    assert.equal(cut.empty,0)
    assert.ok(old.empty>=10)
  }else{
    assert.equal(cut.fate,'Sunrise flood · load lost')
    assert.equal(old.fate,'Delivered')
    assert.equal(old.sugar,cut.sugar+2)
  }
}
