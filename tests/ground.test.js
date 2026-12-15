import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,step} from '../src/sim.js'
import {campaign,advance,site,launch} from '../src/campaign.js'

function setup(){
  const s=createGame(42)
  for(let i=0;i<5;i++)worker(s)
  Object.assign(s,{sugar:80,protein:22,capacity:12})
  const w=campaign(s)
  w.redAt=2000
  return w
}
function run(w,seconds){
  for(let i=0;i<30*seconds;i++){
    step(site(w).sim)
    advance(w,1/30)
  }
}
function land(w){
  assert.match(launch(w,'house',0),/flight/)
  run(w,36)
  return site(w,'house').sim
}
const layout=s=>s.foods.map(({name,x,y})=>[name,x,y])

test('delaying the same flight cannot reroll terrain, family or inherited recognition',()=>{
  const a=setup(),b=setup()
  run(b,1/30)
  const left=land(a),right=land(b)
  assert.deepEqual(layout(left),layout(right))
  assert.deepEqual(left.lineage,right.lineage)
  assert.equal(left.groundSeed,right.groundSeed)
  assert.equal(left.seed,right.seed)
})
test('another queen gets a new family on the same ground and cannot inherit a stale incoming trip',()=>{
  const w=setup()
  const first=land(w),n=site(w,'house')
  n.sim.over=true
  run(w,114)
  assert.equal(n.owner,'wild')
  const restored=JSON.parse(JSON.stringify(w))
  const next=land(restored)
  assert.notEqual(next.seed,first.seed)
  assert.notDeepEqual(next.lineage.family,first.lineage.family)
  assert.deepEqual(layout(next),layout(first))
  assert.equal(next.groundSeed,first.groundSeed)
})
