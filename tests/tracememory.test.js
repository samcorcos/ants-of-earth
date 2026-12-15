import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {advance,campaign,site} from '../src/campaign.js'
import {recordTrace,traceHTML} from '../src/tracememory.js'

test('a real peach delivery survives a mid-haul save and retains its turns and entrance',()=>{
  let w=campaign(createGame(42))
  const tick=()=>{
    step(site(w).sim)
    advance(w,1/30)
  }
  const s=site(w).sim
  command(s,{type:'move',...s.foods[0]})
  for(let i=0;i<300&&!s.foods[0].seen;i++)tick()
  command(s,{type:'food',id:0})
  const samples=[]
  for(let i=0;i<900&&!site(w).memories?.length;i++){
    tick()
    const a=site(w).sim.ants[0]
    if(a.load&&!a.inside)samples.push({x:a.x,y:a.y})
    if(samples.length===20)w=JSON.parse(JSON.stringify(w))
  }
  const [r]=site(w).memories
  assert.equal(r.fate,'Delivered')
  assert.equal(r.worker,1)
  assert.equal(r.cargo,'sugar')
  assert.equal(r.name,'Peach')
  assert.deepEqual(r.path[0],samples[0])
  assert.deepEqual(r.path.at(-1),s.home)
  assert.ok(samples.length>20&&r.path.length<samples.length/4)
  assert.equal(r.end,w.time)
  assert.ok(r.start<r.end)
  // Compare against every observed position, including the bend around the rock.
  for(const p of samples){
    assert.ok(r.path.slice(1).some((b,i)=>{
      const a=r.path[i],x=b.x-a.x,y=b.y-a.y
      const t=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y)))
      return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)<.15
    }))
  }
  site(w).sim.lineage.generation=200
  site(w).sim.foods[0].name='Other'
  assert.match(traceHTML(w,'home'),/Gen 0 .*Worker 1 · Peach · Delivered/)
  delete site(w).sim
  assert.match(traceHTML(w,'home'),/Gen 0 .*Worker 1 · Peach · Delivered/)
})

test('memory bounds, fates and preservation across generations',()=>{
  const s=createGame(),w=campaign(s),n=site(w),a=s.ants[0]
  const record=()=>{w.tick++;w.time+=1/30;recordTrace(w,n)}
  a.source=0
  a.load='sugar'
  for(let i=0;i<400;i++){
    a.x++;a.y+=i%2?1:-1
    record()
  }
  a.load=null
  record()
  const first=n.memories[0]
  assert.equal(first.fate,'Load lost')
  assert.equal(first.sampled,true)
  assert.ok(first.path.length<=160)
  for(let gen=1;gen<25;gen++){
    s.lineage.generation=gen
    for(let i=0;i<4;i++){
      a.load='sugar'
      record()
      a.load=null
      a.career.delivered++
      record()
    }
  }
  a.load='sugar'
  record()
  s.ants=s.ants.filter(b=>b!==a)
  record()
  assert.equal(n.memories.at(-1).fate,'Carrier lost')
  assert.equal(n.memories.at(-1).generation,24)
  assert.equal(n.memories.length,16)
  assert.equal(n.memories[0],first)
  assert.deepEqual(s.traceRuns,{})
})

import {readFileSync} from 'node:fs'
import {load,dump} from '../src/save.js'
import {retrace} from '../src/old-trail.js'

function haul(name){
  const {s,realm:w}=load(readFileSync(new URL('./fixtures/saves/'+name+'.json',import.meta.url),'utf8'))
  site(w).sim=s
  if(!s.drag)command(s,{type:'drag',key:'2'})
  return w
}
function until(w,condition){
  const s=site(w).sim
  for(let t=0;t<1800&&!condition(s);t++){
    step(s)
    advance(w,1/30)
  }
  assert.ok(condition(s))
}
test('one shared path reaches the gate before any protein is delivered',()=>{
  let w=haul('beetle')
  until(w,s=>s.drag?.step==='pull'&&s.drag.y<1460)
  const s=site(w).sim
  delete site(w).sim
  const d=load(dump({s,realm:w}))
  w=d.realm
  const n=site(w)
  n.sim=d.s
  until(w,s=>s.scrap)
  const r=n.memories.at(-1)
  assert.equal(r.fate,'Cut at gate')
  assert.deepEqual(new Set([r.worker,r.partner]),new Set([1,2]))
  assert.equal(r.leg,'Shared pull')
  assert.ok(Math.hypot(r.path[0].x-1300,r.path[0].y-1550)<2)
  assert.deepEqual(r.path.at(-1),s.home)
  assert.equal(retrace(n,r),undefined)
  assert.equal(n.sim.stats.delivered,s.stats.delivered)
  until(w,g=>g.stats.delivered===s.stats.delivered+3)
  assert.deepEqual(n.memories.filter(m=>m.name==='Beetle'),[r])
})
test('a v4 partial haul starts at the saved piece and recovery begins where the team stopped',()=>{
  const w=haul('pulling-v4'),n=site(w),s=n.sim
  const {x,y}=s.drag
  until(w,g=>g.drag.y<y-20)
  command(s,{type:'drag',key:'cancel'})
  until(w,()=>n.memories.at(-1).fate==='Grip lost')
  const gap=n.memories.at(-1)
  assert.equal(gap.leg,'Already moving')
  assert.ok(Math.hypot(gap.path[0].x-x,gap.path[0].y-y)<2)
  assert.equal(gap.recoverUntil,s.fragment.until)
  command(s,{type:'drag',key:'rescue'})
  until(w,g=>g.scrap)
  const recovered=n.memories.at(-1)
  assert.equal(recovered.leg,'Recovered piece')
  const end=gap.path.at(-1),start=recovered.path[0]
  assert.ok(Math.hypot(start.x-end.x,start.y-end.y)<2)
  assert.equal(recovered.fate,'Cut at gate')
})
