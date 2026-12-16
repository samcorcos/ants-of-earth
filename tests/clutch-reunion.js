// node tests/clutch-reunion.js DIR [sun-dig|sun-fruit|shade-dig|shade-fruit]
// after clutch-workers.js DIR. Compare retaining Rose and backing Oak.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {order,site,cost,visit} from '../src/campaign.js'
import {kinTerms} from '../src/kin-trade.js'
import {kinTarget,flightTerms} from '../src/kin-flight.js'
import {unlocks} from '../src/unlocks.js'
import {batchHistory} from '../src/brood.js'
import {expeditionHTML} from '../src/expedition.js'
import {restore,run,snapshot} from './cultivar-run.js'

const [, ,dir,only]=process.argv
const atlas=(w,id)=>expeditionHTML(w,id,'','',false,unlocks(site(w).sim,w))
const at=w=>Math.round(w.tick/3)/10
const tick=w=>run(w,1/30)
const save=(w,key)=>snapshot(w,key,dir)
const read=key=>restore(readFileSync(join(dir,key+'.json')))
const oak=w=>site(w,'home')
const rose=w=>site(w,'garden')
const money=w=>[oak(w).sim.sugar,rose(w).sim.sugar]
const both=w=>oak(w).owner==='us'&&rose(w).owner==='us'
const intent=w=>kinTarget(w,oak(w))?.id
const moving=w=>w.trips.find(t=>t.kind==='move')

function release(key,immigrant=false){
  const w=read('balance-garden-'+key),g=rose(w),h=oak(w)
  assert.equal(w.active,g.id)
  assert.equal(g.delegated,'standing')
  assert.equal(g.sim.tick,446*30+1)
  if(immigrant){
    assert.ok(visit(w,h.id))
    assert.ok(atlas(w,g.id).includes('data-act="move1:garden"'))
    assert.match(order(w,'move1',g.id),/Migration to Rose Garden/)
    assert.equal(moving(w).duration,40)
    assert.equal(moving(w).party[0].number,5)
    assert.ok(visit(w,g.id))
  }
  assert.ok(atlas(w,h.id).includes('data-act="branch:home"'))
  assert.match(order(w,'split',h.id),/own lineage/)
  for(let i=0;i<30&&!h.intent;i++)tick(w)
  assert.equal(intent(w),'house')
  assert.equal(w.tick,1112*30)
  const {eta}=kinTerms(w,g,h,cost)
  assert.equal(eta,25)
  assert.equal(Math.round(h.intent.at-w.time),45)
  const panel=atlas(w,h.id)
  if(g.sim.sugar>=12)assert.ok(panel.includes('Reunite now to stop this flight'))
  else if(immigrant)assert.ok(panel.includes('cannot switch branches'))
  else assert.ok(panel.includes('Oak Hollow can pay 12 sugar to reunite Rose Garden'))
  const raw=save(w,(immigrant?'moving-':'decision-')+key)
  console.log('notice',key,immigrant?'incoming':'free',at(w),money(w))
  return raw
}

// No intervention. Check every simulation tick through the last dispatch
// that would arrive before the queen. The earliest arrival wins a tie.
function scope(raw,reconsider){
  const w=restore(raw),start=w.tick,g=rose(w),h=oak(w)
  const stock=g.sim.sugar
  let high=0
  const eta=kinTerms(w,g,h,cost).eta
  while(intent(w)&&w.time+eta<=h.intent.at+1e-5){
    high=Math.max(g.sim.sugar,high)
    tick(w)
  }
  console.log('window',stock,'highest',high,'through',at(w),'still planned',intent(w))
  const elapsed=w.tick-start
  if(reconsider){
    const deadline=h.intent.at,before=[...money(w),w.tick]
    assert.match(order(w,'steward','home'),/Following/)
    assert.equal(h.kinHold.at,deadline)
    assert.match(flightTerms(w,h),/resume its Pantry Lane flight in 25s/)
    assert.match(order(w,'steward','garden'),/Following/)
    assert.equal(g.owner,'us')
    assert.equal(h.owner,'kin')
    assert.ok(!g.delegated)
    assert.match(order(w,'delegate','garden'),/care stays on/)
    assert.deepEqual([...money(w),w.tick],before)
    assert.equal(h.intent.at,deadline)
    assert.equal(h.kinHold,undefined)
    const sent=h.sim.queensSent
    const when=at(w)
    while(w.tick<Math.round(deadline*30)){
      assert.equal(h.intent.at,deadline)
      tick(w)
    }
    const flights=w.trips.filter(t=>t.kind==='kin'&&t.from===h.id)
    assert.equal(flights.length,1)
    assert.equal(flights[0].to,'house')
    assert.equal(h.sim.queensSent,sent+1)
    console.log('back both ways',when,'original deadline',Math.round(deadline),'launched once',at(w))
  }
  return {high,elapsed}
}

function keepRose(raw){
  const w=restore(raw),g=rose(w),start=w.tick
  const migrant=!!moving(w)
  assert.equal(g.sim.sugar,12)
  assert.match(order(w,'reunite','home'),/25s until arrival/)
  assert.equal(g.sim.sugar,0)
  assert.match(order(w,'reunite','home'),/on the trail/)
  let first,balance
  while(w.tick<start+45*30){
    tick(w)
    if(both(w))first??=at(w)
    if(g.sim.sugar)balance??=at(w)
  }
  assert.ok(both(w))
  const arrived=g.sim.ants.find(a=>a.origin===oak(w).name&&a.career?.originNumber===5)
  assert.equal(!!arrived,migrant)
  if(arrived)assert.equal(batchHistory(g.sim,arrived),undefined)
  assert.equal(g.delegated,'standing')
  assert.equal(w.active,g.id)
  assert.equal(intent(w),undefined)
  assert.ok(!w.trips.some(t=>t.to==='house'))
  console.log('pay at Rose',first,'both',balance,'sugar again',money(w),'lost',g.sim.stats.lost)
  return w
}

function backOak(raw){
  const w=restore(raw),g=rose(w),h=oak(w)
  if(moving(w)){
    const before=structuredClone(w)
    assert.match(order(w,'steward','home'),/Wait for departing/)
    assert.deepEqual(w,before)
    for(let i=0;i<40*30&&moving(w);i++)tick(w)
    assert.ok(!moving(w))
    const migrant=g.sim.ants.find(a=>a.origin===h.name&&a.career?.originNumber===5)
    assert.ok(migrant&&!batchHistory(g.sim,migrant))
    console.log('arrival',at(w),migrant.number,'intends',intent(w),'stock',money(w))
  }
  const before=money(w),point=at(w)
  const wasMoving=!!g.sim.ants.find(a=>a.origin===h.name)
  assert.ok(atlas(w,h.id).includes('data-act="backBranch:home"'))
  assert.match(order(w,'steward','home'),/Following Oak Hollow/)
  assert.equal(g.owner,'kin')
  assert.equal(h.owner,'us')
  assert.equal(h.intent,undefined)
  assert.equal(Math.round(h.kinHold.at),1157)
  assert.equal(g.delegated,undefined)
  assert.deepEqual(money(w),before)
  assert.match(order(w,'reunite','garden'),/25s until arrival/)
  assert.equal(h.sim.sugar,before[0]-12)
  let missed
  for(let i=0;i<26*30&&!both(w);i++){
    tick(w)
    if(w.tick===1157*30){
      assert.equal(g.owner,'kin')
      assert.equal(visit(w,g.id),false)
      missed=true
    }
  }
  assert.equal(!!missed,wasMoving)
  assert.ok(both(w)&&!g.delegated)
  const reunited=at(w)
  assert.ok(atlas(w,g.id).includes('data-act="delegate:garden"'))
  const restored=[...money(w),w.tick]
  assert.match(order(w,'delegate','garden'),/care stays on/)
  assert.equal(g.delegated,'standing')
  assert.deepEqual([...money(w),w.tick],restored)
  assert.ok(!g.sim.care?.active)
  for(let i=0;i<30&&!g.sim.care?.active;i++)tick(w)
  assert.ok(g.sim.care?.active&&g.sim.care.standing)
  assert.equal(g.sim.care.start,Math.round(w.time))
  const sister=g.sim.ants.find(a=>!a.rival&&a.number===5)
  console.log('pay at Oak',point,'both at',reunited,'care at',at(w),money(w),'05',sister&&batchHistory(g.sim,sister))
  return w
}
function wait(raw){
  const w=restore(raw)
  run(w,45)
  const flight=w.trips.find(t=>t.kind==='kin'&&t.to==='house')
  console.log('no order',at(w),money(w),'flight',flight?.to)
  assert.ok(flight)
  for(let i=0;i<50*30&&site(w,'house').owner==='wild';i++)tick(w)
  assert.equal(site(w,'house').owner,'kin')
  console.log('Pantry belongs to kin',at(w),money(w))
}

for(const key of only?[only]:['sun-dig','sun-fruit','shade-dig','shade-fruit']){
  const raw=release(key),eligible=key==='sun-dig'
  const test=scope(raw,key==='shade-fruit')
  assert.equal(test.elapsed,20*30+1)
  assert.equal(test.high>=12,eligible)
  if(!eligible){
    const w=restore(raw),before=structuredClone(w)
    assert.match(order(w,'reunite','home'),/Set aside twelve/)
    assert.deepEqual(w,before)
  }
  if(eligible){
    // Without a crossing, either pantry can pay before the deadline.
    // A late switch is a different commitment even when it averts the flight.
    const direct=keepRose(raw),swapped=backOak(raw)
    while(swapped.tick<direct.tick)tick(swapped)
    assert.ok(both(direct)&&both(swapped))
    assert.equal(swapped.tick,direct.tick)
    console.log('both at',at(swapped),'paid at Rose',money(direct),'paid at Oak',money(swapped))
    const busy=release(key,true),keep=keepRose(busy),late=backOak(busy)
    assert.equal(at(keep),1157)
    assert.ok(at(late)>1157)
  }
  if(key==='shade-fruit'){
    const clear=backOak(raw),late=backOak(release(key,true))
    assert.ok(at(clear)<1157&&at(late)>1157)
    wait(raw)
  }
}
