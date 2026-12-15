import test from 'node:test'
import assert from 'node:assert/strict'
import {step,createGame,worker} from '../src/sim.js'
import {campaign,site,advance,order,visit} from '../src/campaign.js'
import {lineReport,tripList} from '../src/shipment.js'
import {pledgeOrder} from '../src/pledge.js'

function run(w,seconds){
  for(let t=0;t<seconds*30;t++){
    step(site(w).sim)
    advance(w,1/30)
  }
}
function pair(){
  const s=createGame(42),w=campaign(s)
  Object.assign(s,{sugar:40,protein:10,rooms:1,capacity:7})
  for(let i=0;i<3;i++)worker(s)
  const n=site(w,'garden')
  n.sim=createGame(51)
  campaign(n.sim)
  Object.assign(n.sim,{rooms:1,capacity:7})
  n.owner='us'
  return w
}
test('reopening a relay before arrival cannot repair a broken trip or feed a replacement settlement',()=>{
  for(const mode of ['replace','split']){
    const w=pair(),a=site(w),n=site(w,'garden')
    order(w,'supply',n.id)
    if(mode==='replace')n.sim.seed++
    else{
      order(w,'split',n.id)
      // A separate nest can reclaim stewardship before the broken
      // shipment arrives. A second convoy cannot pass the occupied trail.
      assert.match(order(w,'reunite',n.id),/No open trail/)
      const extra=createGame(60)
      campaign(extra)
      Object.assign(site(w,'house'),{owner:'us',sim:extra})
      visit(w,'house')
      order(w,'steward',n.id)
      visit(w,'home')
    }
    assert.equal(n.owner,'us')
    run(w,26)
    assert.equal(w.deliveries,undefined)
    assert.match(lineReport(w,a),/Lost contact at Rose Garden/)
    order(w,'supply',n.id)
    run(w,26)
    assert.equal(w.deliveries,1)
    assert.match(lineReport(w,a),/First delivery back/)
  }
})
test('an actual last packer stays identifiable across local renumbering, log expiry, save and recovery',()=>{
  let w=pair(),a=site(w),s=a.sim
  Object.assign(s.foods[0],{amount:1,seen:true})
  pledgeOrder(w,'garden',0)
  for(let time=0;time<60&&!a.lineBreak;time++)run(w,1)
  const prior=a.lineBreak?.prior
  assert.ok(prior?.path.length>1)
  assert.equal(prior.fate,'Delivered')
  assert.equal(prior.destination,'garden')
  assert.match(lineReport(w,a),/ran dry/)
  const worker=s.ants.find(b=>b.career.originKey===prior.carrierKey)
  assert.equal(worker.number,prior.worker)
  for(const b of s.ants)if(!b.rival)b.auto=b===worker
  for(let i=0;i<10&&!w.trips.some(t=>t.kind==='move');i++){
    order(w,'move1','garden')
    run(w,1)
  }
  assert.ok(w.trips.some(t=>t.kind==='move'))
  run(w,41)
  w.log=[]
  a.memories=[]
  delete a.exportTrip
  w=JSON.parse(JSON.stringify(w))
  a=site(w)
  assert.match(lineReport(w,a),/Follow her at Rose Garden/)
  assert.deepEqual(tripList(a)[0].path,prior.path)
  order(w,'supply','garden')
  run(w,26)
  assert.match(lineReport(w,a),/First delivery back/)
  assert.equal(a.lineBreak.prior.carrierKey,prior.carrierKey)
  assert.ok(JSON.stringify(a.lineBreak).length<6000)
})
