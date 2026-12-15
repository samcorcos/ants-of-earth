import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {command,step,worker} from '../src/sim.js'
import {load,dump} from '../src/save.js'
import {advance,site,visit} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'

const accepted=gunzipSync(readFileSync(new URL('./fixtures/saves/scent-v5.json.gz',import.meta.url)))
const restore=(raw=accepted)=>{
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function roundTrip(w){
  const s=site(w).sim
  const realm={...w,nodes:w.nodes.map(n=>n.sim===s?{...n,sim:undefined}:n)}
  return restore(dump({s,realm}))
}
function tick(w){
  const s=site(w).sim
  step(s)
  recordHistory(s)
  advance(w,1/30)
}
const house=w=>site(w,'house').sim
test('a scent belongs to the worker through visits, a remote save and first delivery',()=>{
  const runs=[]
  for(const plan of ['stay','return','away','after discovery','on return trip']){
    let w=restore(),s=house(w)
    if(plan==='return'||plan==='away')visit(w,'home')
    if(plan==='return')visit(w,'house')
    let moved=false
    while(s.time<40&&!s.stats.delivered){
      if(!moved&&(plan==='after discovery'&&s.ants[0].task==='forage'||plan==='on return trip'&&s.ants[0].load)){
        visit(w,'home')
        moved=true
      }
      if(s.tick===390||s.tick===555){
        w=roundTrip(w)
        s=house(w)
      }
      tick(w)
    }
    const a=s.ants[0]
    assert.equal(a.career.delivered,1,plan)
    assert.equal(a.auto,plan!=='stay',plan)
    assert.equal(a.resumeWork,undefined)
    assert.equal(a.scentId,undefined)
    assert.equal(s.foods[1].amount,5)
    assert.equal(s.protein,2)
    runs.push(s.tick)
  }
  assert.equal(new Set(runs).size,1,JSON.stringify(runs))
})

test('even on a fresh command a personal scent overrides colony focus until the worker is relieved',()=>{
  const w=restore(),s=house(w),a=s.ants[0],f=s.foods[1]
  command(s,{type:'cancel'})
  assert.equal(a.scentId,undefined)
  command(s,{type:'move',x:f.x,y:f.y,scentId:f.id})
  command(s,{type:'assign',id:0})
  assert.equal(a.scentId,1)
  const other=worker(s)
  command(s,{type:'follow',id:other.id})
  assert.equal(s.player,other.id)
  while(s.time<40&&!a.career.delivered)tick(w)
  assert.equal(a.career.delivered,1)
  assert.ok(a.auto)
  assert.equal(s.player,other.id)
})

test('a new marker, retreat, or cancellation ends the accepted trip even if the scent is revealed',()=>{
  for(const action of [{type:'cancel'},{type:'move',x:1500,y:1400},{type:'retreat'}]){
    const w=restore(),s=house(w),a=s.ants[0]
    visit(w,'home')
    visit(w,'house')
    command(s,action)
    s.foods[1].seen=true
    tick(w)
    assert.equal(a.scentId,undefined)
    assert.equal(a.resumeWork,undefined)
    assert.notEqual(a.task,'forage')
    assert.equal(a.auto,false)
  }
})

test('an exhausted source cannot be collected or turn into a permanent offsite order',()=>{
  const w=restore(),s=house(w),a=s.ants[0]
  visit(w,'home')
  s.foods[1].amount=0
  while(s.time<24&&!a.auto)tick(w)
  assert.ok(a.auto)
  assert.equal(a.load,null)
  assert.equal(a.resumeWork,undefined)
  assert.equal(s.foods[1].amount,0)
})

test('Auto resumes after the job queued behind a hand-picked delivery, even when it becomes impossible',()=>{
  for(const job of ['feed','dig','stale']){
    const w=restore(),s=house(w),a=s.ants[0]
    while(s.time<30&&!a.load)tick(w)
    assert.equal(a.load,'protein')
    command(s,{type:job==='stale'?'dig':job,queue:true})
    if(job==='stale')s.rooms=4
    visit(w,'home')
    while(s.time<110)tick(w)
    assert.ok(a.auto,job)
    assert.equal(a.resumeWork,undefined)
    assert.equal(a.afterDrop,null)
    if(job==='dig')assert.equal(a.career.dug,1)
    if(job==='feed')assert.ok(a.career.fed>0)
    assert.ok(a.career.delivered>=2,job)
  }
})

test('losing an offsite walker keeps her replacement at work',()=>{
  const w=restore(),s=house(w),a=s.ants[0],b=worker(s)
  a.career.life=14
  visit(w,'home')
  while(s.time<50)tick(w)
  assert.equal(s.player,b.id)
  assert.ok(b.auto)
  assert.equal(b.scentId,undefined)
})

test('a nest visit keeps the second underground job, while following a new worker releases it',()=>{
  const w=restore(),s=house(w),a=s.ants[0]
  while(!s.stats.delivered&&s.time<40)tick(w)
  command(s,{type:'feed',queue:true})
  while(a.task!=='feed'&&s.time<50)tick(w)
  command(s,{type:'dig',queue:true})
  assert.equal(a.nextJob,'dig')
  visit(w,'home')
  while(s.time<85)tick(w)
  assert.ok(a.auto)
  assert.equal(a.career.fed,1)
  assert.equal(a.career.dug,1)
  assert.equal(s.rooms,1)
})
