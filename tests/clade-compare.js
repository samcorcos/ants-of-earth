// Run on the four-nest save from research/clade-compare.md.
// Optional second argument exports the shared decision to a playable save.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {advance,site,visit,order,workers,launch} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {lineageOrder,cost} from '../src/lineage.js'
import {seasonOrder} from '../src/seasons-long.js'
import {recordHistory} from '../src/history.js'
import {broodOdds} from '../src/descent.js'

function run(w,t){
  for(let k=0;k<t*30;k++){
    const a=site(w).sim
    step(a)
    recordHistory(a)
    advance(w,1/30)
  }
}

function prepare(file,save){
  const {s,realm:w}=JSON.parse(readFileSync(file))
  site(w).sim=s
  for(const id of ['garden','house']){
    assert.ok(visit(w,id))
    assert.match(order(w,'supply','creek'),/traveling/)
  }
  assert.ok(visit(w,'creek'))
  const c=site(w).sim
  command(c,{type:'assign',id:1})
  for(let i=0;i<600&&(c.sugar<32||c.protein<7||workers(c)<6);i++)run(w,1)
  command(c,{type:'assign',id:-1})
  assert.ok(c.sugar>=32&&c.protein>=7&&workers(c)>=6)
  for(const cmd of ['close','dune','era','era','era'])lineageOrder(c,cmd)
  assert.ok(!c.lineage.speciated&&c.lineage.isolation>=80)
  if(save){
    const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
    writeFileSync(save,JSON.stringify({s:c,realm:{...w,nodes},muted:true,scents:true}))
  }
  return JSON.stringify(w)
}

function testFlight(save,dest,connect){
  const w=JSON.parse(save),n=site(w,dest),c=site(w).sim
  if(connect)lineageOrder(c,'open')
  lineageOrder(c,'era')
  assert.equal(c.lineage.speciated,!connect)
  assert.match(launch(w,dest,dest==='desert'?0:1),/Queen in flight/)
  assert.match(seasonOrder(w,'start'),/drought/)
  run(w,76)
  assert.ok(visit(w,dest))
  order(w,'reserve',dest)
  order(w,'plan',dest)
  const s=n.sim,l=s.lineage
  assert.equal(l.season,connect?c.lineage.season/2:c.lineage.season)
  assert.equal(broodOdds(l.family).large,1)
  const result={dest,connect,seed:s.seed,ground:s.groundSeed,offset:l.isolation,upkeep:cost(l.genes.climate,dest),empty:0}
  for(let i=76;i<1800;i++){
    if(dest==='desert'&&!s.climateShelter&&i%10===0&&s.sugar>=10&&s.protein>=2){
      assert.match(seasonOrder(w,'prepare',dest),/sheltered/)
      result.shelter=i
    }
    if(i===900)result.at15=workers(s)
    if(i===1500)result.sugarAt25=s.sugar
    if(!s.sugar)result.empty++
    run(w,1)
    assert.equal(n.owner,'us')
  }
  Object.assign(result,{workers:workers(s),sugar:s.sugar,lost:s.stats.lost,deliveries:s.stats.delivered})
  console.log(JSON.stringify(result))
  return result
}
const save=prepare(...process.argv.slice(2))
for(const dst of ['desert','forest']){
  const local=testFlight(save,dst,false),open=testFlight(save,dst,true)
  assert.equal(local.seed,open.seed)
  assert.equal(local.ground,open.ground)
  if(dst==='desert'){
    assert.ok(local.workers>open.workers&&local.sugarAt25>open.sugarAt25)
  }else assert.ok(local.at15<open.at15&&local.sugar<open.sugar)
}
