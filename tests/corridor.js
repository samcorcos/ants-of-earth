// node tests/corridor.js DIR/plum.json DIR
// Start from the earned Rose Garden emigrant in branch-harvest-run.js.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {load,dump} from '../src/save.js'
import {step,command} from '../src/sim.js'
import {site,order,visit,advance,launch,workers,blocked} from '../src/campaign.js'
import {lineageOrder,cost,kinMate} from '../src/lineage.js'
import {recordHistory} from '../src/history.js'
import {harvestHTML,harvestOrder} from '../src/harvest.js'
import {readiness,available} from '../src/migration.js'
import {ecologyOrder} from '../src/ecology.js'
import {biasOf} from '../src/worker-traits.js'
import {grainClock} from '../src/grain-window.js'
import {kinWarning} from '../src/kin-flight.js'
import {frameLoad} from '../src/descent.js'

const input=readFileSync(process.argv[2])
function restore(raw){
  const {s,realm:w}=load(raw)
  site(w).sim=s
  return w
}
function snapshot(w,key){
  const realm=structuredClone(w),n=site(realm),s=n.sim
  delete n.sim
  const raw=dump({s,realm,muted:true,scents:true})
  if(process.argv[3])writeFileSync(join(process.argv[3],key+'.json'),raw)
  return raw
}
function run(w,seconds){
  for(let tick=0;tick<seconds*30;tick++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
function prepare(w,n){
  if(n.owner!=='us')return
  const s=n.sim
  if(!s.rooms&&!s.buildTo){
    visit(w,n.id)
    order(w,'plan',n.id)
  }
  if(workers(s)>=2&&s.reserve!==32){
    visit(w,n.id)
    order(w,'reserve',n.id)
  }
  if(n.id==='creek'&&!s.ecology.secured&&s.ecology.age%150>=75&&s.ecology.age%150<95&&s.sugar>=2){
    visit(w,n.id)
    ecologyOrder(s,'levee')
  }
}
function field(raw,dig){
  const w=restore(raw),n=site(w),s=n.sim
  const local=s.ants.find(a=>!a.rival&&a.number===2)
  const guest=s.ants.find(a=>!a.rival&&a.origin==='Willow Creek')
  assert.equal(guest.career.originNumber,4)
  command(s,{type:'follow',id:local.id})
  const key='home-'+local.id+'-'+guest.id+'-3'
  assert.ok(harvestHTML(w,n).includes('harvest:'+key))
  assert.match(harvestOrder(w,key),/repeating Plum #4/)
  if(dig)assert.match(order(w,'plan',n.id),/Chamber queued/)
  run(w,70)
  const r=s.harvestPair
  assert.equal(r.host.loads,2)
  assert.equal(r.guest.loads,2)
  const second=[r.host.grain,r.guest.grain]
  run(w,30)
  assert.equal(s.rooms,dig?2:1)
  assert.equal(r.guest.sugar,6)
  return {second,seeds:[r.host.seeds,r.guest.seeds],sugar:s.sugar,rooms:s.rooms}
}
function returnFromGarden(mode,take=false){
  const w=restore(input),home=site(w),rose=site(w,'garden')
  assert.ok(visit(w,rose.id))
  lineageOrder(rose.sim,mode)
  assert.ok(visit(w,home.id))
  const digger=home.sim.ants.find(a=>a.id===home.sim.player)
  assert.equal(digger.number,2)
  assert.ok(digger.auto)
  if(take)command(home.sim,{type:'switch',id:digger.id})
  order(w,'split',rose.id)
  const offer=harvestHTML(w,home).match(/data-act="harvest:(share-\d+-\d+-3)"/)
  assert.ok(offer)
  assert.match(harvestOrder(w,offer[1]),/repeating Plum #4/)
  assert.equal(home.sim.harvestPair.guest.number,11)
  return w
}
function basket(w){
  const home=site(w),r=home.sim.harvestPair
  return {unloaded:r.guest.sugar,received:r.delivered||0,sugar:[home.sim.sugar,site(w,'garden').sim.sugar]}
}
function trial(mode){
  const w=returnFromGarden(mode),home=site(w),rose=site(w,'garden'),creek=site(w,'creek'),wash=site(w,'desert')
  const report={mode,expected:kinMate(rose.sim,creek.id).fit.upkeep},intentions=[]
  let previous,intent
  for(let second=0;second<2600;second++){
    if(second===180)report.basket=basket(w)
    if(rose.intent&&rose.intent.at!==previous){
      previous=rose.intent.at
      intentions.push(second)
      assert.equal(rose.intent.to,creek.id)
      assert.match(kinWarning(w,creek).detail,/None of your nests/)
      intent=snapshot(w,mode+'-intent')
    }
    if(creek.owner==='kin'&&!report.back){
      order(w,'steward',creek.id)
      if(creek.owner==='us'){
        report.back=second
        report.harvest=home.sim.harvestPair.delivered??home.sim.harvestPair.stopped
        const flight=creek.sim.lineage.history.at(-1)
        assert.equal(flight.local,mode==='close')
        assert.equal(flight.choice,'shade')
        assert.equal(flight.generation,2)
        report.ground=creek.sim.groundSeed
        snapshot(w,mode+'-creek')
      }
    }
    if(report.back&&second%5===0){
      prepare(w,creek)
      prepare(w,wash)
      if(w.achieved.creek)report.flood??=second
      if(!report.launch&&creek.owner==='us'&&!blocked({...w,active:creek.id},wash)){
        assert.ok(visit(w,creek.id))
        assert.match(launch(w,wash.id,0),/Queen in flight/)
        report.launch=second
      }
      if(!report.sent&&wash.owner==='us'&&creek.owner==='us'&&!readiness(creek,wash,1)){
        const b=available(creek.sim).find(a=>!a.origin&&a.number===4)
        if(b){
          assert.ok(visit(w,creek.id))
          snapshot(w,mode+'-choose')
          assert.match(order(w,'chooseMigrant',wash.id,b.id),/Worker 4 leaves/)
          report.sent=second
        }
      }
      if(report.sent&&second>=report.sent+45&&wash.owner==='us'){
        const s=wash.sim,b=s.ants.find(a=>!a.rival&&a.career?.homeSeed===creek.sim.seed)
        assert.ok(b)
        assert.equal(b.career.inherited.generation,2)
        assert.ok(visit(w,wash.id))
        const bias=biasOf(s,b)
        report.localAge=Math.round(s.time)
        report.desertGround=s.groundSeed
        report.climate=[cost(bias,creek.id),cost(bias,wash.id)]
        report.size=Math.round(100*frameLoad(b.career.frame?.size||0))
        report.work=grainClock(s,b)
        const raw=snapshot(w,mode+'-arrive')
        report.full=field(raw,false)
        report.dig=field(raw,true)
        break
      }
    }
    run(w,1)
  }
  assert.ok(report.dig)
  const stop=restore(intent)
  assert.match(order(stop,'reunite',rose.id),/Reunion party/)
  run(stop,55)
  assert.equal(site(stop,rose.id).owner,'us')
  assert.ok(!stop.trips.some(t=>t.kind==='kin'&&t.from===rose.id))
  console.log(JSON.stringify({...report,intentions}))
  return report
}
const open=trial('open'),closed=trial('close')
assert.deepEqual(open.basket,closed.basket)
const take=returnFromGarden('open',true)
run(take,180)
const manual=basket(take)
console.log(JSON.stringify({manual}))
assert.equal(open.basket.received,0)
assert.equal(manual.received,6)
assert.ok(open.basket.unloaded<manual.unloaded)
assert.equal(open.basket.sugar[0],manual.sugar[0]+6)
assert.equal(open.basket.sugar[1],manual.sugar[1]-6)
assert.equal(open.ground,closed.ground)
assert.equal(open.desertGround,closed.desertGround)
assert.equal(open.localAge,closed.localAge)
assert.ok(open.climate[0]<closed.climate[0])
assert.ok(open.climate[1]>closed.climate[1])
assert.ok(open.climate[1]+open.size<=closed.climate[1]+closed.size)
assert.deepEqual(open.full.seeds,closed.full.seeds)
assert.equal(open.dig.second[1],'closed')
assert.equal(closed.dig.second[1],'stored')
assert.ok(open.dig.seeds[1]<closed.dig.seeds[1])
