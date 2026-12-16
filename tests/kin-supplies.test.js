import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,cost,site,order,visit} from '../src/campaign.js'
import {createGame,worker} from '../src/sim.js'
import {kinFlightStep,kinWarning,kinTarget} from '../src/kin-flight.js'
import {kinHTML} from '../src/kin-trade.js'
import {unlocks,initLessons} from '../src/unlocks.js'

test('a release before the first chamber lesson keeps the earned Atlas reports',()=>{
  for(const action of ['split','releaseHere']){
    const w=campaign(createGame(42)),n=site(w,'garden')
    n.owner='us'
    n.sim=site(campaign(createGame(43))).sim
    w.unlocked=true
    initLessons(site(w).sim,w)
    if(action==='releaseHere')assert.ok(visit(w,n.id))
    const network=()=>unlocks(site(w).sim,w).network
    assert.equal(network(),false)
    n.sim.rooms=1
    assert.equal(network(),true)
    assert.equal(w.lessons.network,false)
    assert.match(order(w,action,n.id),/own lineage/)
    assert.equal(n.owner,'kin')
    assert.equal(network(),true)
  }
})

function plan(far=false){
  const w=campaign(createGame(42)),a=site(w,far?'creek':'garden'),n=site(w,far?'desert':'creek')
  const s=site(campaign(createGame(43))).sim
  for(let i=1;i<6;i++)worker(s)
  for(const b of w.nodes)if(b!==n&&b.owner==='wild')b.owner='red'
  Object.assign(a,{owner:'kin',sim:s})
  Object.assign(s,{habitat:a.id,sugar:far?28:22,protein:far?5:4})
  s.stats.fed=5
  w.achieved.creek=true
  const reports=[],flights=[]
  const check=t=>{
    w.time=t
    kinFlightStep(w,a,cost,(_w,_a,to)=>flights.push(to.id),(_w,text)=>reports.push(text))
  }
  const offer=()=>kinHTML(w,site(w),a,(_key,text)=>text,cost)
  return {w,a,n,s,reports,flights,check,offer}
}

for(const far of [false,true])for(const kind of ['sugar','protein']){
  test('kin call off one '+(far?'long':'short')+' flight after a '+kind+' shortfall, then give fresh notice',()=>{
    const {w,a,n,s,reports,flights,check,offer}=plan(far)
    const stock=far?'28 sugar and 5 protein':'22 sugar and 4 protein'
    const floor=far?'below 28 sugar or 5 protein':'below 22 sugar or 4 protein'
    check(1)
    assert.equal(kinTarget(w,a),n)
    assert.match(reports[0],/departure in 45s if stores hold/)
    assert.ok(kinWarning(w,n).detail.includes(stock))
    assert.ok(offer().includes(floor))
    const needed=s[kind]
    s[kind]--
    const before=structuredClone(w)
    assert.ok(offer().includes('has '+s.sugar+' sugar and '+s.protein+' protein'))
    assert.deepEqual(w,before)
    check(2)
    assert.equal(a.intent,undefined)
    assert.equal(kinWarning(w,n),undefined)
    assert.ok(reports[1].includes('called off the '+n.name+' flight'))
    assert.ok(reports[1].includes(s[kind]+' '+kind+' left, needs '+needed))
    check(3)
    assert.equal(reports.length,2)
    assert.equal(s.lastKinBrood,undefined)
    s[kind]++
    check(4)
    assert.equal(a.intent.at,49)
    check(46)
    assert.deepEqual(flights,[])
    check(49)
    assert.deepEqual(flights,[n.id])
    assert.equal(s.lastKinBrood,5)
  })
}

test('a rival taking the site does not produce a false pantry warning',()=>{
  const {w,n,s,reports,flights,check}=plan()
  check(1)
  w.trips.push({kind:'red',to:n.id})
  s.protein=0
  check(2)
  assert.equal(reports.length,1)
  assert.deepEqual(flights,[])
})
