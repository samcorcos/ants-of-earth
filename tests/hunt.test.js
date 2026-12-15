import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step} from '../src/sim.js'
import {preyFall} from '../src/windfall.js'
import {huntHTML,huntOrder,huntReceipt,huntTarget,restPrey,scouting} from '../src/prey.js'

function meadow(age=4800){
  const s=createGame(42)
  for(const f of s.foods)f.amount=0
  s.time=age
  return s
}
const batch=s=>s.foods.find(f=>f.clutch)
function fruit(age=4800){
  const s=meadow(age)
  const host=s.foods[0],near=s.foods[age%1200===0?7:1]
  Object.assign(host,{x:near.x+30,y:near.y,amount:8})
  preyFall(s)
  assert.equal(batch(s).id,near.id)
  return s
}

test('mature sites only, with equal initial pulses across the two sides',()=>{
  const young=meadow(4200)
  preyFall(young)
  assert.equal(young.hunt,undefined)
  assert.equal(huntHTML(young),'')
  const regional=meadow()
  regional.player=-1
  preyFall(regional)
  assert.equal(regional.hunt,undefined)
  const sizes=[4800,5400,6000,6600].map(t=>batch(fruit(t)).amount)
  assert.deepEqual(sizes,[1,1,2,2])
})

test('the host and a surviving insect both matter and maturation cannot credit a pantry',()=>{
  for(const mode of ['intact','cut','empty','new']){
    const s=fruit()
    const f=batch(s),host=s.foods[f.clutch.host]
    if(mode==='cut')host.amount=1
    if(mode==='empty')f.amount=0
    if(mode==='new')host.fell=s.time+1
    const before=f.amount
    s.time=f.clutch.at
    preyFall(s)
    preyFall(s)
    assert.equal(f.amount,before+Number(mode==='intact')*2)
    assert.equal(f.clutch,undefined)
    assert.equal(s.protein,0)
    assert.equal(s.rival.protein,0)
  }
})

test('a carrier on a live trip keeps her prey site intact until she finishes',()=>{
  const s=fruit()
  const f=batch(s),a=s.ants[0]
  a.source=f.id
  a.load='protein'
  s.time=f.disperse
  preyFall(s)
  assert.ok(f.amount>0)
  a.load=null
  s.time+=30
  preyFall(s)
  assert.equal(f.amount,0)
})

test('the last prey can be collected when hungry or when immediate harvest is ordered',()=>{
  const s=fruit(6000),f=batch(s)
  s.protein=2
  assert.equal(restPrey(s,f,0),false)
  assert.equal(restPrey(s,f,1),true)
  s.protein=1
  assert.equal(restPrey(s,f,1),false)
  s.protein=2
  huntOrder(s,'harvest')
  assert.equal(restPrey(s,f,1),false)
  assert.match(huntHTML(s),/Rest and revisit/)
  huntOrder(s,'circuit')
  assert.equal(restPrey(s,f,1),true)
})

test('a real deposited load teaches a bounded return route even when the source is empty',()=>{
  const s=fruit()
  const a=s.ants[0],f=batch(s)
  a.source=f.id
  a.task='deposit'
  a.progress=.999
  a.load=f.kind
  a.inside=true
  const target={x:f.x,y:f.y}
  f.amount=0
  assert.equal(huntTarget(s,a),undefined)
  step(s)
  assert.equal(s.protein,1)
  assert.equal(huntTarget(s,a),undefined)
  const other=structuredClone(s)
  const hidden=other.foods[f.id]
  Object.assign(hidden,{x:10,y:40,amount:7})
  for(const v of [s,other]){
    v.time+=271
    const next=huntTarget(v,a)
    assert.deepEqual(next.point,target)
    assert.match(next.why,/Worker/)
    assert.match(huntHTML(v),/Worker/)
    assert.equal(huntTarget(v,a),undefined,'no swarm of duplicate checks')
  }
  s.time=8520
  preyFall(s)
  assert.equal(huntTarget(s,a),undefined)
})

test('the rival team never donates reports and a shortage relaxes the search limit',()=>{
  const s=fruit(),f=batch(s)
  huntReceipt(s,{rival:true,source:f.id,load:'protein'})
  assert.deepEqual(s.hunt.reports,{})
  const team=[{task:'scout'},{task:'idle'}]
  s.protein=2
  assert.equal(scouting(s,team),true)
  s.protein=0
  assert.equal(scouting(s,team),false)
})

test('a remote scout can follow local odor but cannot read new reports at the gate',()=>{
  const s=fruit(),f=batch(s),a=s.ants[0]
  huntReceipt(s,{number:1,load:'protein',source:f.id})
  s.time+=275
  Object.assign(a,{x:220,y:240,inside:false})
  const unknown=s.foods[9]
  Object.assign(unknown,{x:410,y:280,amount:2,seen:false})
  assert.match(huntTarget(s,a).why,/savory scent/)
  unknown.amount=0
  assert.equal(huntTarget(s,a),undefined)
  assert.equal(s.hunt.visits,0)
  a.inside=true
  s.searchPolicy='fan'
  assert.equal(huntTarget(s,a),undefined)
  assert.equal(scouting(s,[{task:'scout'},{task:'scout'}]),false)
  delete s.searchPolicy
  assert.match(huntTarget(s,a).why,/Worker 1 brought prey/)
})

test('healthy rose aphids can support another insect hatch without spending honeydew',()=>{
  for(const leaves of [3,4]){
    const s=meadow(5400),stem=s.foods[3],f=s.foods[1]
    s.habitat='garden'
    s.ecology={rose:{aphids:4}}
    Object.assign(stem,{x:f.x,y:f.y,name:'Honeydew',amount:0})
    preyFall(s)
    assert.ok(f.clutch.rose)
    s.ecology.rose.aphids=leaves
    s.time=f.clutch.at
    preyFall(s)
    assert.equal(f.amount,leaves<4?1:3)
    assert.equal(stem.amount,0)
    assert.equal(s.protein,0)
  }
})

test('hatch estimates are visible only beside an observed patch, and Fan out takes precedence',()=>{
  const s=fruit()
  const f=batch(s),a=s.ants[0]
  s.searchPolicy='fan'
  assert.match(huntHTML(s),/Fan out takes priority/)
  f.seen=true
  assert.doesNotMatch(huntHTML(s),/another hatch/)
  Object.assign(a,{x:f.x,y:f.y,inside:false})
  assert.match(huntHTML(s),new RegExp('Patch '+(f.id+1)+' · another hatch possible in 3:30'))
  a.inside=true
  assert.doesNotMatch(huntHTML(s),/another hatch/)
})
