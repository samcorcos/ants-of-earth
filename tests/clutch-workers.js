// node tests/clutch-workers.js DIR [dig|fruit] after tests/clutch-cost.js DIR.
// Follow the eggs through their own larval and pupal stages in the same sim.
// A later egg can produce Worker 05 too, so a worker number alone is no proof.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {order,site,workers,launch,blocked} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {unlocks,lockedHint} from '../src/unlocks.js'
import {inspectorHTML} from '../src/roles.js'
import {expeditionHTML} from '../src/expedition.js'
import {sugarHTML} from '../src/sugar.js'
import {batchHistory} from '../src/brood.js'
import {restore,run,snapshot} from './cultivar-run.js'

const [, ,dir,choice]=process.argv
const at=s=>Math.round(s.time*10)/10
const atlas=(w,id=w.active)=>expeditionHTML(w,id,'','',false,unlocks(site(w).sim,w))
const clock=s=>({time:at(s),workers:workers(s),rooms:s.rooms,sugar:s.sugar,
  protein:s.protein,delivered:s.stats.delivered,fed:s.stats.fed,lost:s.stats.lost})

function tryFlight(w){
  const s=site(w).sim,n=site(w,'creek'),reason=blocked(w,n)
  const offer=atlas(w,n.id)
  if(reason){
    assert.ok(offer.includes(reason))
    assert.ok(!offer.includes('data-act="found:1"'))
    const before=structuredClone(w)
    assert.equal(launch(w,n.id,1),reason)
    assert.deepEqual(w,before)
    return {reason}
  }
  assert.ok(offer.includes('data-act="found:1"'))
  const before=clock(s)
  assert.match(launch(w,n.id,1),/Queen in flight/)
  assert.equal(s.sugar,before.sugar-10)
  assert.equal(s.protein,before.protein-2)
  assert.equal(w.trips.filter(t=>t.kind==='found'&&t.from==='garden'&&t.to==='creek').length,1)
  return {left:s.sugar}
}

function follow(family,plan){
  const key=['garden',family,plan].join('-')
  const w=restore(readFileSync(join(dir,'clutch-'+key+'.json')))
  const n=site(w),s=n.sim,player=s.ants.find(a=>a.id===s.player)
  assert.equal(n.id,'garden')
  assert.equal(player.number,1)
  assert.ok(!player.auto&&!n.delegated)
  const batch=s.brood.filter(b=>b.stage==='egg')
  assert.equal(batch.length,s.firstClutch.batch)
  const sisters=batch.map((b,i)=>({egg:i+1}))
  const result={family,plan,begin:clock(s),sisters}
  if(plan==='dig')assert.ok(sugarHTML(s).includes('Workers use 1 sugar in about '+(family==='sun'?53:22)+'s'))
  assert.ok(atlas(w).includes('data-act="delegate:garden"'))
  assert.match(order(w,'delegate','garden'),/care stays on/)
  assert.equal(player.auto,false)
  assert.ok(!lockedHint(s,w,'auto',player))
  command(s,{type:'auto'})
  assert.equal(player.auto,true)
  const start=w.tick,until=start+30*460
  while(w.tick<until){
    const before=s.issued,brood=s.brood
    run(w,1/30)
    assert.ok(n.sim===s&&!s.over)
    if(s.issued>before){
      const born=brood.filter(b=>b.stage==='born')
      assert.equal(born.length,s.issued-before)
      for(const [i,b] of born.entries()){
        const item=sisters[batch.indexOf(b)]
        if(!item)continue
        const a=s.ants.find(a=>!a.rival&&a.number===before+i+1)
        assert.ok(a&&!a.origin&&a.career.brood==='local')
        assert.deepEqual(a.career.nurses,b.nurses)
        const nurse=String(b.nurses[0].number).padStart(2,'0')
        const text=inspectorHTML(s,a,()=>'',()=>'')
        assert.ok(text.includes('Fed by Worker '+nurse+' in her birth nest'))
        const history=batchHistory(s,a)
        assert.ok(history&&text.includes(history))
        Object.assign(item,{number:a.number,born:at(s),size:a.career.frame.size,nurse})
      }
    }
    for(const [i,b] of batch.entries()){
      const item=sisters[i]
      if(b.nurses?.length)item.fed??=at(s)
      if(!item.number)continue
      const a=s.ants.find(a=>!a.rival&&a.number===item.number)
      if(!a){item.lost??=at(s);continue}
      item.loads=a.career.delivered
      if(item.loads)item.firstLoad??=at(s)
      if(a.career.fed)item.firstMeal??=at(s)
    }
    if(!s.sugar)result.empty??=at(s)
    // 306 s after laying is the first full second at which all four
    // runs have an adult from the batch. Branch before controlling Oak.
    if(w.tick===start+30*306){
      assert.ok(sisters[0].number)
      result.atFirst=clock(s)
      snapshot(w,'balance-'+key,dir)
    }
  }
  result.end=clock(s)
  result.tick=w.tick
  const saved=restore(snapshot(w,'workers-'+key,dir)),again=site(saved).sim
  for(const a of again.ants.filter(a=>!a.rival)){
    const attributed=batchHistory(again,a)
    assert.equal(!!attributed,sisters.some(item=>item.number===a.number))
    if(attributed)assert.ok(inspectorHTML(again,a,()=>'',()=>'').includes(attributed))
  }
  result.flight=tryFlight(saved)
  console.log(JSON.stringify(result))
  return result
}

for(const plan of choice?[choice]:['dig','fruit']){
  const warm=follow('sun',plan),cool=follow('shade',plan)
  assert.equal(warm.tick,cool.tick)
  assert.equal(warm.sisters.length,plan==='dig'?1:3)
  assert.equal(cool.sisters.length,plan==='dig'?2:3)
  if(plan==='dig'){
    const extra=cool.sisters[1]
    assert.equal(extra.number,5)
    assert.equal(extra.nurse,'02')
    assert.equal(extra.size,1)
    assert.ok(extra.firstLoad>extra.born&&extra.loads>=2)
    assert.ok(cool.empty<warm.empty)
    assert.ok(warm.sisters[0].loads>cool.sisters[0].loads+extra.loads)
    assert.equal(warm.flight.reason,'Raise six workers before a flight')
    assert.equal(cool.flight.left,3)
  }else{
    assert.ok(warm.sisters[1].firstMeal<warm.sisters[1].firstLoad)
    assert.ok(cool.sisters[1].firstLoad)
    assert.equal(warm.end.workers,7)
    assert.equal(cool.end.workers,7)
    assert.ok(warm.end.delivered>cool.end.delivered)
    assert.ok(warm.flight.left>0&&cool.flight.left>warm.flight.left)
  }
}
