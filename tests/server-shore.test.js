import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,advance,createRegion,register,snapshot,RuleError,migrate} from '../server/region.js'

function coast({tick=0,active=false,world=createRegion()}={}) {
  const w=world
  if(!active) for(const p of w.players) p.ai=false
  if(tick) advance(w,tick)
  function land(to){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
    return p
  }
  const site=w.nodes.find(n=>n.name==='Vancouver Ridge').id
  const a=land(site)
  const work=(action,x,y)=>apply(w,a,{type:'forage',to:site,action,x,y,enabled:true})
  function pack(){
    work('pack')
    work('move',240,60)
    advance(w,5)
    work('move',400,205)
    advance(w,19)
  }
  function link(b){
    apply(w,a,{type:'offer',to:b.id})
    apply(w,b,{type:'accept',to:a.id})
  }
  const ship={type:'trade',from:site,to:23,cargo:'berry'}
  return {w,a,work,pack,land,link,ship}
}

test('the longer eastern approach wins in Bloom and the western shortcut wins in Dry',()=>{
  for(const tick of [0,300]){
    const {w,a,land,work}=coast({tick})
    const east=land(53)
    work('move',400,205)
    apply(w,east,{type:'forage',to:53,action:'move',x:400,y:205})
    advance(w,9)
    const sight=snapshot(w,east).shore
    assert.equal(sight.wet,tick===0)
    assert.equal(sight.crops[0].ready,tick===0?69:427)
    assert.ok(!('report' in sight.workers[0]))
    advance(w,13)
    const [west,right]=w.shore.workers
    assert.deepEqual([west.earned,right.earned],tick?[2,0]:[0,6])
    assert.equal(snapshot(w,a).field,undefined)
    assert.equal(w.nodes[49].guard,7)
    assert.equal(w.nodes[52].guard,7)
  }
})

test('two patches keep separate owners, crops, clocks and movement across a restore',()=>{
  const {w,a,work,land}=coast()
  const local=land(5),other=land(51)
  const west={type:'forage',to:50,action:'move',x:400,y:205}
  assert.throws(()=>apply(w,other,west),RuleError)
  assert.throws(()=>apply(w,other,{...west,to:51}),RuleError)
  assert.throws(()=>apply(w,local,{type:'forage',to:5,action:'pack',enabled:true}),RuleError)
  apply(w,local,{...west,to:5,x:450})
  work('move',240,60)
  advance(w,5)
  work('move',400,205)
  const restored=JSON.parse(JSON.stringify(w))
  advance(restored,19)
  for(let i=0;i<19;i++)advance(w,1)
  assert.deepEqual(w,restored)
  assert.equal(w.field.workers[0].earned,4)
  assert.equal(w.shore.workers[0].earned,6)
  assert.deepEqual([w.field.ready[0],w.shore.ready[0]],[48,70])
  assert.equal(snapshot(w,local,4).shore,undefined)
  assert.equal(snapshot(w,a,0).field,undefined)
  assert.equal(snapshot(w,other).shore,undefined)
})

test('a berry trade arrives four seconds before two attacks and preserves one guard at Folsom Ridge',()=>{
  const {w,a,land,link,pack,ship}=coast({active:true})
  const b=land(23),c=land(22)
  link(b)
  pack()
  assert.equal(w.shore.workers[0].berryUntil,250)
  assert.equal(w.shore.workers[0].earned,0)
  for(const ferry of [false,true]){
    const branch=structuredClone(w)
    const [sender,dest,attacker]=[a,b,c].map(p=>branch.players[p.id-1])
    if(!ferry)apply(branch,sender,{type:'forage',action:'eat',to:50})
    apply(branch,sender,{...ship,cargo:ferry?'berry':undefined})
    assert.equal(sender.stock,ferry?12:18)
    assert.equal(branch.routes[0].arrival,226)
    assert.equal(branch.shore.workers[0].berryUntil,undefined)
    assert.throws(()=>apply(branch,sender,ship),RuleError)
    advance(branch,186)
    apply(branch,dest,{type:'policy',policy:'harvest'})
    advance(branch,9)
    for(let i=0;i<2;i++)apply(branch,attacker,{type:'claim',from:22,to:23})
    advance(branch,1)
    apply(branch,dest,{type:'claim',from:23,to:19})
    advance(branch,6)
    assert.equal(branch.nodes[22].guard,ferry?11:8)
    advance(branch,4)
    assert.equal(branch.nodes[22].owner,ferry?b.id:c.id)
    assert.equal(branch.nodes[22].guard,ferry?1:2)
  }
})

test('ripeness is fixed at pickup and a voyage ending exactly at spoilage cannot spend guards or stock',()=>{
  const {w,a,land,link,pack,ship,work}=coast({tick:278})
  const b=land(23)
  link(b)
  pack()
  assert.equal(w.tick,302)
  assert.equal(snapshot(w,a).shore.crops[0].value,2)
  assert.equal(w.shore.workers[0].berryUntil,528)
  advance(w,24)
  const before=structuredClone(w)
  assert.throws(()=>apply(w,a,ship),/fresh fruit/)
  assert.deepEqual(w,before)
  advance(w,202)
  assert.equal(w.shore.workers[0].berryUntil,undefined)
  assert.throws(()=>work('eat'),RuleError)
  assert.match(w.shore.workers[0].report,/spoiled/)
})

test('a lapsed treaty loses the shipment even when fresh and extinguishes any claim to the fruit',()=>{
  const {w,a,land,link,pack,ship,work}=coast()
  const b=land(23)
  link(b)
  advance(w,100)
  pack()
  apply(w,a,ship)
  advance(w,202)
  assert.equal(w.tick,326)
  assert.ok(a.chronicle.some(line=>line.includes('trade route closed')))
  assert.equal(b.bonus[1],undefined)
  assert.throws(()=>work('eat'),RuleError)
})

test('regaining the port cannot resurrect cargo lost during a takeover',()=>{
  const {w,a,land,link,pack,ship}=coast()
  const b=land(23),attacker=land(51)
  link(b)
  pack()
  apply(w,a,ship)
  advance(w,21)
  apply(w,a,{type:'claim',from:50,to:54})
  advance(w,1)
  apply(w,attacker,{type:'claim',from:51,to:50})
  advance(w,14)
  assert.equal(w.nodes[49].owner,attacker.id)
  assert.equal(w.shore.workers[0],null)
  assert.equal(w.routes.find(r=>r.type==='trade').broken,true)
  apply(w,a,{type:'claim',from:54,to:50})
  advance(w,166)
  assert.equal(w.nodes[49].owner,a.id)
  assert.equal(b.bonus[1],undefined)
})

test('a legacy inserted seed bank shifts island IDs without granting access at the old number',()=>{
  const w=createRegion()
  w.version=1
  w.nodes=w.nodes.slice(0,12)
  for(const n of w.nodes)n.links=n.links.filter(id=>id<=12)
  w.players=w.players.slice(0,2)
  w.nodes.push({name:'Seed bank 1',x:40,y:55,id:13,guard:0,owner:0,yield:1,links:[6]})
  w.nodes[5].links.push(13)
  migrate(w)
  const {a,pack}=coast({world:w})
  assert.deepEqual(snapshot(w,a).shore.sites,[51,54])
  pack()
  assert.equal(w.shore.workers[0].site,51)
  assert.equal(w.shore.workers[0].berryUntil,250)
})

test('a Ridge AI walks the high path for a ripe fruit while the other player collects a seed',()=>{
  const {w,a,land}=coast()
  const east=land(53)
  a.ai=true
  apply(w,east,{type:'forage',action:'move',to:53,x:800,y:330})
  advance(w,15)
  assert.equal(w.nodes[49].guard,6)
  assert.deepEqual(w.shore.workers[0].leg.to,{x:240,y:60})
  advance(w,10)
  assert.equal(w.shore.ready[0],85)
  assert.equal(w.shore.workers[0].load,1)
  assert.equal(w.shore.workers[0].earned,0)
  advance(w,14)
  assert.equal(w.shore.workers[0].earned,6)
  assert.equal(w.shore.workers[1].earned,1)
})

test('a nearby observer sees a moving worker but never the packed inventory or planned cargo',()=>{
  const {w,a,land,pack}=coast()
  const east=land(53)
  pack()
  const mine=snapshot(w,a,4).shore.workers[0], theirs=snapshot(w,east,4).shore.workers[0]
  assert.equal(mine.berryUntil,250)
  for(const key of ['berryUntil','pack','route','report','earned'])assert.equal(theirs[key],undefined)
  assert.throws(()=>apply(w,east,{type:'forage',action:'eat',to:50}),RuleError)
})

test('water encountered just before the first dry second cannot stall a worker for the whole Dry season',()=>{
  const {w,work}=coast({tick:298})
  work('move',400,205)
  advance(w,2)
  const scout=w.shore.workers[0]
  assert.match(scout.report,/Water/)
  assert.equal(scout.retry,300)
})
