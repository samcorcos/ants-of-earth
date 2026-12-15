import test from 'node:test'
import assert from 'node:assert/strict'
import {createRegion,advance,snapshot,apply,register} from '../server/region.js'
import {workerField} from '../src/shared-field.js'
const sim=(w,t)=>advance(w,t-w.tick)
const load=w=>JSON.parse(JSON.stringify(w))
function start(n=1){
 const w=createRegion(42)
 for(let i=0;i<n;i++){
  const p=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to:w.nodes.find(n=>n.region===i%16&&!n.owner).id})
 }
 return w
}
function move(w,g,scatter=true){
 const p=w.players[32]
 apply(w,p,{type:'resettle',to:g.id,host:g.host,tenure:g.tenure})
 if(scatter==null)return
 const f=workerField(snapshot(w,p,g.region),g.id)
 const i=f.sites.indexOf(g.id),food=f.crops[1+i%2]
 const cmd={type:'forage',to:g.id,ground:f.id}
 if(scatter)apply(w,p,{...cmd,action:'scatter',enabled:true})
 apply(w,p,{...cmd,action:'move',x:food.x,y:food.y})
}
const offers=w=>snapshot(w,w.players[32],'home').me.grants
const sign=g=>({type:'resettle',to:g.id,host:g.host,tenure:g.tenure})
const has=(w,id)=>w.nodes[id-1].owner===33
function opening(){
  const w=start(2)
  sim(w,3600)
  return w
}

test('a genuine loss unlocks public terms, not sponsor intelligence or invented new land',()=>{
  const w=opening(), g=offers(w)[0]
  const p=w.players[32],host=w.players[g.host-1]
  const before=[p.stock,host.stock,w.nodes.length]
  const fresh=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,fresh,{type:'yard',action})
  assert.throws(()=>apply(w,fresh,sign(g)),/no longer available/)
  assert.throws(()=>apply(w,p,{...sign(g),tenure:g.tenure+1}),/no longer available/)
  assert.equal(p.stock,before[0])
  apply(w,p,{...sign(g),seeded:true,guards:12})
  assert.equal(p.stock,before[0]-20)
  assert.equal(host.stock,Math.min(before[1]+12,80))
  assert.equal(w.nodes.length,before[2])
  assert.equal(w.nodes[g.id-1].guard,5)
  assert.equal(p.returnSite.seeded,undefined)
  assert.equal(p.returnSite.until,3900)
  const other=w.players[33]
  assert.throws(()=>apply(w,other,sign(g)),/no longer available/)
  const s=snapshot(w,other,g.region)
  assert.equal(s.players.find(v=>v.id===33).returnSite,undefined)
  assert.equal(s.players.find(v=>v.id===g.host).stock,undefined)
  assert.equal(s.nodes.find(n=>n.id===g.id).guard,undefined)
})

test('same worker and landing, scattering buys time against Rain while eating leaves her free to reclaim',()=>{
  const w=opening(), g=offers(w)[0]
  assert.equal(g.id,51)
  for(const scatter of [true,false]){
    const v=load(w)
    move(v,g,scatter)
    assert.equal(v.players[32].returnSite.seeded,undefined)
    const r=load(v)
    sim(r,3620)
    const p=r.players[32],n=r.nodes[g.id-1],host=r.players[g.host-1]
    const near=n.links.find(id=>r.nodes[id-1].owner===host.id)
    assert.equal(p.returnSite.until,scatter?90000:3900)
    assert.throws(()=>apply(r,p,{type:'raid',from:g.id,to:near}),/truce/)
    assert.throws(()=>apply(r,host,{type:'claim',from:near,to:g.id}),/truce/)
    sim(r,4200)
    assert.equal(has(r,g.id),scatter)
    if(!scatter){
      assert.equal(r.nodes[g.id-1].owner,host.id)
      assert.deepEqual(offers(r),[])
      assert.ok(p.home.guards>=2)
      assert.equal(p.returnSite,undefined)
    }
  }
})

test('the same offer is worth taking only on the right frontier',()=>{
  const w=opening()
  for(const id of [67,51,25]){
    const v=load(w)
    if(id===67)apply(v,v.players[32],{type:'found',to:id})
    else move(v,offers(v).find(o=>o.id===id),true)
    sim(v,7200)
    assert.equal(has(v,id),id!==25)
    sim(v,18000)
    assert.equal(has(v,id),id===51)
  }
})
