import {test} from 'node:test'
import assert from 'node:assert/strict'
import {step,createGame,worker,command} from '../src/sim.js'
import {satelliteOrder} from '../src/satellite.js'
import {recruitOrder} from '../src/recruit.js'
import {windfall} from '../src/windfall.js'
import {dist,point} from '../src/terrain.js'
import {campaign,site} from '../src/campaign.js'
import {recordTrace} from '../src/tracememory.js'
import {pledgeOrder,pledgeStep} from '../src/pledge.js'

function setup(amount=9){
  const s=createGame(42)
  s.ants=s.ants.filter(a=>!a.rival)
  s.sugar=20
  worker(s)
  worker(s)
  const f=s.foods[3]
  Object.assign(f,{seen:true,taught:true,amount})
  return s
}
function open(s){
  assert.match(satelliteOrder(s,'3'),/picks fruit/)
  const r=s.satellite
  return [r,s.ants.find(a=>a.id===r.outer),s.ants.find(a=>a.id===r.inner)]
}
function until(s,condition,limit=90){
  for(let i=0;i<limit*30&&!condition();i++)step(s)
  assert.ok(condition())
}

test('a relay needs two free automatic haulers on a taught, active fruit trail',()=>{
  const s=setup()
  assert.match(satelliteOrder(s,1),/teach/)
  s.foods[3].taught=false
  assert.match(satelliteOrder(s,3),/teach/)
  s.foods[3].taught=true
  const a=s.ants.at(-1)
  command(s,{type:'role',role:'nurse',id:a.id})
  assert.match(satelliteOrder(s,3),/two free/)
  assert.equal(a.role,'nurse')
  a.role='carrier'
  const [r,picker,porter]=open(s)
  assert.ok(![picker.id,porter.id].includes(s.player))
  assert.match(satelliteOrder(s,3),/One relay/)
  assert.equal(s.satellite,r)
})

test('every load stays on fruit, in one mouth, in the cache or delivered, never counted twice',()=>{
  const s=setup()
  const [r,picker,porter]=open(s)
  for(let i=0;i<119*30;i++){
    const prev=[picker,porter].map(a=>[point(a),a.inside])
    step(s)
    for(const [j,a] of [picker,porter].entries()){
      if(!prev[j][1]&&!a.inside)assert.ok(dist(prev[j][0],a)<3,'continuous surface motion')
    }
    const mouths=s.ants.filter(a=>a.load==='sugar').length
    assert.equal(s.foods[3].amount+mouths+r.loads.length+s.stats.delivered,9)
    assert.ok(r.loads.length<=2)
  }
  assert.ok(picker.career.relayed>=5)
  assert.equal(picker.career.delivered,0)
  assert.equal(porter.career.delivered,s.stats.delivered)
  assert.ok(porter.career.delivered>=4)
  assert.ok(r.cache.x<s.home.x)
})

test('the station passes an old sample. Only real pantry work packs it and publishes the search report',()=>{
  const s=setup(1)
  const w=campaign(s)
  Object.assign(site(w,'garden'),{owner:'us',sim:createGame(5)})
  recruitOrder(s,'old')
  s.searchPolicy='adapt'
  pledgeOrder(w,'garden',3)
  const [r,picker,porter]=open(s)
  // Keep the porter farther away so the last load waits for her.
  porter.x=3100
  until(s,()=>r.loads.length===1)
  assert.equal(s.foods[3].amount,0)
  assert.equal(s.pledge.packed,0)
  assert.equal(s.recruit.reports[3],undefined)
  assert.equal(s.harvestReports,undefined)
  pledgeStep(w,site(w),()=>{},()=>{})
  assert.equal(s.pledge.state,'packing')
  const copy=JSON.parse(JSON.stringify(s))
  for(const v of [s,copy]){
    // A distant porter cannot help lift heavy prey. The freed picker
    // gets a small insect instead. Only the porter's load packs fruit.
    const ant=id=>v.ants.find(a=>a.id===id)
    until(v,()=>ant(picker.id).career.delivered===1)
    assert.equal(v.stats.delivered,1)
    assert.equal(ant(porter.id).career.delivered,0)
    assert.equal(v.pledge.packed,0)
    assert.deepEqual(v.harvestReports.sugar,{})
    assert.equal(Object.keys(v.harvestReports.protein).length,1)
    until(v,()=>v.pledge.packed===2)
    assert.equal(ant(porter.id).career.delivered,1)
    assert.equal(v.stats.delivered,2)
    assert.equal(v.pledge.last.id,porter.id)
    assert.ok(v.recruit.reports[3])
    const sample=Object.values(v.harvestReports.sugar)[0]
    assert.equal(sample.worker,picker.number)
    assert.equal(sample.left,0)
    assert.equal(v.satellite,undefined)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(s)),JSON.parse(JSON.stringify(copy)))
})

test('a rival must physically reach a cache to steal fruit and walk home for a pantry credit',()=>{
  const s=setup()
  const [r,picker,porter]=open(s)
  porter.x=3100
  until(s,()=>r.loads.length===1)
  const thief=worker(s,true)
  const before=s.rival.sugar
  Object.assign(thief,{...r.cache,x:r.cache.x+45,visible:true,wait:1})
  for(let i=0;i<6;i++)step(s)
  assert.equal(r.stolen,0)
  thief.x=r.cache.x+39
  until(s,()=>r.stolen===1,1)
  assert.equal(thief.load,'sugar')
  assert.equal(s.rival.sugar,before)
  assert.equal(r.loads.length,0)
  assert.equal(picker.career.delivered,0)
  until(s,()=>thief.career.delivered===1)
  assert.equal(s.rival.stats.delivered,1)
})

test('reassignment releases both crew members without deleting a carried load or overriding roles',()=>{
  const s=setup()
  const [r,picker,porter]=open(s)
  until(s,()=>!!picker.load)
  command(s,{type:'role',id:porter.id,role:'nurse'})
  step(s)
  assert.equal(porter.role,'nurse')
  assert.equal(s.satellite,undefined)
  assert.equal(picker.load,'sugar')
  until(s,()=>!!picker.career.delivered)
  assert.equal(r.passed,0)
})

test('stopping drains the cache. A windfall cannot replace its source until it is empty',()=>{
  const s=setup(1)
  const [r,,porter]=open(s)
  porter.x=3100
  until(s,()=>r.loads.length===1)
  const copy=structuredClone(s)
  copy.time=1801
  windfall(copy)
  assert.equal(copy.foods[3].amount,0)
  assert.match(satelliteOrder(s,'stop'),/Finishing/)
  until(s,()=>!!porter.career.delivered)
  assert.equal(s.satellite,undefined)
  assert.equal(s.lastRelay.lost,0)
  assert.equal(s.lastRelay.passed,1)
})

test('both trace legs belong to the workers who carried them and meet at the same cache',()=>{
  const s=setup(1),w=campaign(s),n=site(w)
  const [r,picker,porter]=open(s)
  command(s,{type:'follow',id:picker.id})
  while(s.time<58&&!porter.career.delivered){
    step(s)
    w.tick=s.tick
    w.time=s.time
    recordTrace(w,n)
  }
  const [outer,inner]=n.memories
  assert.equal(outer.fate,'Cached')
  assert.equal(outer.worker,picker.number)
  assert.ok(dist(outer.path.at(-1),r.cache)<.1)
  assert.equal(inner.worker,porter.number)
  assert.ok(dist(inner.path[0],r.cache)<.1)
  assert.deepEqual(inner.source,r.cache)
  assert.equal(inner.fate,'Delivered')
})
