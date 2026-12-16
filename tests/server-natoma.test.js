import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {advance,apply,createRegion,migrate,register,snapshot} from '../server/region.js'
import {bank,crossing,turn} from '../server/natoma.js'
import {shore} from '../src/natoma.js'
import {atLake,lakePreview,seedTimes,tipAt} from '../src/frontier-natoma.js'

const go=(w,t)=>advance(w,t-w.tick)
const reload=w=>migrate(JSON.parse(JSON.stringify(w)))
const resident=(w,id)=>w.players[w.nodes[id-1].owner-1]
const local=w=>snapshot(w,resident(w,15),'home')
const field=w=>local(w).grounds.find(f=>f.id===15)
const act=(w,order)=>apply(w,resident(w,15),{type:'forage',to:15,ground:15,...order})
const move=(w,p)=>act(w,{action:'move',x:p.x,y:p.y})
const seed={x:188,y:205}
function opening(raid=true,race=false){
  const w=createRegion(42)
  for(const to of race?[15,14,19,23]:[15,14,19]){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
  }
  go(w,5)
  if(raid)apply(w,resident(w,14),{type:'raid',from:14,to:15})
  go(w,9)
  return w
}

test('north-up public Natoma keeps the solo point and leaves the seed and turning spot independently reachable',()=>{
  const w=opening(),f=field(w)
  assert.ok(atLake(f))
  assert.equal(atLake({...f,region:'American River'}),false)
  assert.match(lakePreview(w.nodes[14]),/Lake Natoma/)
  assert.equal(lakePreview(w.nodes[13]),'')
  assert.deepEqual(bank,shore.map(([x,y])=>({x:170+.4*(x-1600),y:113+.4*(y-775)})))
  assert.deepEqual(turn,{x:190,y:125})
  assert.deepEqual(seedTimes(f),[20,12])
  const gate=f.gates[0],rising=crossing(gate,seed,true)
  assert.ok(rising.cost>2)
  assert.equal(crossing(gate,turn,true),undefined)
  assert.equal(crossing(turn,seed,true),undefined)
  assert.equal(crossing(f.gates[4],seed,true),undefined)
  for(const t of [.2,.5,.7,.9])assert.ok(Math.abs(rising.progress(rising.time(t))-t)<1e-9)
  // Quantize to desktop pixels as on the 900 x 410 canvas, including
  // narrower fields than typical 1024px and 1366px layouts.
  for(const width of [410,480,600,850,900]){
    const fromPixel=q=>Math.round(900*Math.round(width*q/900)/width)
    for(const dx of [-6,0,6])assert.deepEqual(tipAt(f,fromPixel(turn.x)+dx,fromPixel(turn.y)),turn)
    assert.equal(tipAt(f,fromPixel(seed.x),fromPixel(seed.y)),null)
  }
})

test('a visible raid leaves enough time to go around the point, even with a two-second pause',()=>{
  for(const pause of [null,0,2,6]){
    let w=opening()
    const cove=resident(w,15).id,granite=resident(w,19).id
    assert.ok(local(w).routes.some(r=>r.to===15&&r.type==='raid'&&r.arrival===16))
    if(pause===null)move(w,seed)
    else{
      move(w,turn)
      go(w,12)
      assert.equal(field(w).workers[0].leg,null)
      if(pause<=2){go(w,12+pause);move(w,seed)}
    }
    go(w,15)
    apply(w,resident(w,19),{type:'claim',from:19,to:15})
    if(pause===6){go(w,18);move(w,seed)}
    go(w,19)
    const a=field(w).workers[0]
    if(pause===null){
      assert.equal(a.throughMud,true)
      assert.equal(a.leg.end,29)
      assert.equal(a.earned,0)
    }
    const resumed=reload(w)
    for(const copy of [w,resumed]){
      go(copy,24)
      const safe=pause===0||pause===2
      assert.equal(copy.nodes[14].guard,safe?5:4)
      go(copy,27)
      assert.equal(copy.nodes[14].owner,safe?cove:granite)
    }
    assert.deepEqual(reload(w),reload(resumed))
  }
})

test('a route taught at Cove retraces the point on a second harvest after reopening',()=>{
  const w=opening(false)
  move(w,turn)
  go(w,12)
  move(w,seed)
  go(w,21)
  assert.equal(field(w).workers[0].earned,1)
  act(w,{action:'teach'})
  const reopened=reload(w)
  go(reopened,45)
  assert.deepEqual(field(reopened).workers[0].leg.to,turn)
  go(reopened,57)
  assert.equal(field(reopened).workers[0].earned,2)
})

test('a pre-shore v6 carrier keeps her position, promised arrival and prior destination',()=>{
  const w=migrate(JSON.parse(gunzipSync(readFileSync(new URL('fixtures/frontier/natoma-v6.json.gz',import.meta.url)))))
  const a=field(w).workers[0]
  assert.deepEqual([w.tick,a.x,a.y,a.leg.end,a.load],[16,131.5,130.5,19,2])
  assert.equal(a.throughMud,undefined)
  go(w,19)
  assert.equal(field(w).workers[0].earned,1)
  assert.deepEqual(field(w).workers[0].route,[seed])
  const resumed=reload(w)
  go(w,79)
  for(let i=0;i<60;i++)advance(resumed,1)
  assert.deepEqual(reload(w),reload(resumed))
})

test('late Dry reverses the cost and a rival from Ridge can beat the taught route',()=>{
  const w=opening(false,true)
  move(w,turn)
  go(w,12)
  move(w,seed)
  go(w,21)
  act(w,{action:'teach'})
  go(w,45)
  const f=field(w)
  assert.deepEqual(seedTimes(f),[10,12])
  assert.deepEqual(f.workers[0].leg.to,turn)
  for(const intervene of [false,true]){
    const v=reload(w)
    if(intervene)move(v,seed)
    go(v,47)
    apply(v,resident(v,23),{type:'forage',to:23,ground:15,action:'move',...seed})
    go(v,57)
    const team=v.grounds[15].workers
    assert.deepEqual([team[0].earned,team[4].earned],intervene?[2,0]:[1,1])
  }
})
