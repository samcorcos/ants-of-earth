import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,register,createRegion,snapshot} from '../server/region.js'
import {workerField} from '../src/shared-field.js'
import {lastLayer,claimWatch,nurseWatch} from '../src/frontier-laurel.js'

// Controlled frontier positions for rule edges. ford-lease.js exercises
// the same decisions with ordinary earnings and unaltered traffic.
function gate(to=50,seed=7){
  const w=createRegion(seed),p=register(w)
  for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to})
  const n=w.nodes[to-1],o=n.links.map(id=>w.nodes[id-1]).find(site=>site.owner)
  assert.ok(n.yield>=3)
  n.ground={base:n.yield,until:43200}
  Object.assign(n,{guard:8,yield:2,mustered:true,readyAt:0})
  Object.assign(p,{stock:35,policy:'guard'})
  o.guard=12
  const rival=w.players[o.owner-1]
  rival.stock=12
  const view=()=>{
    const s=snapshot(w,p,n.region),f=workerField(s,to),i=f.sites.indexOf(to)
    return {s,f,i,n:s.nodes.find(site=>site.id===to),a:f.workers[i]}
  }
  return {w,p,n,rival,o,view}
}
test('the east and west seeds work across climates, with a separate rain pulse for each hemisphere',()=>{
  for(const [id,seed,rain] of [[38,42,60],[50,7,600],[53,42,600],[95,42,300]]){
    const {w,p,n,view,o}=gate(id,seed)
    const {f,i}=view(),cache=i%2+1,{x,y}=f.crops[cache]
    const forage=order=>apply(w,p,{type:'forage',to:id,ground:f.id,...order})
    forage({action:'scatter',enabled:true})
    forage({action:'move',x,y})
    const outward=view()
    assert.match(lastLayer(outward.s,outward.n,f,outward.a),/Yield 2 → 3/)
    advance(w,outward.a.leg.end)
    const back=view(),a=back.a
    assert.equal(a.load,cache+1)
    const cue=lastLayer(back.s,back.n,f,a)
    assert.ok(cue.includes(o.name+' 12'))
    assert.ok(cue.includes('unloads in '+(a.leg.end-w.tick)+'s'))
    const show=(worker={},site={},state={})=>lastLayer({...back.s,...state},{...back.n,...site},f,{...a,...worker})
    assert.equal(show({queue:[{x,y}]}),undefined)
    const bend=show({queue:[f.gates[i]],leg:{to:{x:450,y:120},end:a.leg.end}})
    assert.match(bend,/Yield 2 → 3/)
    assert.doesNotMatch(bend,/unloads/)
    assert.equal(show({},{},{nodes:back.s.nodes.map(g=>g.id===o.id?
      {...g,truce:{partner:back.s.me.name,until:77}}:g)}),undefined)
    assert.equal(show({leg:{to:f.gates[i===0?1:0],end:a.leg.end}}),undefined)
    assert.equal(show({},{ground:{...n.ground,until:rain}}),undefined)
    assert.equal(show({},{},{nodes:back.s.nodes.map(({guard,...fields})=>fields)}),undefined)
    assert.equal(show({},{},{me:{...back.s.me,harvest:{signed:0,people:[o.owner],until:77}}}),undefined)
    assert.ok(show({},{},{me:{...back.s.me,harvest:{people:[o.owner],until:77}}}))
    assert.match(show({scatter:false},{},{me:{...back.s.me,stock:75,pledge:5}}),/pantry is full/)
    advance(w,a.leg.end-w.tick)
    assert.equal(n.ground.until,rain)
    assert.equal(n.ground.sown,true)
  }
})
test('a ripe cache with a spilled ration or a blocked path is not a viable seed',()=>{
  const {view}=gate(95,42),{s,n,f}=view()
  const pending={auto:true,scatter:true,route:[f.crops[2]]}
  const show=(worker={},field={})=>lastLayer(s,n,{...f,...field},{...pending,...worker})
  assert.match(show(),/Yield 2 → 3/)
  assert.equal(show({},{crops:f.crops.map((c,i)=>i===2?{...c,until:36}:c)}),undefined)
  assert.equal(show({away:true,leg:{to:f.crops[2],blocked:true}}),undefined)
  assert.equal(show({away:true,leg:{to:f.crops[0]}}),undefined)
  assert.match(show({away:true,leg:{to:f.crops[0]},queue:[f.crops[2]]}),/Yield/)
  assert.equal(show({away:true,leg:{to:f.crops[2]},queue:[f.crops[0]]}),undefined)
})
test('an affordable shift can protect damaged ground in a second world, without replacing a trip or a loss',()=>{
  const {view,w,rival,n,o}=gate()
  for(let i=0;i<2;i++)apply(w,rival,{type:'raid',from:o.id,to:n.id})
  const {s,f,a}=view(),show=(worker=a,state={},me={})=>nurseWatch({...s,...state,me:{...s.me,...me}},n,f,worker,s.routes)
  assert.match(show(),/2 raids.*12 stock.*9 guards.*5 more/)
  for(const worker of [{away:true},{report:'Another worker got there first.'}])assert.equal(show(worker),undefined)
  for(const me of [{policy:'harvest'},{stock:28},{dutyReady:1},{returnSite:{host:o.owner,until:100}},
    {harvest:{signed:0,until:100,people:[o.owner]}}])assert.equal(show(a,{},me),undefined)
  assert.equal(show(a,{deals:[{from:s.me.id,to:o.owner,accepted:true}]}),undefined)
  assert.equal(nurseWatch(s,n,f,a,s.routes.map(r=>({...r,outpost:true}))),undefined)
})
test('a claim can expose both ends and a foreign landing rules out last-nest relief',()=>{
  const {view,w,rival,n,o,p}=gate()
  for(let i=0;i<2;i++)apply(w,rival,{type:'claim',from:o.id,to:n.id})
  const {s,f,a}=view()
  const show=(me={},state={},site={},worker=a)=>claimWatch({...s,...state,me:{...s.me,...me}},
    {...n,...site},f,worker,s.routes)
  assert.match(show(),/2 guards.*leaves 3 here.*Keep 5.*rally for 12/)
  assert.doesNotMatch(show({},{regions:s.regions.map(r=>r.id===7?{...r,owned:1}:r)}),/rally/)
  for(const me of [{stock:11},{relief:0},{policy:'harvest'}])assert.doesNotMatch(show(me),/rally/)
  for(const site of [{mustered:false},{readyAt:10}])assert.doesNotMatch(show({},{},site),/rally/)
  for(const me of [{stock:4},{duty:{to:n.id}},{returnSite:{host:o.owner,until:100}}])assert.equal(show(me),undefined)
  for(const site of [{guard:5},{guard:10},{owner:o.owner}])assert.equal(show({},{},site),undefined)
  assert.equal(show({},{},{},{away:true}),undefined)
  assert.equal(show({},{deals:[{from:p.id,to:o.owner,accepted:true}]}),undefined)
  advance(w,s.routes[0].arrival)
  const after=view()
  assert.equal(after.n.guard,7)
  assert.equal(after.s.me.stock,23)
  assert.equal(after.s.me.relief,1)
  const inspect=()=>{const {s,n,f,a}=view();return claimWatch(s,n,f,a,s.routes.filter(r=>r.to===n.id))}
  assert.match(inspect(),/2 guards.*11s.*Harvest in 4s.*5 stock.*leaves 2/)
  const afterAI=rival.ai
  rival.ai=false
  assert.equal(inspect(),undefined)
  rival.ai=afterAI
  apply(w,p,{type:'claim',from:n.id,to:o.id})
  assert.equal(inspect(),undefined)
  advance(w,11)
  assert.equal(o.owner,p.id)
})
