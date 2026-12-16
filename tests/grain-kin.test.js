import assert from 'node:assert/strict'
import test from 'node:test'
import {advance,campaign,site,order} from '../src/campaign.js'
import {createGame,step} from '../src/sim.js'
import {createLineage,traits} from '../src/lineage.js'
import {grainRelief} from '../src/grain-relief.js'
import {caretakerStep,caretakerHTML,releaseAdvice} from '../src/caretaker.js'
import {heat} from '../src/terrain.js'

function family(){
  const w=campaign(createGame(42),'seed'),n=site(w,'house'),s=createGame(43)
  Object.assign(n,{owner:'us',sim:s})
  Object.assign(s,{time:1237,tick:1237*30,heat:heat(1237),sugar:0,energy:75,
    hungry:106,rooms:2,reserve:32,lineage:createLineage('seed')})
  const e=s.lineage.economy
  Object.assign(e,{grain:16,reserve:16})
  const split=()=>assert.match(order(w,'split',n.id),/own lineage/)
  const review=()=>caretakerStep(w,n,(w,text,id)=>w.log.push({text,id,time:w.time}))
  return {w,n,s,e,a:s.ants.find(a=>!a.rival),split,review}
}

test('kin cracks dry grain once, preserving the policy and the paid bill after stewardship',()=>{
  const {w,n,s,e,split,review}=family()
  assert.match(releaseAdvice(w,n),/may mill 12 dry seeds/)
  split()
  const source=structuredClone(site(w).sim)
  review()
  assert.deepEqual([s.sugar,e.reserve,e.bonus,e.policy],[12,4,12,'reserve'])
  assert.deepEqual(source,site(w).sim)
  assert.match(caretakerHTML(w,n),/Milled 12 dry seeds/)
  assert.match(order(w,'steward',n.id),/Following/)
  w.time+=10
  review()
  assert.deepEqual([s.sugar,e.reserve,e.bonus],[12,4,12])
  assert.equal(s.care.active,false)
})

test('delegated nests, explicit food trials and distant or avoidable deadlines do not authorize early milling',()=>{
  for(const reason of ['delegated','focus','early','heat','sprouts']){
    const {s,n,e,split,review,w}=family()
    if(reason==='focus'){
      s.focus=0
      assert.match(releaseAdvice(w,n),/restore Balance/)
    }
    if(reason==='early')s.hungry=100
    if(reason==='heat'){s.time+=20;s.heat=heat(s.time)}
    if(reason==='sprouts')e.tray={n:3,age:0,left:6,ripe:true}
    if(reason==='delegated')n.delegated='standing'
    else split()
    review()
    assert.deepEqual([s.sugar,e.reserve,e.bonus],[0,16,0],reason)
  }
})

test('kin gives a carrier a review and respects an actual unload that can beat the clock',()=>{
  for(const atPantry of [true,false]){
    const {w,s,a,e,split,review}=family()
    Object.assign(a,{load:'sugar',task:'home'})
    split()
    review()
    assert.equal(e.reserve,16)
    w.time+=9
    s.hungry+=9
    s.time+=9
    s.heat=heat(s.time)
    if(atPantry)Object.assign(a,{task:'deposit',progress:.5})
    review()
    assert.equal(e.reserve,atPantry?16:4)
  }
})

test('one seed may reset hunger just before upkeep, but kin never sacrifices a damp batch',()=>{
  for(const energy of [74,75]){
    const {w,n,s,e,split,review}=family()
    Object.assign(s,{energy,hungry:115})
    Object.assign(e,{reserve:1,tray:{n:3,age:0,left:6}})
    if(energy===75)assert.match(releaseAdvice(w,n),/Return seeds then Mill now/)
    split()
    review()
    step(s,1/30)
    assert.equal(e.tray.n,3)
    if(energy===75){
      assert.equal(e.reserve,1)
      assert.ok(s.hungry>115)
    }else{
      assert.equal(e.reserve,0)
      assert.equal(s.hungry,0)
    }
  }
})

test('a paid party must reach this kin branch before the loss tick to spare the seeds',()=>{
  for(const reason of ['safe','late','tie','stalled','replaced','protein','ordinary']){
    const {w,s,n,e,split,review}=family()
    s.hungry=114.7
    site(w).sim.sugar=12
    split()
    assert.match(order(w,'reunite',n.id),/Reunion party/)
    const t=w.trips[0]
    // Arrival and hunger both round up to six seconds. Arrivals on
    // the loss tick occur after growth, too late for the worker.
    const remaining=reason==='late'?5.6:reason==='tie'?5.3:5.1
    t.progress=1-remaining/t.duration
    if(reason==='stalled')t.interrupted=n.id
    if(reason==='replaced')t.stops[t.stops.length-1]++
    if(reason==='protein')t.cargo='protein'
    if(reason==='ordinary')delete t.kinEndpoint
    review()
    assert.equal(e.reserve,reason==='safe'?16:4,reason)
  }
})

test('a sister unloads before the hunger check even when both occur on the same tick',()=>{
  for(const left of [.5,.3,.2])for(const help of [false,true]){
    const {s,a,e,split,review}=family()
    s.hungry=120-left
    Object.assign(a,{inside:true,task:'deposit',load:'sugar',source:0,progress:.9})
    split()
    if(help)review()
    for(let i=0;i<9;i++)step(s,1/30)
    const late=left<.3
    assert.equal(e.reserve,late&&help?4:16)
    assert.equal(s.stats.lost,Number(late&&!help))
    assert.equal(s.stats.delivered,Number(!late||help))
  }
})

test('the heat and hunger clocks can both show six seconds with opposite outcomes',()=>{
  for(const left of [5.7,5.1])for(const help of [false,true]){
    const {s,e,split,review}=family()
    Object.assign(s,{time:1257.6,tick:1257.6*30,heat:heat(1257.6),hungry:120-left})
    const g=grainRelief(s),late=left===5.1
    assert.deepEqual([g.heat,g.loss,g.risk],[6,6,late])
    split()
    if(help)review()
    for(let i=0;i<180;i++){
      step(s,1/30)
      traits(s,1/30)
    }
    assert.equal(s.stats.lost,Number(late&&!help))
    assert.equal(e.reserve,late?(help?4:16):9)
  }
})

test('independence can come too late even when the display still says one second',()=>{
  for(const tick of [0,29]){
    const {w,n,s,e,split}=family()
    w.tick=tick
    w.time=tick/30
    s.hungry=119.5
    const advice=releaseAdvice(w,n)
    assert.match(advice,/lost in 1s/)
    assert.match(advice,tick?/may mill 12/:/first check could be too late/)
    split()
    for(let i=0;i<20;i++){
      step(site(w).sim)
      advance(w,1/30)
    }
    assert.equal(e.reserve,tick?4:16)
    assert.equal(s.stats.lost,tick?0:1)
  }
})
