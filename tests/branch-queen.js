// node tests/branch-queen.js /tmp/shared-fruit/plum.json
// Compare a gift and a local harvest after the same grant of independence.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advance,order,site} from '../src/campaign.js'
import {harvestHTML,harvestOrder} from '../src/harvest.js'
import {recordHistory} from '../src/history.js'
import {cost} from '../src/lineage.js'
import {load} from '../src/save.js'
import {step} from '../src/sim.js'

const raw=readFileSync(process.argv[2],'utf8')
function compare(mode){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  const rose=site(w,'garden'),creek=site(w,'creek')
  const before=w.deliveries
  order(w,'split',rose.id)
  assert.equal(rose.owner,'kin')
  const html=harvestHTML(w,site(w))
  const offer=html.match(new RegExp('data-act="harvest:('+mode+'-\\d+-\\d+-3)"'))
  assert.ok(offer)
  assert.match(harvestOrder(w,offer[1]),/repeating Plum #4/)
  assert.equal(s.harvestPair.guest.number,11)
  const report={mode,intents:[]}
  for(let second=1;second<=750;second++){
    const pending=!!rose.intent
    for(let frame=0;frame<30;frame++){
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
    if(rose.intent&&!pending)report.intents.push(second)
    if(w.trips.some(t=>t.kind==='kin'&&t.from===rose.id&&t.to===creek.id))report.launch??=second
    if(creek.owner==='kin')report.settled??=second
    if(second===180){
      report.earlySugar=[s.sugar,rose.sim.sugar]
      assert.equal(s.harvestPair.delivered,mode==='share'?6:undefined)
      assert.equal(w.deliveries,before)
    }
    if(second===720){
      assert.equal(creek.owner,'kin')
      assert.equal(creek.parent,rose.id)
      assert.equal(rose.owner,'kin')
      const family=creek.sim.lineage
      report.generations=family.history.map(row=>row.choice)
      report.creekUpkeep=[rose,creek].map(n=>cost(n.sim.lineage.genes.climate,creek.id))
      report.lateSugar=[s.sugar,rose.sim.sugar]
      report.reunion=order(w,'reunite',rose.id)
    }
  }
  report.rose=rose.owner
  console.log(JSON.stringify(report))
  return report
}
const gift=compare('share'),local=compare('home')
assert.equal(gift.earlySugar[0]+6,local.earlySugar[0])
assert.equal(gift.earlySugar[1],local.earlySugar[1]+6)
assert.deepEqual(gift.generations,local.generations)
assert.ok(gift.launch<local.launch)
assert.ok(gift.creekUpkeep[1]<gift.creekUpkeep[0])
assert.equal(gift.rose,'kin')
assert.equal(local.rose,'us')
