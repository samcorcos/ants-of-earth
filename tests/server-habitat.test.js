import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,register,createRegion,snapshot,RuleError} from '../server/region.js'
import {ordinary,spot,habitat} from '../server/habitat.js'
import {workerField} from '../src/shared-field.js'

function founder(w,to){
  const p=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  if(to)apply(w,p,{type:'found',to})
  return p
}
function setup(sites,seed=42){
  const w=createRegion(seed)
  for(const id of sites)founder(w,id)
  return w
}
function view(w,id){
  const n=w.nodes[id-1],p=w.players[n.owner-1]
  const s=snapshot(w,p,n.region)
  return workerField(s,id)
}
function post(w,id){
  const f=view(w,id)
  return f.workers[f.sites.indexOf(id)]
}
function command(w,to,action,what){
  const n=w.nodes[to-1],p=w.players[n.owner-1], f=view(w,to)
  const {x,y}=typeof what==='number'?f.crops[what]:what??{}
  apply(w,p,{type:'forage',to,ground:f.id,action,x,y})
}
const go=(w,t)=>advance(w,t-w.tick)
const fork=w=>JSON.parse(JSON.stringify(w))

test('all reachable landings have shared crops, including cold regional additions',()=>{
  const w=createRegion(42),seen=new Map()
  for(let i=0;i<256;i++){
    const n=w.nodes.find(n=>!n.owner)
    const p=founder(w)
    const prior=snapshot(w,p,n.region).nodes.find(o=>o.id===n.id)
    assert.ok(prior.patch||prior.footing)
    apply(w,p,{type:'found',to:n.id})
    const f=view(w,n.id)
    assert.ok(f.sites.includes(n.id)&&f.gates.length===f.sites.length&&f.sites.length<=6)
    assert.equal(f.crops.length,3)
    if(ordinary(n)){
      assert.equal(prior.footing.cover,f.cover)
      seen.set(n.id,[f.id,f.sites.indexOf(n.id)])
    }
  }
  assert.ok(w.regions.length>16)
  assert.equal(w.grounds,undefined)
  const restored=fork(w)
  for(const [id,before] of seen){
    const {local,i}=spot(restored,restored.nodes[id-1])
    assert.deepEqual([local.id,i],before)
  }
})

test('all preview lines clear the worst obstacle at all six gates',()=>{
  for(let v=0;v<16;v++){
    const f=habitat('roots-0-'+v)
    for(const [i,g] of f.gates.entries()){
      const path=[g,f.steps[i],f.crops[0]].filter(Boolean)
      for(const p of f.pools)for(let j=1;j<path.length;j++){
        const a=path[j-1],b=path[j]
        const dx=b.x-a.x,dy=b.y-a.y
        const u=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)))
        assert.ok(Math.hypot(p.x-a.x-u*dx,p.y-a.y-u*dy)>p.r)
      }
    }
  }
})

test('scrub heat and real detour reverse a contest across restarts',()=>{
  const opening=setup([21,13,18])
  for(const [start,turn,earn] of [[0,false,0],[0,true,5],[60,false,2]]){
    const w=fork(opening)
    go(w,start)
    const f=view(w,21)
    assert.equal(f.cover,'scrub')
    assert.equal(f.blocked,!start)
    command(w,21,'move',turn?f.steps[4]:0)
    command(w,18,'move',2)
    assert.equal(w.nodes[20].guard,start?11:4)
    go(w,start+2)
    command(w,13,'move',0)
    if(turn){
      go(w,start+6)
      command(w,21,'move',0)
    }
    go(w,start+10)
    command(w,18,'teach')
    const restored=fork(w)
    for(let i=0;i<16;i++)advance(restored,1)
    go(w,start+26)
    assert.deepEqual(fork(w),fork(restored))
    assert.equal(post(w,21).earned,earn)
    assert.equal(post(w,13).earned,earn?0:5)
    assert.equal(post(w,18).earned,1)
    assert.equal(post(w,18).auto,true)
  }
})

test('rain closes a marsh route and leaves roots impassable, a dry shortcut wins elsewhere',()=>{
  for(const [id,cover,dry,wet] of [[45,'marsh',false,true],[33,'roots',true,true],[21,'scrub',true,false]]){
    const w=setup([id])
    for(const tick of [0,60]){
      const trial=fork(w)
      go(trial,tick)
      assert.equal(view(trial,id).cover,cover)
      command(trial,id,'move',0)
      assert.equal(!!post(trial,id).leg.blocked,tick?wet:dry)
    }
  }
})

test('an active rival from the same habitat pays a guard and makes a real turn to the fruit',()=>{
  const w=setup([26])
  command(w,26,'move',2)
  go(w,15)
  const ai=w.nodes[24],f=view(w,26)
  assert.ok(w.players[ai.owner-1].ai)
  assert.equal(f.workers[0].away,true)
  assert.equal(f.workers[0].leg.start,15)
  assert.deepEqual(f.workers[0].leg.to,f.steps[0])
  assert.equal(f.workers[0].route,undefined)
  const guards=ai.guard
  const a=w.grounds[f.id].workers[0]
  go(w,a.leg.end)
  assert.deepEqual(a.leg.to,{x:f.crops[0].x,y:f.crops[0].y})
  go(w,a.leg.end)
  assert.equal(a.load,1)
  go(w,a.leg.end)
  assert.equal(a.returning,true)
  go(w,a.leg.end)
  assert.equal(a.earned,3)
  assert.ok(ai.guard>=guards)
  go(w,60)
  assert.equal(post(w,25),null)
})

test('one finite seed cache per side, no cash on pickup, no stale-field or private-route leaks',()=>{
  const w=setup([21,13,18,14,28])
  const a=w.players[w.nodes[20].owner-1],other=w.players.at(-1)
  const n=w.nodes[20],f=view(w,21)
  const forfeit={type:'forage',ground:f.id,to:21,action:'move',x:188,y:205}
  assert.throws(()=>apply(w,a,{...forfeit,ground:15}),RuleError)
  assert.throws(()=>apply(w,other,forfeit),RuleError)
  for(const action of ['reserveFig','pack','eat'])assert.throws(()=>apply(w,a,{...forfeit,action,enabled:true}),RuleError)
  assert.equal(w.grounds,undefined)
  command(w,21,'move',1)
  command(w,13,'move',1)
  go(w,3)
  assert.equal(post(w,21).load,2)
  assert.equal(a.stock,12)
  assert.equal(view(w,28).crops[1].ready,0)
  assert.equal(view(w,13).crops[1].ready,33)
  assert.equal(snapshot(w,a,2).grounds,undefined)
  assert.deepEqual(snapshot(w,a,2).nodes.find(o=>o.id===21).post,{away:true,returning:true})
  go(w,10)
  assert.equal(post(w,21).earned,1)
  assert.equal(post(w,13).earned,0)
  assert.equal(n.guard,5)
  command(w,21,'teach')
  assert.equal(view(w,13).workers[4].route,undefined)
  assert.equal(view(w,13).workers[4].auto,undefined)
  assert.equal(view(w,13).workers[4].earned,undefined)
})
