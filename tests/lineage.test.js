import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,command} from '../src/sim.js'
import {createLineage,species,inherit,founders,lineageOrder,lineageHTML,traits} from '../src/lineage.js'

const dt=1/30
function game(id) {
  const s=createGame(42)
  s.lineage=createLineage(id,s.seed)
  s.habitat='home'
  return s
}
function run(s,ticks) {
  for(let i=0;i<ticks;i++){step(s,dt);traits(s,dt)}
}

test('travel, delivery and a restored laden worker count each marked run once',()=>{
  let s=game('trail')
  command(s,{type:'move',x:1460,y:1060})
  run(s,180)
  command(s,{type:'trail',id:0,points:[]})
  command(s,{type:'food',id:0})
  run(s,180)
  assert.equal(s.ants[0].load,'sugar')
  s=JSON.parse(JSON.stringify(s))
  run(s,600)
  assert.equal(s.lineage.economy.runs,1)
  assert.equal(s.sugar,6)
  command(s,{type:'food',id:0})
  run(s,900)
  assert.equal(s.lineage.economy.runs,2)
  assert.equal(s.sugar,9)
})

test('a dropped load gains nothing, even if a later discovery appears on the same spot',()=>{
  const s=game('trail'),a=s.ants[0]
  const f=s.foods[0]
  f.planned={placed:10}
  a.source=0
  a.load='sugar'
  traits(s,dt)
  a.load=null
  traits(s,dt)
  f.fell=11
  a.load='sugar'
  traits(s,dt)
  a.load=null
  a.career.delivered++
  traits(s,dt)
  assert.equal(s.lineage.economy.runs,0)
})

test('guards have to catch up with the loaded worker, then choose between recovery and a bonus',()=>{
  const s=game('guard'),a=s.ants[0]
  const b={...a,id:100,auto:true,role:'guard',task:'escort',escortId:a.id}
  s.ants.push(b)
  function deposit(x){
    b.x=x
    a.load='protein'
    traits(s,dt)
    a.load=null
    a.career.delivered++
    traits(s,dt)
  }
  deposit(a.x+200)
  assert.equal(s.lineage.economy.escorts,0)
  deposit(a.x+50)
  assert.equal(s.sugar,5)
  lineageOrder(s,'shelter')
  a.health=.5
  deposit(a.x+50)
  assert.equal(s.sugar,5)
  assert.equal(s.lineage.economy.escorts,2)
  assert.ok(a.health>.5)
})

test('harvesters can break a heat reserve early, but cannot spend grain twice',()=>{
  const s=game('seed')
  command(s,{type:'move',x:1460,y:1060})
  run(s,180)
  command(s,{type:'food',id:0})
  run(s,630)
  const e=s.lineage.economy
  assert.equal(e.grain,1)
  assert.equal(e.reserve,1)
  const saved=structuredClone(s)
  lineageOrder(s,'mill')
  lineageOrder(s,'mill')
  assert.equal(e.reserve,0)
  assert.equal(s.sugar,7)
  saved.heat=1
  saved.sugar=5
  traits(saved,dt)
  assert.equal(saved.sugar,6)
  assert.equal(saved.lineage.economy.reserve,0)
})

test('fungus requires fresh substrate and a nurse in the nest. A dry crop takes longer',()=>{
  const s=game('fungus')
  command(s,{type:'move',x:1460,y:1060})
  run(s,180)
  command(s,{type:'food',id:0})
  run(s,630)
  assert.equal(s.lineage.economy.garden,1)
  run(s,1800)
  assert.equal(s.lineage.economy.progress,0)
  command(s,{type:'role',id:0,role:'nurse'})
  const dry=structuredClone(s)
  s.habitat='forest'
  dry.habitat='desert'
  lineageOrder(dry,'energy')
  run(s,1500)
  run(dry,1500)
  assert.equal(s.lineage.economy.harvest,1)
  assert.equal(s.protein+s.stats.fed,2)
  assert.equal(dry.lineage.economy.harvest,0)
  run(dry,1500)
  assert.equal(dry.lineage.economy.harvest,1)
  assert.equal(dry.lineage.economy.bonus,3)
  assert.equal(dry.lineage.economy.garden,0)
})

test('the same inherited bias reverses food consumption across wet and dry habitats',()=>{
  const root=createLineage('trail')
  const price=(id,habitat)=>{
    const s=game('trail')
    s.lineage=inherit(root,habitat,id,51)
    s.habitat=habitat
    run(s,2250)
    return s.sugar
  }
  assert.ok(price('sun','desert')>price('shade','desert'))
  assert.ok(price('sun','forest')<price('shade','forest'))
  assert.deepEqual(inherit(root,'forest','shade',51).genes,inherit(root,'desert','shade',51).genes)
})

test('founder sampling survives saves, leaves parents unchanged and separates scent from adaptation',()=>{
  const s=game('seed')
  s.lineage.economy.reserve=8
  const mother=structuredClone(s.lineage)
  const options=founders(s,'forest')
  const a=inherit(mother,'forest',options[0].id,7)
  const b=inherit(mother,'forest',options[1].id,7)
  assert.deepEqual(mother,s.lineage)
  assert.equal(a.economy.reserve,0)
  assert.equal(a.recognition,b.recognition)
  assert.notEqual(a.genes.climate,b.genes.climate)
  assert.notEqual(a.genes.marker,inherit(mother,'forest',options[0].id,8).genes.marker)
  const child=inherit(a,'creek','mixed',34)
  assert.deepEqual(child,inherit(JSON.parse(JSON.stringify(a)),'creek','mixed',34))
  assert.equal(child.generation,2)
  assert.equal(child.history.length,2)
  assert.equal(a.history.length,1)
  assert.equal(child.species,'seed')
})

test('every lineage has two actionable policies and habitat predictions',()=>{
  for(const {id} of species){
    const s=game(id)
    const html=lineageHTML(s).split("Inherited climate preference")[0]
    const options=[...html.matchAll(/data-act="lineage:([a-z]+)"/g)]
    assert.equal(options.length,2)
    for(const [,strategy] of options){
      lineageOrder(s,strategy)
      assert.equal(s.lineage.economy.policy,strategy)
    }
    lineageOrder(s,'invalid')
    assert.equal(s.lineage.economy.policy,options[1][1])
    assert.match(lineageHTML(s),/desert/)
    assert.match(lineageHTML(s),/forest/)
  }
})

function established() {
  const s=game('trail')
  for(let id=100;id<105;id++)s.ants.push({...s.ants[0],id})
  s.sugar=36
  s.protein=9
  return s
}

test('selecting breeding grounds preserves worker orders, needs six workers and reserves to advance',()=>{
  const start=game('seed')
  start.protein=5
  assert.match(lineageOrder(start,'era'),/six workers/)
  assert.equal(start.lineage.generation,0)
  const s=established(),workers=structuredClone(s.ants)
  s.protein=0
  lineageOrder(s,'canopy')
  lineageOrder(s,'close')
  const before=structuredClone(s)
  assert.match(lineageOrder(s,'era'),/protein/)
  assert.match(lineageHTML(s),/data-act="lineage:era" disabled/)
  assert.deepEqual(s,before)
  s.protein=1
  lineageOrder(s,'era')
  for(const a of workers)if(!a.rival)a.career.inherited={climate:0,search:'classic',generation:0}
  assert.deepEqual(s.ants,workers)
  assert.equal(s.lineage.generation,250)
  assert.equal(s.lineage.eras,1)
  assert.equal(s.sugar,32)
  assert.equal(s.protein,0)
  assert.equal(s.time,before.time)
  assert.equal(s.lineage.economy.policy,'trunk')
  assert.ok(s.lineage.genes.climate<0)
})

test('mating season needs persistent divergent selection. Contact and changing selection restore overlap',()=>{
  const a=established()
  lineageOrder(a,'close')
  lineageOrder(a,'dune')
  for(let i=0;i<3;i++)lineageOrder(a,'era')
  const b=structuredClone(a),c=structuredClone(a)
  const prior=a.lineage.isolation
  lineageOrder(b,'open')
  lineageOrder(c,'canopy')
  for(let i=0;i<2;i++)for(const s of [a,b,c])lineageOrder(s,'era')
  assert.ok(a.lineage.speciated)
  assert.equal(a.lineage.isolation,100)
  assert.equal(a.lineage.recognition,100)
  assert.equal(a.lineage.generation,1250)
  assert.ok(b.lineage.isolation<prior)
  assert.ok(c.lineage.isolation<prior)
  assert.ok(c.lineage.genes.climate<0)
  assert.ok(a.lineage.genes.climate>b.lineage.genes.climate)
  assert.equal(a.lineage.genes.marker,c.lineage.genes.marker)
  assert.notEqual(a.lineage.genes.marker,b.lineage.genes.marker)
  assert.match(lineageHTML(a),/New species/)
  assert.match(lineageOrder(a,'open'),/no longer overlap/)
  assert.equal(a.lineage.corridor,false)
  assert.equal(b.lineage.speciated,false)
})

test('isolated descendants retain their local mating pool and history through a save',()=>{
  const s=established()
  lineageOrder(s,'close')
  for(let i=0;i<5;i++)lineageOrder(s,'era')
  const parent=JSON.parse(JSON.stringify(s.lineage))
  const daughter=inherit(parent,'forest','shade',101)
  const flexible=inherit({...parent,speciated:false,corridor:true},'forest','shade',101)
  assert.ok(daughter.genes.climate>flexible.genes.climate)
  assert.equal(daughter.speciated,true)
  assert.equal(daughter.eras,5)
  assert.equal(daughter.generation,1251)
  assert.equal(daughter.history.length,6)
  assert.deepEqual(s.lineage,parent)
  assert.match(founders(s,'forest')[0].detail,/Local mates only/)
  s.lineage=daughter
  assert.match(lineageHTML(s),/1 founding flight</)
  const copy=JSON.parse(JSON.stringify(s))
  for(const colony of [s,copy]){
    lineageOrder(colony,'canopy')
    lineageOrder(colony,'era')
  }
  assert.deepEqual(s.lineage,copy.lineage)
  assert.equal(s.lineage.speciated,true)
  assert.equal(parent.history.length,5)
})
