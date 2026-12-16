import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {load} from '../src/save.js'
import assert from 'node:assert/strict'
import {addRelief,shortage} from '../src/shortage.js'
import {pantryHTML,pantryOrder} from '../src/pantry.js'
import {supplyRoute} from '../src/supply.js'
import {campaign,site,visit} from '../src/campaign.js'
import {createGame} from '../src/sim.js'

function drought(){
  const w=campaign(createGame(42),'guard')
  for(const id of ['home','house','creek','desert']){
    const n=site(w,id)
    n.owner='us'
    n.sim??=createGame(42+n.index)
    n.sim.sugar=24
  }
  const creek=site(w,'creek'),desert=site(w,'desert')
  const house=site(w,'house'),home=site(w,'home')
  const s=creek.sim
  s.sugar=0
  s.hungry=73.5
  s.pledge={to:'desert',source:0,kind:'sugar',needed:6,packed:2,state:'reserve'}
  for(const f of s.foods)if(f.kind==='sugar')f.seen=false
  desert.sim.sugar=10
  desert.sim.climate={closed:true,event:'drought'}
  const view=()=>shortage(w,creek,true)
  return {w,s,creek,desert,house,home,view}
}

test('both ends can be visited and reviewed while the carrier has no reported fruit',()=>{
  const {w,view}=drought()
  const before=structuredClone(w)
  const {actions,status,detail}=view()
  assert.match(status,/0 sugar.*No known fruit.*Mojave Wash has 10/)
  assert.match(detail,/No fresh fruit reported at Willow Creek/)
  assert.match(actions,/1 worker · 10 sugar.*at base upkeep.*Noon travel costs extra/)
  assert.match(actions,/Risk of loss in ~47s/)
  assert.match(pantryHTML(w),/worker loss in 47s/)
  assert.deepEqual(w,before)
  for(const id of ['creek','desert']){
    assert.ok(actions.includes('data-act="visit:'+id+'"'))
    assert.ok(actions.includes('data-act="pantries::'+id+'"'))
    assert.ok(visit(w,id))
    assert.equal(w.active,id)
  }
})

test('no unseen fruit, pending windfall, or hidden alarm changes the response',()=>{
  const {s,view}=drought()
  const f=s.foods.find(f=>f.kind==='sugar'&&f.id!==s.pledge.source)
  const read=()=>{const {title,status,detail,actions}=view();return {title,status,detail,actions}}
  f.amount=0
  const empty=read()
  Object.assign(f,{amount:24,taught:true,alarm:s.time+60,fell:s.time+130,name:'Secret berry'})
  assert.deepEqual(read(),empty)
  f.seen=true
  f.taught=false
  assert.match(read().detail,/alarm/)
  f.alarm=0
  assert.match(read().detail,/Secret berry .*teach the trail/)
})

test('a claimed donor cannot grant the other route or a stale request',()=>{
  const {w,s,home,house,creek,view}=drought()
  assert.match(view().actions,/relief:creek:house:creek/)
  assert.match(view().actions,/relief:creek:house:desert/)
  assert.match(addRelief(w,'creek','house','desert'),/now shares with Mojave Wash/)
  assert.equal(house.aid,'desert')
  assert.ok(shortage(w,creek),'the sending pantry still needs help')
  assert.doesNotMatch(view().actions,/relief:creek:house:/)
  assert.match(addRelief(w,'creek','house','creek'),/No open/)
  assert.equal(house.aid,'desert')
  assert.match(addRelief(w,'creek','home','garden'),/No open/)
  assert.match(addRelief(w,'creek','home','creek'),/now shares with Willow Creek/)
  assert.equal(home.aid,'creek')
  assert.equal(s.pledge.packed,2)
  assert.equal(w.trips.length,0)
  assert.equal(home.sim.sugar,24)
  assert.equal(house.sim.sugar,24)
})

test('holding back reserves on one route does not disable emergency matching',()=>{
  const {w,house,home,view}=drought()
  assert.match(pantryOrder(w,'pantries:respond:creek:house'),/Sharing spare/)
  assert.ok(house.respond)
  assert.match(addRelief(w,'creek','house','creek'),/No open/)
  assert.ok(house.respond)
  home.sim.pledge={to:'creek',kind:'sugar',packed:4}
  assert.match(view().actions,/Oak Hollow · 24 stored · also packs for Willow Creek/)
  assert.match(view().actions,/relief:creek:home:desert/)
  home.sim.sugar=15
  assert.match(addRelief(w,'creek','home','desert'),/No open/)
  assert.equal(home.sim.pledge.packed,4)
  home.sim.sugar=16
  home.sim.climate={closed:true}
  assert.match(addRelief(w,'creek','home','desert'),/No open/)
})

test('a busy bridge stays available to plan, with no promise of immediate arrival',()=>{
  const {w,house,view}=drought()
  house.sim.lineage={recognition:50}
  const route=supplyRoute(w,'house','creek')
  w.trips.push({from:'house',to:'creek',kind:'supply',duration:25,progress:.25,route,barrier:{from:'house',to:'creek'}})
  assert.equal(view().options.find(o=>o.n===house).eta,50)
  assert.match(view().actions,/To Mojave Wash · 50s · lane busy · scent gap costs 2/)
  assert.match(view().actions,/\+4 due in ~19s/)
  w.trips[0].cargo='protein'
  assert.doesNotMatch(view().actions,/due in/)
  delete w.trips[0].cargo
  w.trips[0].interrupted='creek'
  assert.doesNotMatch(view().actions,/due in/)
})

test('the two route offers warn when a standing assignment already claims a common leg',()=>{
  const {w,home,view}=drought()
  const oakToWillow=()=>view().feeders.find(row=>row.n===home)
  assert.equal(oakToWillow().shared,false)
  assert.match(addRelief(w,'creek','house','desert'),/shares with Mojave Wash/)
  assert.equal(oakToWillow().shared,true)
  assert.match(view().actions,/To Willow Creek · 50s · shared lane/)
  assert.doesNotMatch(view().actions,/relief:creek:house:/)
})

test('only a hurt resident scout gets a personal return cue',()=>{
  const {desert,view}=drought()
  const a=desert.sim.ants.find(a=>!a.rival)
  Object.assign(a,{task:'scout',health:.42,inside:false})
  assert.match(view().actions,/watchScout:desert:0.*Follow Worker 1 · 42% strength/)
  for(const change of [{visiting:true},{rival:true},{load:'sugar'},{inside:true},{health:1},{task:'flee'}]){
    const save={...a}
    Object.assign(a,change)
    assert.doesNotMatch(view().actions,/watchScout/)
    Object.assign(a,save,{visiting:false})
  }
})

test('a Monterey harvest pledge keeps its cargo when Pantry offers reserve sugar to Mojave',()=>{
  // Force a shortage on a legacy seven-nest network to check coexistence.
  // This is a rule test, separate from the earned seed-42 campaign comparison.
  const {realm:w,s}=load(gunzipSync(readFileSync('tests/fixtures/saves/rose-v3.json.gz')).toString())
  site(w).sim=s
  const house=site(w,'house'),creek=site(w,'creek'),desert=site(w,'desert')
  assert.equal(house.sim.pledge.to,'coast')
  assert.equal(creek.sim.pledge.to,'desert')
  house.sim.pledge.packed=4
  const packing=structuredClone(house.sim.pledge)
  creek.sim.pledge.state='dry'
  creek.sim.sugar=desert.sim.sugar=2
  for(const f of creek.sim.foods)if(f.kind==='sugar')f.amount=0
  const view=()=>shortage(w,creek,true)
  house.sim.sugar=15
  assert.doesNotMatch(view().actions,/relief:creek:house:/)
  house.sim.sugar=16
  assert.match(view().actions,/Pantry Lane · 16 stored · also packs for Monterey Dunes/)
  assert.ok(view().options.find(row=>row.n===house).shared)
  assert.ok(view().feeders.find(row=>row.n===house).shared)
  assert.match(addRelief(w,'creek','house','desert'),/shares with Mojave Wash/)
  assert.deepEqual(house.sim.pledge,packing)
  assert.equal(house.sim.sugar,16)
})
