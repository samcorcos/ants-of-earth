import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {command,createGame,step,worker} from '../src/sim.js'
import {advance,order,site} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {load} from '../src/save.js'
import {recruitOrder,sampleTrails} from '../src/recruit.js'
import {searchOrder,searchHTML,searchTarget} from '../src/search.js'

test('an unreported pin cannot mask a local scent or reveal distant stock to Adapt',()=>{
  const s=createGame(),a=worker(s),f=s.foods[0]
  searchOrder(s,'adapt')
  recruitOrder(s,'gate')
  assert.match(searchHTML(s),/nearby scents/)
  const target=()=>searchTarget(s,a,'sugar')
  const first=target()
  assert.deepEqual(first.point,{x:f.x,y:f.y})
  Object.defineProperty(s.foods[6],'amount',{get(){throw Error('remote count')}})
  Object.defineProperty(f,'seen',{get(){throw Error('player pin')}})
  assert.deepEqual(target(),first)
  f.alarm=s.time+10
  assert.notDeepEqual(target().point,first.point)
  f.alarm=0
  f.amount=0
  assert.notDeepEqual(target().point,first.point)
})

test('the same site becomes known from a visit or a report heard at the gate',()=>{
  const s=createGame(),a=worker(s),b=worker(s),f=s.foods[0]
  searchOrder(s,'adapt')
  recruitOrder(s,'gate')
  f.seen=true
  const target=()=>searchTarget(s,a,'sugar').point
  const peach={x:f.x,y:f.y}
  Object.assign(b,peach)
  sampleTrails(s)
  assert.deepEqual(target(),peach)
  Object.assign(b,s.home)
  sampleTrails(s)
  assert.notDeepEqual(target(),peach)
  Object.assign(a,peach)
  sampleTrails(s)
  Object.assign(a,{x:s.home.x+100,y:s.home.y})
  assert.notDeepEqual(target(),peach)
  f.fell=s.time=1
  assert.deepEqual(target(),peach)
})

// Playable Oak Hollow fork. At 8:45 #02 has seen the plum in one branch
// but not the other. She is still out in the field and has left no marks.
test('worker 01 finds and stores plum even if 02 already pinned it two units away',()=>{
  for(const radius of [181,179]){
    const {s,realm:w}=load(gunzipSync(readFileSync('src/turns/move.json.gz')).toString())
    site(w).sim=s
    const a=s.ants[0],b=s.ants.find(c=>!c.rival&&c.number===2),f=s.foods[3]
    function tick(){step(s);recordHistory(s);advance(w,1/30)}
    searchOrder(s,'adapt')
    recruitOrder(s,'gate')
    command(s,{type:'switch',id:b.id})
    command(s,{type:'move',x:f.x+radius,y:f.y})
    for(let i=0;i<150;i++)tick()
    command(s,{type:'switch',id:a.id})
    command(s,{type:'move',x:700,y:1200})
    command(s,{type:'switch',id:b.id})
    while(a.task!=='idle'&&s.time<530)tick()
    order(w,'reserve')
    assert.equal(f.seen,radius<180)
    assert.equal(s.recruit.reports[f.id],undefined)
    assert.equal(s.recruit.memory[a.id][f.id],undefined)
    const before=a.career.delivered
    tick()
    assert.match(a.reason,/sweet scent/)
    assert.deepEqual(a.target,{x:f.x,y:f.y})
    for(let i=0;i<30*30&&a.career.delivered===before;i++)tick()
    assert.equal(a.career.delivered,before+1)
    assert.equal(a.searchSample,null)
    assert.equal(s.harvestReports.sugar[4].worker,a.number)
  }
})
