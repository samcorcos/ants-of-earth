import assert from 'node:assert/strict'
import test from 'node:test'
import {advance,blocked,campaign,launch,order,site,visit,workers} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {command,step} from '../src/sim.js'
import {mature} from './mature.js'

const home = w => site(w,'home').sim
const house = w => site(w,'house').sim
const sisters = s => s.ants.filter(a => !a.rival)
const saved = w => JSON.parse(JSON.stringify(w))
const occupancy = s => workers(s) + s.brood.length + (s.incoming || 0) + (s.outgoing || 0)

// Birth timestamps use each nest's own clock. Compare the worker's age.
function careers(s,ants){
  return ants.map(({career:{born,...rest}}) => ({...rest,age:Math.round(s.time-born)}))
    .sort((a,b) => a.age-b.age)
}

function run(w,seconds){
  for(let i=0;i<seconds*30;i++){
    const s = site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}

// Reach a real decision point. A founder can make space herself long before
// the next worker emerges. Clone the two moments to keep the cases independent.
const opening = campaign(mature().s)
launch(opening,'house',0)
run(opening,36)
const dug = structuredClone(opening)
assert.ok(visit(dug,'house'))
command(house(dug),{type:'dig'})
run(dug,46)
assert.ok(visit(dug,'home'))
assert.equal(house(dug).rooms,1)

function refused(w,kind='move1',id='house'){
  const before = saved(w)
  order(w,kind,id)
  assert.deepEqual(saved(w),before)
}

test('relocation requires an owned neighboring chamber, enough sugar and two workers staying',()=>{
  refused(structuredClone(opening))
  const w = structuredClone(dug)
  refused(w,'move1','home')
  refused(w,'move1','garden')
  const creek = site(w,'creek')
  creek.owner='us'
  creek.sim=structuredClone(house(w))
  refused(w,'move1','creek')
  home(w).sugar=2
  refused(w,'move3')
  home(w).sugar=10
  home(w).ants=sisters(home(w)).slice(0,4)
  refused(w,'move3')
  order(w,'move1','house')
  assert.equal(workers(home(w)),3)
  order(w,'move1','house')
  assert.equal(workers(home(w)),2)
  refused(w)
})

test('the selected ant, loaded, injured, deployed and manual workers stay at home',()=>{
  const w = structuredClone(dug)
  const s = home(w)
  const [selected,loaded,injured,deployed,manual,carrier,...others] = sisters(s)
  assert.equal(selected.id,s.player)
  loaded.load='sugar'
  injured.health=.1
  s.group={members:[{id:deployed.id}]}
  manual.auto=false
  for(const a of others)a.auto=false
  carrier.role='carrier'
  refused(w,'move3')
  order(w,'move1','house')
  assert.equal(workers(s),9)
  assert.ok(!s.ants.includes(carrier))
  assert.equal(s.ants.find(a => a.id===selected.id),selected)
  assert.equal(loaded.load,'sugar')
  delete s.group
  run(w,41)
  const arrival = sisters(house(w)).find(a => a.role==='carrier')
  assert.equal(arrival.origin,site(w,'home').name)
  assert.deepEqual(careers(house(w),[arrival]),careers(s,[carrier]))
})

test('three migrants survive a saved journey and arrive exactly once with distinct identities',()=>{
  const w = structuredClone(dug)
  const donor = home(w)
  const sugar = donor.sugar
  const original = sisters(donor)
  order(w,'move3','house')
  const departed = original.filter(a => !donor.ants.includes(a))
  assert.equal(departed.length,3)
  assert.equal(donor.sugar,sugar-3)
  assert.equal(donor.stats.lost,0)
  assert.equal(house(w).incoming,3)
  assert.equal(workers(house(w)),1)
  assert.ok(w.trips.some(t => t.from==='home' && t.to==='house' && t.duration===40))
  run(w,17)
  const restored = saved(w)
  for(const state of [w,restored]){
    run(state,22)
    assert.equal(workers(house(state)),1)
    assert.equal(house(state).incoming,3)
    run(state,2)
    const target = house(state)
    assert.equal(target.incoming,0)
    assert.equal(workers(target),4)
    assert.equal(workers(home(state)),7)
    assert.equal(new Set(target.ants.map(a => a.id)).size,target.ants.length)
    assert.equal(new Set(sisters(target).map(a => a.number)).size,4)
    const migrants = sisters(target).filter(a => a.origin)
    assert.equal(migrants.length,3)
    assert.deepEqual(careers(target,migrants),careers(home(state),departed))
    assert.ok(!state.trips.some(t => t.to==='house'))
  }
  assert.deepEqual(saved(w),saved(restored))
})

test('reservations count against both additional transfers and queen laying until arrival',()=>{
  const w = structuredClone(dug)
  const target = house(w)
  order(w,'move3','house')
  assert.equal(occupancy(target),6)
  refused(w,'move3')
  order(w,'move1','house')
  assert.equal(occupancy(target),target.capacity)
  refused(w)
  target.lay=100
  run(w,10)
  assert.equal(target.brood.length,2)
  assert.equal(occupancy(target),target.capacity)
  run(w,35)
  assert.equal(workers(target),5)
  assert.equal(occupancy(target),target.capacity)
  assert.equal(target.incoming,0)
})

for(const reason of ['split','fall']){
  test('migrants return to their donor after a destination '+reason,()=>{
    const w = structuredClone(dug)
    order(w,'move3','house')
    run(w,15)
    assert.equal(workers(home(w)),7)
    assert.equal(home(w).outgoing,3)
    assert.equal(occupancy(home(w)),home(w).capacity)
    if(reason==='split')order(w,'split','house')
    else house(w).over=true
    run(w,30)
    assert.equal(site(w,'house').owner,reason==='split'?'kin':'wild')
    assert.equal(house(w).incoming,0)
    assert.equal(workers(house(w)),1)
    assert.equal(workers(home(w)),10)
    assert.equal(home(w).outgoing,0)
    assert.equal(occupancy(home(w)),home(w).capacity)
    assert.ok(!w.trips.some(t => t.to==='house'))
    assert.equal(new Set(home(w).ants.map(a => a.id)).size,home(w).ants.length)
  })
}

test('sending workers to Pantry Lane accelerates the next founding flight at a cost to Oak Hollow',t=>{
  // Compare the same opposition. In an unmodified opening Red may
  // have exhausted its own stores and never attempt the Garden flight.
  const contested=structuredClone(dug)
  Object.assign(site(contested,'garden'),{owner:'red',stores:3,defense:2})
  function settleCreek(send){
    const w = structuredClone(contested)
    if(send)order(w,'move3','house')
    let power
    visit(w,'house')
    order(w,'reserve','house')
    for(let i=0;i<850;i++){
      // Retake the garden before Red can establish a base at the creek.
      if(i===55){
        visit(w,'home')
        order(w,'raid','garden')
        const raid = w.trips.find(t => t.kind==='raid'&&t.to==='garden')
        assert.ok(raid)
        power=raid.power
        visit(w,'house')
      }
      // Wait for the round trip (22s each way). Sending three migrants
      // leaves only five at home during the raid, too few for a flight.
      if(i===101){
        visit(w,'home')
        assert.equal(site(w,'garden').owner,'wild')
        launch(w,'garden',1)
        assert.ok(w.trips.some(t=>t.kind==='found'&&t.to==='garden'))
        visit(w,'house')
      }
      if(!blocked(w,site(w,'creek'))){
        launch(w,'creek',1)
        run(w,51)
        assert.equal(site(w,'creek').owner,'us')
        return {power,seconds:Math.round(w.time-dug.time)}
      }
      run(w,1)
    }
    assert.fail('Cannot settle the creek: '+blocked(w,site(w,'creek')))
  }
  const alone = settleCreek(false)
  const help = settleCreek(true)
  t.diagnostic('Seconds from first chamber until settlement at the creek, unaided '+alone.seconds+', with three migrants '+help.seconds)
  assert.ok(help.seconds<alone.seconds)
  assert.ok(help.power<alone.power)
})

test('separate mating seasons allow adoption at a one-generation scent gap',()=>{
  const w = structuredClone(dug)
  Object.assign(house(w).lineage,{speciated:true,isolation:100,divergence:87,recognition:82})
  assert.equal(home(w).lineage.speciated,false)
  order(w,'move3','house')
  assert.equal(house(w).incoming,3)
  run(w,41)
  assert.equal(workers(house(w)),4)
  assert.equal(house(w).lineage.isolation,100)
  assert.equal(house(w).lineage.recognition,82)
})

test('one successful introduction unlocks both directions, survives saves and leaves breeding unchanged',()=>{
  const w = structuredClone(dug)
  const donor=home(w), target=house(w)
  target.lineage.recognition=81
  assert.equal(target.lineage.speciated,donor.lineage.speciated)
  assert.match(order(w,'move3','house'),/Scent gap 19.*send one sister/)
  refused(w,'move3')
  order(w,'move1','house')
  assert.match(order(w,'move1','house'),/Wait/)
  run(w,20)
  const restored=saved(w)
  run(restored,21)
  const a=home(restored),n=house(restored)
  assert.equal(a.familiar.house,n.seed)
  assert.equal(n.familiar.home,a.seed)
  assert.equal(a.lineage.recognition,100)
  assert.equal(n.lineage.recognition,81)
  assert.equal(n.lineage.speciated,false)
  assert.ok(restored.log.some(event=>event.text.includes('shared scent')))
  order(restored,'move3','house')
  assert.equal(n.incoming,3)
  run(restored,41)
  assert.equal(workers(n),5)
  assert.ok(visit(restored,'house'))
  // The first four workers left four free spaces at home.
  n.sugar=5
  for(const b of sisters(n)){
    Object.assign(b,{auto:true,load:null,health:1,task:'idle'})
  }
  order(restored,'move3','home')
  assert.equal(a.incoming,3)
})

test('a failed introduction never grants scent familiarity to a replacement branch',()=>{
  const w=structuredClone(dug)
  house(w).lineage.recognition=0
  order(w,'move1','house')
  run(w,12)
  const n=site(w,'house')
  n.sim=structuredClone(house(dug))
  n.sim.seed++
  n.sim.lineage.recognition=0
  run(w,30)
  assert.equal(workers(home(w)),10)
  assert.equal(home(w).familiar,undefined)
  assert.equal(house(w).familiar,undefined)
  assert.match(order(w,'move3','house'),/Scent gap 100/)
  order(w,'move1','house')
  assert.equal(house(w).incoming,1)
})

test('an explicit migrant keeps her original attributes and number through the trip',()=>{
  let w=saved(dug)
  const s=home(w)
  const pick=s.ants.findLast(a=>!a.rival&&a.id!==s.player&&a.auto&&!a.load)
  const before=saved(w)
  assert.match(order(w,'chooseMigrant','house',s.player),/no longer free/)
  assert.deepEqual(w,before)
  const stock=s.sugar
  assert.match(order(w,'chooseMigrant','house',pick.id),/leaves/)
  assert.equal(s.sugar,stock-1)
  assert.ok(!s.ants.includes(pick))
  assert.equal(w.trips.find(t=>t.kind==='move').party[0].number,pick.number)
  run(w,11)
  w=saved(w)
  run(w,30)
  const receiver=house(w).ants.find(a=>a.career?.originKey===s.seed+'/'+pick.id)
  assert.ok(receiver)
  assert.equal(receiver.career.originNumber,pick.number)
  assert.equal(receiver.career.inherited.climate,s.lineage.genes.climate)
})
