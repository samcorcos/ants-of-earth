// Run after tests/corridor.js. Reuse its output directory for the new saves.
// --prepare stops at the two flight choices. --prepared replays from them.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,visit,order,launch,ours,workers} from '../src/campaign.js'
import {lineageOrder,cost} from '../src/lineage.js'
import {biasOf} from '../src/worker-traits.js'
import {grainClock} from '../src/grain-window.js'
import {ecologyOrder} from '../src/ecology.js'
import {seasonOrder,seasonForecast} from '../src/seasons-long.js'
import {available,readiness,freeSpaces} from '../src/migration.js'
import {migrationTime} from '../src/shoreline.js'
import {ageInfo} from '../src/cohorts.js'
import {expeditionHTML} from '../src/expedition.js'
import {restore,run,snapshot} from './cultivar-run.js'

const dir=process.argv[2]
const read=key=>restore(readFileSync(join(dir,key+'.json')))
const save=(w,key)=>snapshot(w,key,dir)
const modes=['close','open'],sites=['desert','forest']
const generation=(s,b)=>b.career?.inherited?.generation??s.lineage.generation
const search=(s,b)=>b.career?.inherited?.search??s.lineage.search??'classic'

// Start both destinations before applying selection at Willow Creek.
// Delay excavation there until the next egg can inherit the new family.
function tend(w,n){
  const s=n.sim
  const here=()=>assert.ok(visit(w,n.id))
  if(n.id==='creek'){
    const e=s.ecology
    if(!e.secured&&e.age%150>=80&&e.age%150<100&&s.sugar>=2){
      here()
      assert.ok(ecologyOrder(s,'levee'))
    }
    if(s.lineage.eras<5&&s.sugar>=10&&s.protein>=2){
      here()
      assert.match(lineageOrder(s,'era'),/Projection|Model split/)
    }
    if(s.lineage.eras===5&&s.rooms<2&&!s.buildTo&&s.sugar>=5){
      here()
      order(w,'plan',n.id)
    }
    return
  }
  if(workers(s)>=2&&s.reserve!==32){
    here()
    order(w,'reserve',n.id)
  }
  if(s.rooms<4&&!s.buildTo&&(!s.rooms||freeSpaces(s)<1)&&s.sugar>=5){
    here()
    order(w,'plan',n.id)
  }
  if(n.id==='desert'&&s.sugar>=14&&s.protein>=3){
    const f=seasonForecast(w,n)
    if(f.level===2&&f.peakIn&&!f.prepared&&f.startsIn<=600){
      here()
      assert.match(seasonOrder(w,'prepare',n.id),/sheltered plum/)
    }
  }
}

function pair(s){
  const crew=available(s).filter(b=>!b.origin&&b.health===1&&b.role==='general'&&ageInfo(s,b).early>1260)
  return [4,8].map(number=>crew.find(b=>b.number===number))
}

function prepare(mode){
  const w=read('open-choose'),source=site(w),s=source.sim
  assert.equal(w.active,'creek')
  assert.equal(s.lineage.generation,2)
  assert.equal(s.brood.length,0)
  assert.equal(workers(s),7)
  assert.match(launch(w,'forest',1),/Queen in flight/)
  assert.match(lineageOrder(s,'dune'),/Dry/)
  lineageOrder(s,mode)
  for(let k=0;k<3;k++){
    assert.match(lineageOrder(s,'era'),/Projection/)
    if(s.sugar<8)lineageOrder(s,'mill')
  }
  lineageOrder(s,'reserve')
  for(let sec=0;sec<=1100;sec+=5){
    for(const n of ours(w))tend(w,n)
    if(s.lineage.eras===5&&s.sugar>=2&&pair(s).every(Boolean)&&
      sites.every(id=>site(w,id).owner==='us'&&!readiness(source,site(w,id),1))){
      assert.ok(visit(w,source.id))
      assert.equal(s.lineage.speciated,mode==='close')
      assert.deepEqual(s.lineage.cohort,{generation:1252,number:8})
      console.log(mode,'ready after',sec,'seconds. Drought in',Math.round(w.climateStart-w.time))
      save(w,mode+'-pair')
      return
    }
    run(w,5)
  }
  assert.fail('Could not send both workers')
}

function inspect(n,source,plan){
  const s=n.sim,e=s.lineage.economy
  const b=s.ants.find(a=>!a.rival&&!a.visiting&&a.career?.homeSeed===source.sim.seed&&
    a.career.originNumber===plan.number)
  if(b)assert.equal(generation(s,b),plan.gen)
  return {sugar:s.sugar,protein:s.protein,grain:e.grain,reserve:e.reserve,workers:workers(s),
    delivered:s.stats.delivered,lost:s.stats.lost,fed:s.stats.fed,guest:b?.number,
    loads:b&&b.career.delivered-plan.old}
}

function field(mode,reverse){
  const w=read(mode+'-pair'),source=site(w),s=source.sim
  const [old,young]=pair(s)
  assert.deepEqual([generation(s,old),generation(s,young)],[2,1252])
  assert.equal(search(s,old),search(s,young))
  assert.equal(old.career.frame.size,0)
  assert.deepEqual(old.career.frame,young.career.frame)
  const people=reverse?[old,young]:[young,old]
  const key=mode+'-'+(reverse?'reverse':'local')
  const report={key,start:w.time,plan:{},samples:{}}
  for(const [i,id] of sites.entries()){
    const n=site(w,id),b=people[i],eta=migrationTime(source,n,b.role)
    const view=expeditionHTML(w,id,'')
    const cue=view.split('chooseMigrant:'+id+':'+b.id+'"')[1]?.split('</button>')[0]
    const price=cost(biasOf(s,b),id),clock=grainClock(s,b,n.sim.time+eta-s.time)
    assert.ok(cue?.includes(price+'% sugar there')&&cue.includes(clock))
    report.plan[id]={number:b.number,gen:generation(s,b),cost:price,old:b.career.delivered,eta,clock}
  }
  const sugar=s.sugar
  for(const [i,id] of sites.entries()){
    assert.match(order(w,'chooseMigrant',id,people[i].id),/leaves Willow Creek/)
  }
  assert.equal(s.sugar,sugar-2)
  // Let both colonies run without intervention through the same drought.
  let elapsed=0
  for(const sec of [41,252,360,540,612,750,900,1152,1260]){
    run(w,sec-elapsed)
    elapsed=sec
    const row=report.samples[sec]={}
    for(const id of sites){
      row[id]=inspect(site(w,id),source,report.plan[id])
      if(sec===41)assert.equal(row[id].loads,0)
    }
    if([41,252,612,1152,1260].includes(sec))save(w,key+'-'+(sec===41?'settled':sec))
  }
  console.log(JSON.stringify(report))
  return report
}

function compare(){
  const [closed,open]=modes.map(mode=>read(mode+'-pair'))
  assert.equal(closed.time,open.time)
  assert.equal(closed.climateStart,open.climateStart)
  for(const id of sites)assert.deepEqual(site(closed,id),site(open,id))
  const results=modes.flatMap(mode=>[field(mode,false),field(mode,true)])
  evidence(...results)
}

function evidence(local,reverse,open,openReverse){
  for(const [match,swap] of [[local,reverse],[open,openReverse]]){
    assert.deepEqual([match.plan.desert.gen,match.plan.forest.gen],[1252,2])
    assert.deepEqual([swap.plan.desert.gen,swap.plan.forest.gen],[2,1252])
    assert.ok(match.plan.desert.cost<swap.plan.desert.cost)
    assert.ok(match.plan.forest.cost<swap.plan.forest.cost)
  }
  // Isolation magnifies both the benefit in Mojave and the cost in Sierra.
  assert.ok(local.plan.desert.cost<open.plan.desert.cost)
  assert.ok(reverse.plan.forest.cost>openReverse.plan.forest.cost)
  // At drought onset the cheaper worker does not guarantee a better pantry.
  assert.ok(local.samples[252].desert.sugar<reverse.samples[252].desert.sugar)
  for(const id of sites){
    const a=local.samples[900][id],b=reverse.samples[900][id]
    assert.equal(a.workers,b.workers)
    assert.ok(a.sugar>b.sugar)
    assert.ok(a.reserve>=b.reserve)
  }
  // Compare at the end of peak conditions, before ordinary fruit returns.
  const a=local.samples[1152].desert,b=reverse.samples[1152].desert
  assert.equal(a.delivered,b.delivered)
  assert.ok(a.sugar>b.sugar&&a.reserve>b.reserve)
  assert.equal(a.lost,1)
  assert.equal(b.lost,1)
  // More food at the end of the peak can hide earlier losses.
  assert.ok(open.samples[750].desert.workers<local.samples[750].desert.workers)
  const connected=open.samples[1152].desert
  assert.ok(connected.lost>a.lost&&connected.sugar>a.sugar)
  assert.equal(connected.workers,a.workers)
  for(const key of ['workers','lost','sugar','reserve','delivered']){
    assert.equal(openReverse.samples[1152].desert[key],b[key])
  }
  const old=local.samples[1260].forest
  const isolated=reverse.samples[1260].forest,mixed=openReverse.samples[1260].forest
  assert.ok(mixed.sugar>old.sugar&&old.sugar>isolated.sugar)
  for(const key of ['workers','protein','reserve','delivered'])assert.equal(mixed[key],isolated[key])
}

if(import.meta.main){
  if(!dir)throw Error('Pass the output directory from tests/corridor.js')
  if(!process.argv.includes('--prepared'))for(const mode of modes)prepare(mode)
  if(!process.argv.includes('--prepare'))compare()
}
