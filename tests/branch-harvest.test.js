import assert from 'node:assert/strict'
import test from 'node:test'
import {createGame,command,worker,step} from '../src/sim.js'
import {campaign,site,advance,order} from '../src/campaign.js'
import {inherit} from '../src/lineage.js'
import {heat} from '../src/terrain.js'
import {relocate,settle} from '../src/migration.js'
import {harvestHTML,harvestOrder,harvestLink} from '../src/harvest.js'
import {pledgeHTML,pledgeStep,packDeposit,pledgeOrder} from '../src/pledge.js'

function field(age=0,family='sun'){
  const s=createGame(42),w=campaign(s,'seed')
  const home=site(w),d=site(w,'garden'),t=createGame(73)
  d.sim=t
  d.owner='us'
  t.lineage=inherit(s.lineage,d.id,family,73)
  t.habitat=d.id
  t.sugar=7
  t.brood=[]
  for(const f of t.foods)f.amount=0
  worker(t)
  const out=worker(t)
  const trip=relocate(d,home,1,out.id)
  settle(d,home,{...trip,duration:40})
  s.sugar=12
  s.foods[0].seen=true
  s.time=age
  s.tick=30*age
  s.heat=heat(age)
  const [host,guest]=s.ants.filter(a=>!a.rival)
  for(const a of [host,guest])command(s,{type:'role',id:a.id,role:'carrier'})
  return w
}
function pair(w,send=true){
  const s=site(w).sim
  const [a,b]=s.ants.filter(a=>!a.rival)
  return harvestOrder(w,(send?'share':'home')+'-'+a.id+'-'+b.id+'-0')
}
function run(w,until,seconds=140){
  for(let i=0;i<seconds*30;i++){
    const s=site(w).sim
    if(until(s))return
    step(s)
    advance(w,1/30)
  }
  assert.fail('No result '+JSON.stringify(site(w).sim.harvestPair))
}
const crew=s=>s.ants.filter(a=>!a.rival)
const clone=w=>JSON.parse(JSON.stringify(w))

test('Orders can open a route with or without inspecting a worker',()=>{
  assert.equal(harvestLink(createGame()),'')
  const w=field(),s=site(w).sim
  assert.match(harvestLink(s),/Share a fruit patch/)
  assert.match(harvestLink(s,crew(s)[1]),/Share a fruit patch/)
  pair(w)
  assert.match(harvestLink(s),/Shared route · Peach/)
  assert.match(harvestLink(s,crew(s)[0]),/Shared route · Peach/)
  const old=field()
  site(old,'garden').sim.seed++
  assert.match(harvestHTML(old,site(old)),/No migrant here has a living home nest/)
})

test('two actual Repeat routes, one named shipment, no extra sugar after reloading',()=>{
  const w=field(),keep=clone(w)
  const s=site(w).sim,donor=site(w,'garden')
  const before=structuredClone(w)
  assert.match(harvestHTML(w,site(w)),/Repeat \+ send to Rose Garden/)
  assert.match(harvestHTML(w,site(w)),/Any worker can take the last fruit, but only #2 packs this gift/)
  assert.deepEqual(w,before)
  assert.match(pair(w),/repeating Peach/)
  assert.match(pair(keep,false),/repeating Peach/)
  assert.ok(crew(s).every(a=>a.haul.source===0&&a.role==='carrier'))
  assert.equal(packDeposit(s,{source:0,load:'sugar',id:s.player},2),0)
  run(w,b=>b.pledge?.packed===2)
  assert.equal(s.pledge.last.id,s.harvestPair.guest.id)
  assert.match(pledgeHTML(w,site(w),donor),/one shipment from Worker 2 only/)
  const loaded=clone(w),t=site(loaded).sim
  run(loaded,b=>b.harvestPair.sentAt!=null)
  const r=t.harvestPair
  assert.equal(t.pledge,undefined)
  assert.equal(r.guest.loads,3)
  assert.equal(r.guest.sugar,6)
  assert.ok(r.host.loads>=2)
  const cargo=loaded.trips.filter(t=>t.kind==='supply')
  assert.equal(cargo.length,1)
  assert.equal(cargo[0].packedBy,r.guest.number)
  run(keep,b=>b.tick===t.tick)
  assert.equal(site(keep).sim.sugar,t.sugar+6)
  const transit=clone(loaded)
  const loss=clone(loaded)
  order(loss,'split','garden')
  run(loss,b=>b.harvestPair.delivered!=null)
  assert.equal(site(loss).sim.harvestPair.delivered,0)
  assert.equal(loss.deliveries??0,0)
  harvestOrder(transit,'stop-pair')
  assert.ok(crew(site(transit).sim).every(a=>!a.haul&&a.role==='carrier'))
  run(transit,b=>b.harvestPair.delivered!=null)
  assert.equal(site(transit).sim.harvestPair.delivered,6)
  assert.equal(transit.deliveries,1)
  assert.match(harvestHTML(transit,site(transit)),/Rose Garden received 6/)
  assert.match(harvestOrder(transit,'clear-pair'),/another patch/)
})

test('an ordinary supply line can be packed by different workers from the same patch',()=>{
  const w=field(),s=site(w).sim,donor=site(w,'garden')
  assert.match(pledgeHTML(w,site(w),donor),/Any worker returning from the chosen patch can pack/)
  pledgeOrder(w,donor.id,0)
  assert.match(pledgeHTML(w,site(w),donor),/Any worker returning from this patch can pack/)
  for(const a of crew(s)){
    Object.assign(a,{source:0,load:'sugar'})
    assert.equal(packDeposit(s,a,2),2)
    assert.equal(s.pledge.last.id,a.id)
  }
  assert.equal(s.pledge.packed,4)
})

test('morning and evening reverse the advantage on one patch at one nest',()=>{
  for(const age of [290,643]){
    const w=field(age)
    pair(w,false)
    run(w,s=>s.harvestPair.host.loads>=1&&s.harvestPair.guest.loads>=1)
    const {host,guest}=site(w).sim.harvestPair
    assert.equal(host.sugar,2)
    assert.equal(guest.sugar,2)
    assert.deepEqual([host.seeds,guest.seeds],age===290?[0,1]:[1,0])
    assert.deepEqual([host.grain,guest.grain],age===290?['closed','stored']:['stored','closed'])
    assert.match(harvestHTML(w,site(w)),/outside her gathering hours/)
  }
})

test('a partial basket unpacks only once when the worker leaves, the patch dries or the destination changes',()=>{
  const start=field()
  pair(start)
  run(start,s=>s.pledge?.packed===2)
  for(const action of ['lost','role','dry','renew','replaced','full','sever','cancel','move']){
    const w=clone(start),s=site(w).sim
    const n=site(w,'garden')
    const b=crew(s).find(a=>a.origin)
    const before=s.sugar
    if(action==='lost')s.ants=s.ants.filter(a=>a!==b)
    if(action==='role')command(s,{type:'role',id:b.id,role:'nurse'})
    if(action==='dry')s.foods[0].amount=0
    if(action==='renew')s.foods[0].fell=s.time
    if(action==='replaced')n.sim.seed++
    if(action==='full')n.sim.sugar=18
    if(action==='sever')order(w,'split','garden')
    if(action==='cancel')harvestOrder(w,'keep')
    if(action==='move'){
      command(s,{type:'releaseHaul',id:b.id})
      worker(s)
      assert.ok(relocate(site(w),n,1,b.id))
    }
    pledgeStep(w,site(w),assert.fail,()=>{})
    assert.equal(s.pledge,undefined,action)
    assert.ok(s.harvestPair.stopped)
    pledgeOrder(w,'stop')
    assert.equal(s.sugar,before+(action==='move'?1:2),action)
  }
})

test('a protected job, stale selection or busy colony line remains untouched',()=>{
  for(const change of [{role:'nurse'},{auto:false},{task:'feed'},{task:'dig'},{errand:'other'},
      {haul:{source:8}},{health:.7},{load:'sugar'},{visiting:true},{grip:true}]){
    const w=field(),s=site(w).sim
    Object.assign(crew(s)[1],change)
    const before=structuredClone(w)
    assert.match(pair(w),/no longer free/)
    assert.deepEqual(w,before)
  }
  const w=field(),s=site(w).sim
  pledgeOrder(w,'garden',0)
  assert.match(pair(w),/Stop the current supply line/)
  assert.equal(s.harvestPair,undefined)
  assert.equal(s.pledge.source,0)
})

test('following an available General chooses her and an almost empty patch cannot promise six sugar',()=>{
  const w=field(),s=site(w).sim
  const b=crew(s).find(a=>a.origin)
  const a=worker(s)
  command(s,{type:'follow',id:a.id})
  const key='-'+a.id+'-'+b.id+'-0'
  assert.ok(harvestHTML(w,site(w)).includes('harvest:share'+key))
  s.foods[0].amount=2
  assert.match(harvestOrder(w,'share'+key),/at least three loads/)
  assert.equal(s.harvestPair,undefined)
  harvestOrder(w,'home'+key)
  assert.equal(s.harvestPair.host.number,a.number)
  assert.equal(s.ants[0].haul,undefined)
})

test('the last piece pays after unloading, including when the source reads empty',()=>{
  const w=field()
  const s=site(w).sim
  pair(w)
  const b=crew(s).find(a=>a.origin)
  run(w,t=>t.pledge?.packed===4&&b.load==='sugar')
  s.foods[0].amount=0
  const split=clone(w),delayed=site(split).sim
  const carrier=crew(delayed).find(a=>a.origin)
  // Run the workers right through their last unload and the automatic
  // release from Repeat before the next periodic convoy dispatch.
  for(let i=0;i<30*25&&carrier.haul;i++)step(delayed)
  assert.equal(carrier.haul,undefined)
  assert.equal(delayed.pledge.packed,6)
  let departed=0
  pledgeStep(split,site(split),()=>departed++,()=>{})
  assert.equal(departed,1)
  run(w,t=>t.harvestPair.sentAt!=null)
  assert.equal(s.harvestPair.guest.sugar,6)
  assert.equal(w.trips.filter(t=>t.kind==='supply').length,1)
})

test('a replacement Repeat on the same fruit is a fresh order and cannot spend the old pledge',()=>{
  const w=field()
  const s=site(w).sim
  pair(w)
  const b=crew(s).find(a=>a.origin)
  run(w,t=>t.pledge?.packed===2)
  const before=s.sugar
  command(s,{type:'switch',id:b.id})
  command(s,{type:'repeat',id:0})
  assert.equal(b.haul.source,0)
  pledgeStep(w,site(w),assert.fail,()=>{})
  assert.equal(s.sugar,before+2)
  assert.equal(s.pledge,undefined)
  harvestOrder(w,'stop-pair')
  assert.equal(b.haul.source,0)
  run(w,()=>b.haul?.loads>=1)
  assert.equal(s.harvestPair.guest.loads,1)
})

test('an independent daughter can use a gift for a competing queen, without a return cargo or mission credit',()=>{
  const w=field(0,'shade'),d=site(w,'garden'),s=site(w).sim,t=d.sim
  // A controlled nest is about to reach the six adults required to launch.
  // Its next 90 seconds of work, the donor controls and the brood match.
  t.brood=Array.from({length:4},()=>({stage:'pupa',progress:.625}))
  Object.assign(t,{sugar:23,protein:6,rooms:2,capacity:10})
  t.stats.fed=5
  order(w,'split',d.id)
  assert.equal(d.owner,'kin')
  const keep=clone(w)
  assert.match(harvestHTML(w,site(w)),/independent/)
  assert.match(pair(w),/repeating Peach/)
  pair(keep,false)
  run(w,b=>b.harvestPair.sentAt!=null)
  const outgoing=w.trips.find(t=>t.kinEndpoint===d.id)
  assert.equal(outgoing.kind,'supply')
  assert.equal(outgoing.packedBy,s.harvestPair.guest.number)
  assert.match(order(w,'exchange',d.id),/Harvest gift on the trail/)
  assert.match(order(w,'reunite',d.id),/Harvest gift on the trail/)
  assert.ok(!w.trips.some(t=>t.kind==='kinReturn'))
  const restored=clone(w)
  const lost=clone(w)
  site(lost,'garden').sim.seed++
  run(lost,b=>b.harvestPair.delivered!=null)
  assert.equal(site(lost).sim.harvestPair.delivered,0)
  run(restored,b=>b.harvestPair.delivered!=null)
  assert.equal(site(restored).sim.harvestPair.delivered,6)
  assert.equal(restored.deliveries??0,0)
  assert.equal(site(restored,'garden').owner,'kin')
  assert.match(harvestHTML(restored,site(restored)),/Review Rose Garden/)
  run(restored,b=>b.time>=170,190)
  run(keep,b=>b.time>=170,190)
  assert.ok(restored.trips.some(t=>t.kind==='kin'&&t.from==='garden')||
    restored.nodes.some(n=>n.owner==='kin'&&n.parent==='garden'))
  assert.ok(!keep.trips.some(t=>t.kind==='kin'&&t.from==='garden')&&!keep.nodes.some(n=>n.owner==='kin'&&n.parent==='garden'))
})

test('a gift cannot displace actual trade, drain reserves or silently switch recipients',()=>{
  const w=field(),d=site(w,'garden')
  d.sim.protein=5
  order(w,'split',d.id)
  assert.match(pledgeOrder(w,d.id,0),/Choose another nest/)
  const busy=clone(w),empty=clone(w)
  order(busy,'exchange',d.id)
  assert.match(pair(busy),/Waiting for traffic/)
  assert.equal(site(busy).sim.harvestPair,undefined)
  site(empty).sim.sugar=5
  assert.match(pair(empty),/Restoring local reserves/)
  pair(w)
  run(w,b=>b.pledge?.packed===2)
  for(const change of ['owner','trade','reserve']){
    const branch=clone(w),s=site(branch).sim
    if(change==='owner')site(branch,d.id).owner='us'
    if(change==='trade')order(branch,'exchange',d.id)
    if(change==='reserve')s.sugar=5
    const stash=s.sugar
    pledgeStep(branch,site(branch),assert.fail,()=>{})
    assert.equal(s.pledge,undefined,change)
    assert.equal(s.sugar,stash+2,change)
    assert.ok(s.harvestPair.stopped)
    assert.equal(s.harvestPair.sentAt,undefined)
  }
})

test('scent refusal is forecast and costs real fruit on the gift route',()=>{
  const w=field(),d=site(w,'garden'),s=site(w).sim
  order(w,'split',d.id)
  delete s.familiar
  d.sim.lineage.recognition=0
  s.lineage.recognition=100
  assert.match(harvestHTML(w,site(w)),/Only four sugar would arrive/)
  pair(w)
  run(w,b=>b.harvestPair.delivered!=null)
  assert.equal(s.harvestPair.delivered,4)
  assert.equal(d.refusal.delivered,4)
  assert.equal(w.deliveries??0,0)
})
