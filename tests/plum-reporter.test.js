import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,order,launch} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {borderHTML,recount,stamp} from '../src/border.js'
import {dump,load,loadArchive} from '../src/save.js'

const render=w=>borderHTML(w,site(w,'house'))
const sender=(w,number)=>site(w).sim.ants.find(a=>!a.rival&&a.number===number)
function save(w){
  const realm=structuredClone(w),s=site(realm).sim
  delete site(realm).sim
  return dump({s,realm})
}
function rewind(raw){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function crossing(){
  const w=campaign(createGame(42)),s=site(w).sim,n=site(w,'garden')
  for(let i=1;i<7;i++)worker(s)
  Object.assign(s,{sugar:14,protein:3,rooms:2,capacity:10})
  const g=site(campaign(createGame(43))).sim
  Object.assign(g,{habitat:n.id,rooms:1,capacity:7})
  Object.assign(n,{sim:g,owner:'us',parent:'home'})
  s.foods[17].seen=true
  s.border={food:17,marks:2,view:{at:0,marks:2}}
  const a=sender(w,4)
  a.load='sugar'
  a.source=17
  stamp(s,a,s.foods[17])
  return w
}
function deliver(w,a){
  const s=site(w).sim
  recount(s,a)
  a.load=null
}

test('the report keeps the Oak number through migration, launch, archive and a rewind',()=>{
  const start=save(crossing()),w=rewind(start)
  const text=/At Oak Hollow, Worker 04 reported three plum marks/
  assert.doesNotMatch(render(w),text)
  deliver(w,sender(w,4))
  const reported=save(w)
  assert.match(render(w),text)
  assert.match(order(w,'move3','garden'),/Migration/)
  assert.equal(sender(w,4),undefined)
  assert.match(render(w),text)
  assert.match(launch(w,'house',2,true),/Queen in flight/)
  const paid=save(w)
  assert.match(render(w),text)
  assert.equal(save(w),paid)
  const [entry]=loadArchive(JSON.stringify([{id:'crossing',memories:[],save:JSON.parse(paid)}]))
  assert.match(render(rewind(dump(entry.save))),text)
  const replay=rewind(reported)
  assert.ok(sender(replay,4))
  assert.match(render(replay),text)
  assert.match(render(replay),/data-act="flyPass"/)
  const earlier=rewind(start)
  assert.doesNotMatch(render(earlier),text)
  assert.equal(earlier.trips.length,0)
  assert.equal(site(earlier).sim.sugar,14)
})

test('newer returned evidence replaces the report, even if a different worker still carries marks',()=>{
  const w=crossing(),s=site(w).sim
  const old=sender(w,4),a=sender(w,5)
  s.time=1
  Object.assign(a,{source:17,load:'sugar'})
  stamp(s,a,s.foods[17])
  deliver(w,a)
  s.time=2
  deliver(w,old)
  s.ants=s.ants.filter(b=>b!==a)
  s.border.red={number:8,strength:3,at:1}
  assert.match(render(w),/At Oak Hollow, Worker 05/)
  assert.doesNotMatch(render(w),/Worker 04|Worker 08/)
  assert.match(launch(w,'house',2,true),/Queen in flight/)
  s.border.redLaunch=2
  assert.match(render(w),/Both queens took the 26s shortcut. At Oak Hollow, Worker 05/)
})

test('old or incomplete reports never assign a worker from the current roster',()=>{
  for(const damage of [
    r=>delete r.number,r=>delete r.returned,r=>r.number=0,r=>r.number=8,
    r=>r.number='04',r=>r.returned=5,r=>r.returned=-1,
  ]){
    const w=crossing(),s=site(w).sim
    deliver(w,sender(w,4))
    damage(s.border.ours)
    const replay=rewind(save(w))
    assert.match(render(replay),/The last load carried three marks/)
    assert.doesNotMatch(render(replay),/Worker /)
    assert.match(launch(replay,'house',2,true),/Queen in flight/)
    assert.match(render(replay),/three plum marks at Oak Hollow/)
    assert.doesNotMatch(render(replay),/Worker /)
  }
})
