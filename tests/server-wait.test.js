import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {advance,apply,createRegion,migrate,register,RuleError,snapshot,VERSION} from '../server/region.js'

const legacy=()=>JSON.parse(gunzipSync(readFileSync(new URL('fixtures/frontier/fig-v3.json.gz',import.meta.url))))
const restart=w=>migrate(JSON.parse(JSON.stringify(w)))
const forage=(w,action,enabled)=>apply(w,w.players.at(-2),{type:'forage',action,to:5,enabled})
const move=(w,x,y)=>apply(w,w.players.at(-1),{type:'forage',action:'move',to:6,x,y})

test('frontier v3 upgrade leaves a taught trail waiting at the nest until explicitly changed',()=>{
  const old=legacy()
  assert.equal(old.version,3)
  const w=migrate(legacy())
  assert.deepEqual(w,{...old,version:VERSION})
  assert.throws(()=>forage(w,'wait',1),RuleError)
  assert.throws(()=>apply(w,w.players.at(-1),{type:'forage',action:'wait',to:5,enabled:true}),RuleError)
  assert.throws(()=>apply(w,w.players.at(-1),{type:'forage',action:'wait',to:6,enabled:true}),RuleError)
  advance(w,21)
  move(w,450,205)
  advance(w,19)
  assert.deepEqual(w.field.workers.map(a=>a.earned),[4,4])
  advance(w,24)
  assert.deepEqual(restart(w),w)
})

test('a worker at the fig beats a precisely timed arrival after a restart and risks the gate',()=>{
  for(const choice of ['race','claim','recall','cancel','home']){
    const opening=migrate(legacy())
    forage(opening,'wait',true)
    advance(opening,8)
    const w=restart(opening)
    const [west,east]=w.players.slice(-2)
    const other=snapshot(w,east).field.workers[0]
    assert.ok(other.leg.wait)
    assert.equal(other.route,undefined)
    assert.equal(other.wait,undefined)
    assert.equal(other.report,undefined)
    if(choice==='race'){
      advance(w,13)
      move(w,450,205)
      advance(w,19)
      assert.deepEqual(w.field.workers.map(a=>a.earned),[8,0])
      assert.equal(w.field.ready[0],88)
      continue
    }
    if(choice==='cancel')forage(w,'wait',false)
    if(choice==='recall')forage(w,'duty',true)
    if(choice==='home')forage(w,'home')
    advance(w,18)
    for(let i=0;i<2;i++)apply(w,east,{type:'claim',from:6,to:5})
    if(choice==='recall')assert.equal(w.field.workers[0].leg.end,53)
    advance(w,11)
    const lost=choice==='claim'
    assert.equal(w.nodes[4].owner,lost?east.id:west.id)
    assert.equal(w.nodes[4].guard,lost?1:0)
    if(lost)assert.equal(w.field.workers[0],null)
    else {
      const a=w.field.workers[0]
      assert.equal(a.auto,choice!=='home')
      assert.equal(!!a.wait,choice==='recall')
      assert.equal(a.earned,4)
    }
  }
})

test('a cheaper raid draws the waiting worker off the fig only when Guard recalls her',()=>{
  for(const raid of [true,false])for(const strategy of ['nest','wait','guard']){
    const w=migrate(legacy())
    if(strategy!=='nest')forage(w,'wait',true)
    if(strategy==='guard')forage(w,'duty',true)
    advance(w,12)
    if(raid)apply(w,w.players.at(-1),{type:'raid',from:6,to:5})
    advance(w,9)
    move(w,450,205)
    advance(w,19)
    const eastWins=strategy==='nest'||(raid&&strategy==='guard')
    assert.deepEqual(w.field.workers.map(a=>a.earned),eastWins?[4,4]:[8,0])
    assert.equal(w.nodes[4].guard,raid?6:10)
  }
})

test('district wait uses the shared harvest clock and survives a long absence',()=>{
  const w=createRegion(42),p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to:18})
  const f=snapshot(w,p,1).grounds[0]
  const command=(action,extra={})=>apply(w,p,{type:'forage',to:18,ground:f.id,action,...extra})
  const {x,y}=f.crops[0]
  command('move',{x,y})
  advance(w,24)
  command('teach')
  command('wait',{enabled:true})
  advance(w,10)
  const a=w.grounds[f.id].workers[f.sites.indexOf(18)]
  assert.ok(a.leg.wait)
  const saved=restart(w)
  for(let t=0;t<120;t++)advance(w,1)
  advance(saved,120)
  assert.deepEqual(saved,restart(w))
  assert.ok(a.trips>=2)
  advance(saved,3600)
  assert.equal(saved.tick,3754)
})

test('two taught detours queue by physical arrival, with rotating priority on exact ties',()=>{
  const w=createRegion(42)
  for(const to of [5,6]){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
  }
  for(const to of [5,6]){
    const p=w.players[w.nodes[to-1].owner-1]
    apply(w,p,{type:'forage',action:'move',to,x:to===5?265:635,y:85})
    advance(w,5)
    apply(w,p,{type:'forage',action:'move',to,x:450,y:205})
    advance(w,to===5?35:19)
  }
  for(const [first,delay,winner] of [[5,0,5],[6,0,5],[6,1,6]]){
    const branch=restart(w)
    for(const to of [first,11-first]){
      if(to!==first)advance(branch,delay)
      const p=branch.players[branch.nodes[to-1].owner-1]
      apply(branch,p,{type:'forage',action:'teach',to})
      apply(branch,p,{type:'forage',action:'wait',to,enabled:true})
    }
    advance(branch,75-branch.tick)
    assert.ok(branch.field.workers.every(a=>a.leg.wait))
    const saved=restart(branch)
    advance(saved,15)
    assert.deepEqual(saved.field.workers.map(a=>a.load),winner===5?[1,null]:[null,1])
    assert.ok(saved.field.workers.every(a=>a.returning))
    assert.equal(saved.field.ready[0],130)
  }
})
