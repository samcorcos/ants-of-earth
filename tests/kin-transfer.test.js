import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,site,order,visit,advance} from '../src/campaign.js'
import {createGame,step} from '../src/sim.js'
import {supplyRoute} from '../src/supply.js'
import {kinTerms} from '../src/kin-trade.js'

function world(){
  const w=campaign(createGame(42))
  for(const n of w.nodes){
    const s=n.sim??site(campaign(createGame(42+n.index))).sim
    Object.assign(n,{owner:'us',sim:s})
    Object.assign(s,{sugar:32,protein:7,habitat:n.id})
  }
  visit(w,'garden')
  order(w,'split','desert')
  return w
}
function ticks(w,count){
  for(let i=0;i<count;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}

test('two independent branches cannot bypass a broken trail by instant trade or reunion',()=>{
  const w=world()
  order(w,'split','creek')
  const before=structuredClone(w)
  for(const action of ['exchange','reunite'])assert.match(order(w,action,'desert'),/No open trail/)
  assert.deepEqual(w,before)
  // Restoration by swapping control is still possible with no provisions.
  site(w).sim.sugar=0
  order(w,'steward','desert')
  assert.equal(w.active,'desert')
  assert.equal(site(w,'garden').owner,'kin')
  assert.equal(site(w).sim.sugar,32)
})

test('trade pays once, reserves both lanes, crosses reload and honors scent losses',()=>{
  for(const gap of [0,19]){
    let w=world()
    const a=site(w),n=site(w,'desert')
    n.sim.lineage.recognition=100+gap
    const {out,eta,sugar,protein}=kinTerms(w,a,n)
    assert.deepEqual(out,['garden','creek','desert'])
    assert.deepEqual([eta,sugar,protein],[50,gap?4:6,gap?1:2])
    order(w,'exchange','desert')
    assert.deepEqual([a.sim.sugar,n.sim.sugar,a.sim.protein,n.sim.protein],[26,32,7,5])
    assert.equal(w.trips.length,2)
    for(const action of ['reunite','exchange'])assert.match(order(w,action,'desert'),/on the trail/)
    assert.deepEqual([a.sim.sugar,n.sim.protein],[26,5])
    assert.equal(supplyRoute(w,'creek','desert','desert'),null)
    assert.equal(supplyRoute(w,'desert','creek','desert'),null)
    ticks(w,1499)
    w=JSON.parse(JSON.stringify(w))
    assert.equal(w.trips.length,2)
    const without=structuredClone(w)
    without.trips=[]
    ticks(without,1)
    ticks(w,1)
    assert.equal(site(w).sim.protein-site(without).sim.protein,protein)
    assert.equal(site(w,'desert').sim.sugar-site(without,'desert').sim.sugar,sugar)
    assert.equal(site(w,'desert').owner,'kin')
    assert.equal(w.deliveries,undefined)
    assert.equal(w.trips.length,0)
  }
})

test('a replacement, lost guide or split relay cannot receive or forward the old reunion load',()=>{
  for(const mode of ['replace','guide','split']){
    const w=world(),n=site(w,'desert'),relay=site(w,'creek')
    const guide=relay.sim.ants[0]
    if(mode==='guide'){
      guide.career={...guide.career,homeSeed:site(w).sim.seed,originNumber:4}
      order(w,'split','creek')
    }
    order(w,'reunite',n.id)
    assert.equal(w.trips[0].duration,50)
    assert.equal(site(w).sim.sugar,20)
    ticks(w,1499)
    if(mode==='replace')n.sim.seed++
    if(mode==='guide')delete guide.career.homeSeed
    if(mode==='split'){
      order(w,'split','creek')
      visit(w,'house')
      order(w,'steward','creek')
      assert.equal(relay.owner,'us')
    }
    ticks(w,1)
    assert.equal(n.owner,'kin')
    assert.ok(w.log.some(e=>e.text.includes('lost contact')))
  }
})

test('a trade cannot spend a branch’s last meals or cancel a queen by draining her flight ration',()=>{
  for(const intent of [false,true]){
    const w=world(),n=site(w,'desert')
    if(intent)n.intent={to:'creek',at:w.time+45}
    const reserve=intent?4:2
    n.sim.protein=reserve+1
    const before=structuredClone(w)
    assert.match(order(w,'exchange',n.id),/in reserve/)
    assert.deepEqual(w,before)
    n.sim.protein++
    order(w,'exchange',n.id)
    assert.equal(n.sim.protein,reserve)
    assert.equal(w.trips.length,2)
  }
})
