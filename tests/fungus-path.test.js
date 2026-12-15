import test from 'node:test'
import {choosePath,stepPaths} from '../src/paths.js'
import assert from 'node:assert/strict'
import {createGame,worker} from '../src/sim.js'
import {createLineage,traits,lineageOrder} from '../src/lineage.js'
import {pathDelivery,stepPath,describePath,showerLoss,cuttingLeaves} from '../src/fungus-path.js'
import {endingOrder} from '../src/endings.js'

function nest(id,path){
  const s=createGame(42)
  s.habitat=id
  s.lineage=createLineage('fungus')
  s.lineage.economy.garden=6
  s.pathId=path
  for(let i=0;i<2;i++)Object.assign(worker(s),{role:'nurse',inside:true})
  return s
}
function realm(id){
  return {species:'fungus',time:10,active:'home',nodes:['home','house'].map(name=>({
    id:name,name,owner:'us',sim:nest(name,id)
  })),path:{id,started:1}}
}
function crop(s,seconds){
  for(let i=0;i<seconds*30;i++)traits(s,1/30)
}
function deliver(s,a,id){
  pathDelivery(s,s.lineage,{source:id,kind:'sugar'},a)
}

test('a guided pair needs one carrier, two different fruit sites, a fresh harvest and spare leaves',()=>{
  const w=realm('cuttings'),s=w.nodes[0].sim,e=s.lineage.economy
  const carrier=s.ants[0]
  deliver(s,carrier,0)
  deliver(s,carrier,0)
  deliver(s,worker(s),3)
  assert.match(describePath(w,w.path),/Worker 1/)
  assert.ok(!e.clippings.ready)
  deliver(s,carrier,3)
  assert.ok(e.clippings.ready)
  s.protein=100
  stepPath(w,w.path)
  assert.ok(!e.starter)
  crop(s,60)
  stepPath(w,w.path)
  assert.deepEqual(e.starter,{carrier:1,nurse:2})
  assert.equal(e.garden,3)
  assert.equal(s.protein,100)
  assert.equal(e.compost,2)
  assert.equal(cuttingLeaves(s),4)
  assert.equal(w.path.completed,undefined)
})

test('two living starters teach future nests and each starter is spent once',()=>{
  const w=realm('cuttings')
  for(const {sim:s} of w.nodes){
    const carrier=s.ants[0]
    deliver(s,carrier,0)
    deliver(s,carrier,3)
    crop(s,60)
  }
  const loaded=JSON.parse(JSON.stringify(w))
  stepPath(loaded,loaded.path)
  assert.equal(loaded.path.completed,loaded.time)
  const n={owner:'us',id:'forest',name:'Forest',sim:nest('forest','cuttings')}
  loaded.nodes.push(n)
  const s=n.sim
  s.pathEarned=true
  const a=worker(s)
  deliver(s,a,0)
  deliver(s,a,3)
  crop(s,40)
  stepPath(loaded,loaded.path)
  assert.equal(cuttingLeaves(s),2)
  Object.assign(loaded,{log:[],qualified:true,finale:{id:'graft',status:'running',donors:[],round:0,events:[]}})
  endingOrder(loaded,'cut-forest')
  assert.equal(s.lineage.economy.garden,1)
  assert.equal(s.sugar,1)
  assert.equal(cuttingLeaves(s),4)
})

test('only real deep harvests count, trimming in Oak needs a retry and shower protection needs two workers',()=>{
  const w=realm('terrace'),[a,b]=w.nodes.map(n=>n.sim)
  lineageOrder(a,'bed-start')
  lineageOrder(a,'bed-trim')
  crop(a,48)
  lineageOrder(b,'bed-start')
  crop(b,24)
  stepPath(w,w.path)
  assert.equal(w.path.completed,undefined)
  assert.deepEqual(b.lineage.economy.terrace,[2,3])
  lineageOrder(a,'bed-start')
  a.protein=11
  crop(a,72)
  stepPath(w,w.path)
  assert.equal(w.path.completed,w.time)
  assert.equal(a.protein,12)
  assert.equal(a.lineage.economy.compost,5)
  assert.equal(showerLoss(a),2)
  a.pathEarned=true
  assert.equal(showerLoss(a),1)
  a.ants.at(-1).inside=false
  assert.equal(showerLoss(a),2)
})

test('a trained weeding partner changes the actual deep mold rate and leaves ordinary crops unchanged',()=>{
  const s=nest('home','terrace')
  const untrained=structuredClone(s)
  s.pathEarned=true
  for(const garden of [s,untrained]){
    lineageOrder(garden,'bed-start')
    crop(garden,10)
  }
  assert.equal(s.lineage.economy.deep.mold*2,untrained.lineage.economy.deep.mold)
  assert.equal(s.lineage.economy.deep.progress,untrained.lineage.economy.deep.progress)
  const legacy=nest('home',undefined)
  legacy.protein=20
  crop(legacy,60)
  assert.equal(legacy.protein,22)
  assert.equal(legacy.lineage.economy.compost,undefined)
})

const tick=w=>stepPaths(w,()=>{})
const practice=(w,id)=>{
  choosePath(w,id)
  assert.equal(w.path.id,id)
}
function pair(s){
  deliver(s,s.ants[0],0)
  deliver(s,s.ants[0],3)
  crop(s,60)
}
function planted(s){
  assert.match(lineageOrder(s,'bed-start'),/planted/)
}
for(const elapsed of [0,1]){
  test('switching away from cuttings for '+elapsed+'s discards banked starters and single clippings',()=>{
    const w=realm()
    delete w.path
    const [a,b]=w.nodes.map(n=>n.sim)
    practice(w,'cuttings')
    pair(a)
    deliver(b,b.ants[0],0)
    tick(w)
    assert.ok(a.lineage.economy.starter)
    practice(w,'terrace')
    if(elapsed){w.time+=elapsed;tick(w)}
    practice(w,'cuttings')
    deliver(b,b.ants[0],3)
    crop(b,60)
    tick(w)
    assert.equal(w.path.completed,undefined)
    assert.ok(!a.lineage.economy.starter)
    assert.ok(!b.lineage.economy.starter)
    assert.equal(a.lineage.economy.garden,3)
  })

  test('training begun again after '+elapsed+'s needs a whole new terrace and partner',()=>{
    const w=realm()
    delete w.path
    const [a,b]=w.nodes.map(n=>n.sim)
    practice(w,'terrace')
    planted(a)
    planted(b)
    crop(a,48)
    crop(b,72)
    tick(w)
    practice(w,'cuttings')
    if(elapsed){w.time+=elapsed;tick(w)}
    practice(w,'terrace')
    crop(a,24)
    tick(w)
    assert.equal(w.path.completed,undefined)
    planted(a)
    crop(a,72)
    tick(w)
    assert.equal(w.path.completed,undefined)
    planted(b)
    crop(b,24)
    tick(w)
    assert.equal(w.path.completed,w.time)
  })
}

for(const id of ['cuttings','terrace']){
  test(id+' can be learned at two surviving daughters after Oak falls',()=>{
    const w=realm()
    delete w.path
    w.nodes.push({name:'Rose Garden',id:'garden',owner:'us',sim:nest('garden')})
    practice(w,id)
    const [a,b,c]=w.nodes.map(n=>n.sim)
    function proof(s){
      if(id==='terrace'){planted(s);crop(s,72)}
      else pair(s)
      tick(w)
    }
    proof(a)
    a.over=true
    w.active='house'
    proof(b)
    assert.equal(w.path.completed,undefined)
    assert.match(describePath(w,w.path),/Rose Garden/)
    proof(c)
    assert.equal(w.path.completed,w.time)
    assert.ok(!w.path.story.includes('Oak'))
  })
}

test('a trained pair spends one loose leaf for White bloom, including regional checks and replant controls',async()=>{
  const {plantBloom,bloomChoice,cultureHTML,cultivate}=await import('../src/culture.js')
  const w={nodes:['forest','desert'].map(id=>({id,name:id,owner:'us',sim:nest(id,'terrace')}))}
  for(const {sim:s} of w.nodes){
    s.pathEarned=true
    s.lineage.economy.garden=1
    s.lineage.economy.harvest=1
  }
  const forest=w.nodes[0].sim
  forest.ants.at(-1).inside=false
  assert.match(plantBloom(w,'dry'),/two loose leaves/)
  assert.equal(w.nodes[1].sim.lineage.economy.garden,1)
  forest.ants.at(-1).inside=true
  assert.match(bloomChoice(w),/replant 1 leaf/)
  assert.match(cultureHTML(forest),/Plant Dry · 1 leaf/)
  assert.equal(plantBloom(w,'dry').line,'dry')
  for(const {sim:s} of w.nodes)assert.equal(s.lineage.economy.garden,0)
  assert.match(cultivate(forest,'wet'),/one loose leaf/)
})
