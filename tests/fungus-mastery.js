// node tests/fungus-mastery.js [terrace|cuttings]
// Ordinary play from the initial heat through a trained seven-site network.
// Deliberately fail each climax, recover in place and try the other ending
// from the same pre-trial snapshot.
import assert from 'node:assert/strict'
import {train} from './fungus-path-run.js'
import {mature} from './mature.js'
import {ours,visit} from '../src/campaign.js'
import {elapsed,economy,tick,staff,prepare} from './mastery.js'
import {lineageOrder} from '../src/lineage.js'
import {bloomPair,mismatch,plantingCost} from '../src/culture.js'
import {endingOrder} from '../src/endings.js'
import {cuttingLeaves} from '../src/fungus-path.js'

function trial(w,ending,fail){
  if(ending==='garden'){
    for(let i=0;i<400;i++){
      const beds=bloomPair(w)
      if(beds.length===2&&beds.every(n=>economy(n).garden>=4&&staff(w,n,mismatch(n.sim,'dry')?2:1))&&
        (w.path.id!=='terrace'||beds.some(n=>plantingCost(n.sim)===1)))break
      tick(w)
    }
  }
  const planting=ending==='garden'?bloomPair(w).map(n=>[n,economy(n).garden,economy(n).culture==='dry'?0:plantingCost(n.sim)]):[]
  const result=endingOrder(w,ending)
  for(const [n,before,cost] of planting)assert.equal(economy(n).garden,before-cost)
  if(ending==='garden'&&w.path.id==='terrace'&&fail)assert.ok(planting.some(([,,cost])=>cost===1))
  assert.equal(w.finale?.status,'running',String(result))
  const elapsedStart=elapsed(w)
  if(fail&&ending==='garden'){
    const n=bloomPair(w)[0]
    visit(w,n.id)
    lineageOrder(n.sim,'bed-line-mixed')
  }
  let used=0
  while(w.finale.status==='running'&&elapsed(w)-elapsedStart<125){
    if(!fail&&ending==='graft'&&w.finale.donors.length===w.finale.round){
      const donor=ours(w).filter(n=>!w.finale.donors.some(d=>d.id===n.id)&&economy(n).garden>=cuttingLeaves(n.sim)&&n.sim.sugar>=3)
        .sort((a,b)=>cuttingLeaves(a.sim)-cuttingLeaves(b.sim))[0]
      if(donor){
        const paid=cuttingLeaves(donor.sim)
        const before=economy(donor).garden
        endingOrder(w,'cut-'+donor.id)
        assert.equal(economy(donor).garden,before-paid)
        if(paid===2)used++
      }
    }
    tick(w)
  }
  console.log(elapsed(w),w.path.id,ending,w.finale.status,w.finale.reason||w.finale.record,
    ending==='graft'?used+' starters':planting.filter(([,,cost])=>cost===1).length+' discounted transplants')
  if(fail){assert.equal(w.finale.status,'failed');assert.ok(!w.won)}
  else {
    assert.ok(w.won)
    assert.ok(w.path.completed)
    if(ending==='graft'&&w.path.id==='cuttings')assert.ok(used>0)
  }
}
const save=mature()
for(const branch of process.argv[2]?[process.argv[2]]:['terrace','cuttings']){
  const w=train(save,branch)
  prepare(w)
  console.log('ready',elapsed(w),ours(w).map(n=>[n.id,n.sim.lineage.eras,economy(n).garden,cuttingLeaves(n.sim)]))
  assert.ok(w.achieved.adapt&&w.achieved.practice)
  const proof=w.adaptationRecord.branches
  assert.deepEqual(new Set(proof.map(b=>b.side)),new Set(['wet','dry']))
  assert.ok(proof.some(b=>b.family&&b.id==='house'))
  console.log('Adapted',proof.map(b=>[b.id,b.family?.number,b.upkeep]))
  const alt=JSON.parse(JSON.stringify(w))
  const [primary,other]=branch==='terrace'?['garden','graft']:['graft','garden']
  trial(w,primary,true)
  trial(w,primary,false)
  trial(alt,other,false)
}
