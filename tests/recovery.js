// From a real Living Road victory, lose one site and rebuild via two routes.
// node tests/campaign-run.js trail --alternate --save /tmp/roads.json
// node tests/recovery.js /tmp/roads.json /tmp/fall.json
// node tests/recovery.js --resume /tmp/fall.json
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {advance,blocked,launch,order,site,visit,workers} from '../src/campaign.js'
import {recoveryHTML} from '../src/recovery.js'

function load(data){
  const {s,realm:w}=JSON.parse(data)
  site(w).sim=s
  return w
}
function save(w){
  const nodes=w.nodes.map(n=>n===site(w)?{...n,sim:undefined}:n)
  return JSON.stringify({s:site(w).sim,realm:{...w,nodes},muted:true,scents:true})
}
function run(w,seconds){
  for(let i=0;i<seconds*30;i++){
    const s=site(w).sim
    step(s,1/30)
    recordHistory(s)
    advance(w,1/30)
  }
}

const [input,output]=process.argv.slice(2)
const report=w=>recoveryHTML(w,site(w,'desert'))
function collapse(){
  if(input==='--resume')return readFileSync(output,'utf8')
  const w=load(readFileSync(input))
  assert.ok(w.won&&w.active==='coast'&&w.nodes.every(n=>n.owner==='us'))
  assert.equal(report(w),'')
  run(w,1800)
  assert.equal(site(w,'desert').owner,'wild')
  const data=save(w)
  if(output)writeFileSync(output,data,{flag:'wx'})
  return data
}
const fallen=collapse()
function play(help){
  let w=load(fallen)
  const start=w.tick
  const elapsed=()=>(w.tick-start)/30
  const next=(condition,max)=>{
    while(!condition()&&elapsed()<max)run(w,1)
    assert.ok(condition(),'Expected milestone by second '+max)
  }
  const creek=()=>site(w,'creek').sim
  const sand=()=>site(w,'desert')
  const prior=sand().sim.seed
  assert.match(report(w),/sugar exhausted/)
  assert.match(report(w),/4\/6 workers/)
  assert.match(report(w),/Pupae due in/)
  assert.doesNotMatch(report(w),/move1:/)
  if(help){
    assert.match(report(w),/prepareRoom:creek/)
    order({...w,active:'creek'},'plan','creek')
    order(w,'supply','creek')
    assert.doesNotMatch(report(w),/prepareRoom:|supply:/)
    w=load(save(w))
    next(()=>creek().rooms===2,100)
    assert.match(report(w),/move1:creek/)
    order(w,'move1','creek')
    assert.equal(creek().incoming,1)
    w=load(save(w))
  }
  assert.ok(visit(w,'creek'))
  next(()=>!blocked(w,sand()),360)
  const launchAt=elapsed()
  launch(w,'desert',0)
  assert.match(report(w),/Queen in flight/)
  w=load(save(w))
  next(()=>sand().owner==='us',460)
  const landed=elapsed()
  assert.notEqual(sand().sim.seed,prior)
  assert.equal(report(w),'')
  assert.ok(w.ledger.some(r=>r.id==='desert'&&r.seed===prior&&r.fall))
  const stores=creek().sugar
  run(w,240)
  assert.ok(w.nodes.every(n=>n.owner==='us'&&!n.sim.over))
  console.log({help,launchAt,landed,creekSugarAtLanding:stores,workersAfter240:workers(sand().sim)})
  return {landed,stores}
}
const wait=play(false),rush=play(true)
assert.ok(rush.landed<wait.landed)
assert.ok(rush.stores>wait.stores)
