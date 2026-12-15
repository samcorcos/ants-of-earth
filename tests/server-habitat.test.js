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

test('on a solitary landing a beetle takes the head but leaves a second chance during its rest',()=>{
  const w=setup([21])
  assert.equal(view(w,21).visitor.name,'Ground beetle')
  assert.equal(w.grounds,undefined)
  command(w,21,'move',view(w,21).steps[4])
  go(w,6)
  command(w,21,'move',0)
  const restored=fork(w)
  go(restored,20)
  const f=view(restored,21)
  assert.equal(f.visitor.ate,9)
  assert.equal(f.visitor.until,114)
  assert.equal(f.crops[0].ready,74)
  assert.equal(post(restored,21).earned,0)
  for(const t of [65,66]){
    const run=fork(restored)
    go(run,t)
    command(run,21,'move',0)
    const replay=fork(run)
    go(replay,89)
    assert.equal(post(replay,21).earned,t===66?2:0)
    assert.equal(view(replay,21).visitor.until,114)
  }
})

test('equal arrival favors the worker and a new nest cannot cancel an insect already traveling',()=>{
  const w=setup([13])
  command(w,13,'move',0)
  go(w,9)
  assert.equal(post(w,13).load,1)
  assert.equal(view(w,13).visitor.ate,undefined)
  go(w,21)
  assert.equal(post(w,13).earned,5)

  const other=setup([21])
  command(other,21,'move',1)
  go(other,5)
  founder(other,13)
  assert.equal(view(other,13).visitor.end,9)
  go(other,10)
  assert.equal(view(other,13).crops[0].ready,74)
  assert.equal(view(other,13).visitor,undefined)
  assert.equal(post(other,21).earned,1)
})

function expanded(region,site){
  const w=createRegion(42)
  while(w.regions.length<=region){
    const vacancy=w.nodes.find(n=>!n.owner)
    assert.ok(vacancy && w.players.length<288)
    founder(w,vacancy.id)
  }
  founder(w,site)
  return w
}

test('a hoverfly leaves nectar, then a taught route can collect a full share',()=>{
  const w=expanded(19,229)
  assert.equal(view(w,229).visitor.name,'Hoverfly')
  assert.equal(view(w,229).crops[0].value,2)
  command(w,229,'move',0)
  go(w,7)
  assert.equal(view(w,229).crops[0].value,1)
  go(w,9)
  assert.equal(post(w,229).sipped,1)
  go(w,21)
  assert.equal(post(w,229).earned,1)
  command(w,229,'teach')
  go(w,82)
  assert.equal(post(w,229).earned,3)
})

test('a fruit fly drains exposed juice while a forager makes the longer turn',()=>{
  const opening=expanded(17,205)
  for(const direct of [true,false]){
    const w=fork(opening)
    assert.equal(view(w,205).visitor.name,'Fruit fly')
    if(!direct){
      command(w,205,'move',{x:251,y:135})
      go(w,5)
    }
    command(w,205,'move',0)
    go(w,11)
    const restart=fork(w)
    assert.equal(post(restart,205).sipped,direct?1:2)
    go(restart,24)
    assert.equal(post(restart,205).earned,direct?3:2)
  }
})
