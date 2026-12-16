import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {load,dump} from '../src/save.js'
import {step,command} from '../src/sim.js'
import {site,advance} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {nurseryStop,keepMeal,raisedWorker} from '../src/meal-trace.js'
import {mealMemory,mealButton,replayList} from '../src/tracememory.js'

const fixture=name=>gunzipSync(readFileSync(new URL('./fixtures/saves/'+name+'-v6.json.gz',import.meta.url))).toString()
function resume(raw=fixture('moth')){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function save(w){
  return dump({s:site(w).sim,realm:{...w,nodes:w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)}})
}
function reach(w,test,seconds=20){
  const s=site(w).sim
  for(let i=0;i<seconds*30&&!test(s);i++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
  assert.ok(test(s),'Not reached at '+s.time)
  return s
}
function nurseRun(){
  const w=resume()
  command(site(w).sim,{type:'feed',queue:true,resume:true})
  reach(w,s=>s.ants[0].task==='feed')
  return w
}

test('a saved nursery stop leads to the actual sister, never the latest return by her nurse',()=>{
  let w=resume(save(nurseRun()))
  const n=site(w)
  const first=replayList(n)[0]
  assert.equal(first.fate,'Delivered')
  assert.equal(first.name,'Moth')
  assert.equal(raisedWorker(w,first),undefined)
  assert.equal(keepMeal(w,n.sim,first),true)
  reach(w,s=>s.stats.fed===1)
  assert.equal(n.sim.ants[0].haul.nurseTrip,undefined)
  assert.equal(keepMeal(w,n.sim,first),true)
  w=resume(save(w))
  reach(w,s=>s.issued===3,260)
  w=resume(save(w))
  const home=site(w),s=home.sim
  const child=s.ants.find(a=>!a.rival&&a.number===3)
  const link=mealMemory(w,child)
  assert.equal(link.nurse,1)
  assert.equal(link.site,'home')
  assert.match(mealButton(w,child),/Replay Worker 01’s moth trip/)
  const list=replayList(home)
  assert.deepEqual(list[link.journey].path,first.path)
  assert.equal(list[link.journey].end,first.end)
  assert.ok(list.some(r=>r.name==='Moth'&&r.worker===1&&r.end>first.end))
  assert.equal(raisedWorker(w,first).a,child)
  assert.equal(raisedWorker(w,list.at(-1)),undefined)
  assert.equal(raisedWorker(w,{...first,habitat:'garden'}),undefined)
  assert.equal(raisedWorker(w,{...first,seed:first.seed+1}),undefined)
  assert.equal(raisedWorker(w,{...first,fate:'Load lost'}),undefined)
  // A move can reassign both a number and an id. A namesake cannot inherit the link.
  const garden=site(w,'garden')
  s.ants.splice(s.ants.indexOf(child),1)
  s.ants.push({id:child.id,number:child.number,career:{nurses:[{number:1}]}})
  child.id=9
  child.number=7
  Object.assign(garden,{owner:'us',sim:{ants:[child]}})
  assert.deepEqual(raisedWorker(w,first),{a:child,nest:garden})
  assert.deepEqual(mealMemory(w,child),link)
  garden.sim.ants=[]
  assert.equal(raisedWorker(w,first),undefined)
})

test('cancellation between pantry and nursery cannot claim a later meal',()=>{
  const w=resume(save(nurseRun())),s=site(w).sim,a=s.ants[0]
  command(s,{type:'cancel'})
  assert.equal(a.haul,undefined)
  command(s,{type:'feed'})
  reach(w,s=>s.stats.fed===1,45)
  const b=s.brood.find(b=>b.nurses?.length)
  assert.equal(b.nurses[0].trip,undefined)
  assert.equal(keepMeal(w,s,replayList(site(w))[0]),false)
})

test('no retroactive link, lost load or relay, and invalid references cannot be restored',()=>{
  const w=resume(fixture('fed')),s=site(w).sim
  const child=s.ants.find(a=>!a.rival&&a.number===3)
  assert.equal(mealMemory(w,child),undefined)
  assert.equal(mealButton(w,child),'')
  const r=replayList(site(w))[0]
  for(const exception of [{fromCache:true},{cargo:'sugar'},{fate:'Load lost'}]){
    const a={task:'tunnel',job:'feed',haul:{}}
    nurseryStop(a,{...r,...exception})
    assert.equal(a.haul.nurseTrip,undefined)
  }
  child.career.nurses[0].trip={site:'unreachable',seed:s.seed,end:0}
  assert.throws(()=>load(save(w)),/Incomplete colony save/)
})
