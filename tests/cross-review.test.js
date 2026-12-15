import test from 'node:test'
import assert from 'node:assert/strict'
import {kinArrival} from '../src/kin-trade.js'
import {campaign,order,site,visit} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {lineageOrder,createLineage} from '../src/lineage.js'
import {queenOrder,successors} from '../src/queens.js'
import {invitations} from '../src/kin-males.js'
import {varying,carryPace,strong} from '../src/descent.js'

// Minimal extract of a seed 73 campaign at 79,290 seconds. Preserve the
// actual familial draws, stores and populations. Do not simulate its terrain.
function fork(id='coast'){
  const w=campaign(createGame(73))
  w.time=79290
  for(const [key,seed,count,sugar,protein,fed,queen,sire,climate] of [
    ['coast',2909571246,7,32,6,100,[15,0],1,-.015659943695645745],
    ['forest',2303280266,6,29,74,99,[15,0],11,-.6086064952309242],
    ['creek',2968292772,7,31,6,103,[3,15],0,-.27476776862051333]
  ]){
    const s=createGame(seed)
    while(s.issued<count)worker(s)
    Object.assign(s,{habitat:key,sugar,protein,lineage:createLineage('trail',seed)})
    s.stats.fed=fed
    s.lineage.generation=key==='creek'?2:3
    s.lineage.genes.climate=climate
    s.lineage.family={queen,sires:[sire]}
    Object.assign(site(w,key),{owner:'us',sim:s})
  }
  visit(w,id)
  order(w,'split','creek')
  return w
}
function reunite(w){
  order(w,'reunite','creek')
  // Resolve the booked delivery without aging these synthetic genetics.
  const trip=w.trips.pop()
  assert.equal(trip.kind,'reunite')
  kinArrival(w,trip,site(w,'creek'),()=>{})
  assert.equal(site(w,'creek').owner,'us')
}
const offer=w=>invitations(w,site(w),successors(site(w).sim)[2])[0]
const reload=w=>JSON.parse(JSON.stringify(w))

test('one Creek son yields ordinary Dunes carriers or large Grove lifters at a sugar premium',()=>{
  for(const id of ['coast','forest']){
    const w=fork(id),s=site(w).sim
    const standard=successors(s),cross=offer(w)
    const f=cross.candidate.family
    assert.deepEqual(f.queen,standard[2].candidate.family.queen)
    assert.deepEqual(f.sires,[15])
    assert.ok(cross.expected>standard[2].expected)
    if(id==='coast'){
      assert.ok(standard.every(o=>o.odds.small===1&&varying(o.candidate.family)<=2))
      assert.equal(varying(f),4)
      assert.equal(cross.odds.small+cross.odds.large,0)
    }else{
      assert.equal(Math.max(...standard.map(o=>o.odds.large)),.25)
      assert.equal(cross.odds.large,1)
    }
    const control=reload(w)
    queenOrder(control,'2')
    const ordinary=worker(site(control).sim)
    queenOrder(w,cross.i)
    assert.deepEqual(s.lineage.family,f)
    const child=worker(s)
    assert.equal(child.career.frame.size,id==='coast'?0:1)
    if(id==='coast')assert.deepEqual([carryPace(child),carryPace(ordinary)],[1,.78])
    else assert.ok(strong(child))
  }
})

test('an offer follows one recipient and one donor opportunity across reload and stewardship',()=>{
  const w=fork(),d=site(w,'creek').sim
  const initial=offer(w)
  visit(w,'forest')
  assert.equal(offer(w).candidate.family.source.male,initial.candidate.family.source.male)
  assert.match(queenOrder(w,initial.i),/no longer available/)
  assert.equal(d.protein,6)
  visit(w,'coast')
  const saved=reload(w)
  assert.equal(offer(saved).i,initial.i)
  queenOrder(saved,initial.i)
  const a=site(saved).sim,b=site(saved,'creek').sim
  assert.deepEqual([a.sugar,a.protein,b.sugar,b.protein,b.lastKinBrood],[26,4,31,5,103])
  assert.match(queenOrder(saved,initial.i),/no longer available/)
  visit(saved,'forest')
  reunite(saved)
  order(saved,'split','creek')
  b.stats.fed+=4
  assert.equal(offer(saved),undefined)
  b.stats.fed++
  assert.ok(offer(saved))
})

test('an old offer cannot spend through a new closure, a flight plan or depleted reserves',()=>{
  const original=fork(),key=offer(original).i
  for(const block of [
    (n,b)=>n.intent={to:'desert',at:79300},
    (n,b)=>b.protein=4,
    (n,b)=>b.sugar=15,
    (n,b)=>b.ants.filter(a=>!a.rival).slice(0,2).forEach(a=>a.visiting=true),
    (n,b)=>b.climate={closed:true},
    (n,b)=>b.lineage.speciated=true,
    (n,b)=>b.lineage.species='seed',
    (n,b)=>b.lineage.corridor=false,
    (n,b,a)=>{b.lineage.season=-.5;a.lineage.season=.5},
    (n,b,a)=>a.sugar=11,
    (n,b,a)=>a.stats.fed=9
  ]){
    const w=reload(original),n=site(w,'creek')
    block(n,n.sim,site(w).sim)
    const before=JSON.stringify(w)
    queenOrder(w,key)
    assert.equal(JSON.stringify(w),before,String(block))
  }
})

test('opening only for succession delays separation, with a smaller delay from a similarly timed branch',()=>{
  const w=fork(),s=site(w).sim
  // Compare three closed dry eras to one in the donor before independence.
  visit(w,'forest')
  reunite(w)
  for(const id of ['creek','coast']){
    visit(w,id)
    const a=site(w).sim
    lineageOrder(a,'close')
    lineageOrder(a,'dune')
    for(let i=0;i<(id==='creek'?1:3);i++)lineageOrder(a,'era')
    if(id==='creek')lineageOrder(a,'open')
  }
  order(w,'split','creek')
  assert.equal(offer(w),undefined)
  const before=s.lineage.season
  assert.equal(s.lineage.isolation,60)
  for(const plan of ['closed','standard','kin']){
    const branch=reload(w),a=site(branch).sim
    if(plan!=='closed')lineageOrder(a,'open')
    queenOrder(branch,plan==='kin'?offer(branch).i:'2')
    lineageOrder(a,'close')
    assert.equal(a.lineage.season,plan==='closed'?before:plan==='standard'?before/2:
      (before+site(branch,'creek').sim.lineage.season)/2)
    assert.equal(a.lineage.isolation,{closed:60,standard:30,kin:40}[plan])
  }
})
